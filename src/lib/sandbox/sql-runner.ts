export type SqlCellValue = string | number | Uint8Array | null;

export interface SqlExecutionResult {
  ok: boolean;
  columns: string[];
  rows: SqlCellValue[][];
  rowCount: number;
  truncated: boolean;
  elapsedMs: number;
  notice?: string;
  error?: string;
}

interface SqlJsDatabaseLike {
  run: (sql: string) => void;
  exec: (sql: string) => Array<{ columns: string[]; values: SqlCellValue[][] }>;
  close: () => void;
}

interface SqlJsStaticLike {
  Database: new () => SqlJsDatabaseLike;
}

const MAX_RESULT_ROWS = 200;
const BLOCKED_SQL_PATTERN = /\b(ATTACH|DETACH|LOAD_EXTENSION|VACUUM)\b|PRAGMA\s+writable_schema/i;

// 先剥离字符串字面量与引用标识符，避免 WHERE note = 'VACUUM' 这类合法内容被误拦
function stripSqlLiterals(sql: string): string {
  return sql
    .replace(/'(?:[^']|'')*'/g, "''")
    .replace(/"(?:[^"]|"")*"/g, '""')
    .replace(/\[[^\]]*\]/g, "[]");
}

let sqlJsPromise: Promise<SqlJsStaticLike> | null = null;

export function translateSqliteError(rawMessage: string): string {
  const msg = rawMessage.trim();
  const lower = msg.toLowerCase();
  if (lower.includes("no such table")) {
    return `找不到指定的数据表（${msg}），请核对表名是否与当前节点预设一致。`;
  }
  if (lower.includes("no such column")) {
    return `找不到指定的列名（${msg}），请检查字段拼写或表别名。`;
  }
  if (lower.includes("syntax error")) {
    return `SQL 语法错误（${msg}），请检查关键字顺序、引号、括号与逗号。`;
  }
  if (lower.includes("unique constraint failed")) {
    return `唯一约束冲突（${msg}）：主键值或唯一列出现了重复记录。`;
  }
  if (lower.includes("not null constraint failed")) {
    return `非空约束冲突（${msg}）：该列不允许写入 NULL。`;
  }
  if (lower.includes("check constraint failed")) {
    return `CHECK 约束未通过（${msg}）：写入或更新的值违反了表定义边界条件。`;
  }
  if (lower.includes("misuse of aggregate")) {
    return `聚合函数使用位置错误（${msg}）：聚合条件不能直接写在 WHERE 中，请检查是否应放在 HAVING。`;
  }
  return `SQLite 执行报错：${msg}`;
}

async function loadSqlJsStatic(wasmBinary?: ArrayBuffer | Uint8Array): Promise<SqlJsStaticLike> {
  if (sqlJsPromise) return sqlJsPromise;

  sqlJsPromise = (async () => {
    const mod = await import("sql.js");
    const initSqlJs = (mod.default ?? mod) as (config?: {
      locateFile?: (file: string) => string;
      wasmBinary?: ArrayBuffer | Uint8Array;
    }) => Promise<SqlJsStaticLike>;

    if (wasmBinary) {
      return initSqlJs({ wasmBinary });
    }

    if (typeof window !== "undefined") {
      // Browser: load same-origin static asset public/sql-wasm.wasm (zero external CDN)
      return initSqlJs({
        locateFile: () => "/sql-wasm.wasm",
      });
    }

    // Node test environment: let sql.js resolve local node_modules/sql.js/dist/sql-wasm.wasm
    return initSqlJs();
  })();

  try {
    return await sqlJsPromise;
  } catch (err) {
    sqlJsPromise = null;
    throw err;
  }
}

/**
 * 每次执行在隔离的内存 SQLite 实例中先初始化当前节点建表脚本，再执行用户 SQL：
 * 保证可重复试错、零跨题污染，且显式区分 NULL 与空字符串。
 */
export async function runSqlInSandbox(params: {
  setupSql: string;
  userSql: string;
  wasmBinary?: ArrayBuffer | Uint8Array;
}): Promise<SqlExecutionResult> {
  const startedAt = performance.now();
  const trimmedSql = params.userSql.trim();

  if (!trimmedSql) {
    return {
      ok: false,
      columns: [],
      rows: [],
      rowCount: 0,
      truncated: false,
      elapsedMs: 0,
      error: "请先输入一条 SQL 语句后再点击运行。",
    };
  }

  if (BLOCKED_SQL_PATTERN.test(stripSqlLiterals(trimmedSql))) {
    return {
      ok: false,
      columns: [],
      rows: [],
      rowCount: 0,
      truncated: false,
      elapsedMs: Number((performance.now() - startedAt).toFixed(1)),
      error: "沙盒安全拦截：禁止执行 ATTACH / LOAD_EXTENSION / PRAGMA writable_schema 等受限语句。",
    };
  }

  let db: SqlJsDatabaseLike | null = null;
  try {
    const SQL = await loadSqlJsStatic(params.wasmBinary);
    db = new SQL.Database();

    if (params.setupSql.trim()) {
      db.run(params.setupSql);
    }

    const sets = db.exec(trimmedSql);
    const elapsedMs = Number((performance.now() - startedAt).toFixed(1));

    if (!sets || sets.length === 0) {
      return {
        ok: true,
        columns: [],
        rows: [],
        rowCount: 0,
        truncated: false,
        elapsedMs,
        notice: "语句执行成功（未返回查询结果集，可在末尾追加一条 SELECT 查看表状态）。",
      };
    }

    // Show the last result set (ideal for multi-statement scripts like BEGIN; ... SELECT;)
    const lastSet = sets[sets.length - 1];
    const totalRows = lastSet.values.length;
    const truncated = totalRows > MAX_RESULT_ROWS;
    const rows = truncated ? lastSet.values.slice(0, MAX_RESULT_ROWS) : lastSet.values;

    return {
      ok: true,
      columns: lastSet.columns,
      rows,
      rowCount: totalRows,
      truncated,
      elapsedMs,
      notice: truncated ? `共 ${totalRows} 行，已截断展示前 ${MAX_RESULT_ROWS} 行。` : undefined,
    };
  } catch (err) {
    const elapsedMs = Number((performance.now() - startedAt).toFixed(1));
    const rawMsg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      columns: [],
      rows: [],
      rowCount: 0,
      truncated: false,
      elapsedMs,
      error: translateSqliteError(rawMsg),
    };
  } finally {
    if (db) {
      try {
        db.close();
      } catch {
        /* ignore close failure */
      }
    }
  }
}

export function formatSqlResultForTutor(result: SqlExecutionResult): {
  output?: string;
  error?: string;
} {
  if (!result.ok) {
    return { error: result.error ?? "SQL 执行失败" };
  }
  if (result.columns.length === 0) {
    return { output: result.notice ?? "执行成功（0 行结果）" };
  }
  const header = `| ${result.columns.join(" | ")} |`;
  const previewRows = result.rows.slice(0, 15).map(
    (row) =>
      `| ${row
        .map((cell) => (cell === null ? "NULL" : cell === "" ? "''" : String(cell)))
        .join(" | ")} |`
  );
  const summary = `共返回 ${result.rowCount} 行（耗时 ${result.elapsedMs}ms）：\n${header}\n${previewRows.join("\n")}`;
  return { output: summary };
}
