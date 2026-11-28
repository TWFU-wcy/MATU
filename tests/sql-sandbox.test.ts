import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  formatSqlResultForTutor,
  runSqlInSandbox,
  translateSqliteError,
} from "../src/lib/sandbox/sql-runner.ts";
import { getJudgeAnswerPreset } from "../src/lib/sandbox/judge-answer-presets.ts";
import {
  resolveRunnableSqlStarter,
  SQL_SANDBOX_PRESETS,
} from "../src/lib/sql-sandbox-presets.ts";

const wasmPath = path.resolve(process.cwd(), "public/sql-wasm.wasm");

describe("sql.js WASM offline asset & SQL01~SQL08 executable presets", () => {
  it("bundles public/sql-wasm.wasm locally for offline same-origin execution", () => {
    assert.equal(fs.existsSync(wasmPath), true, "public/sql-wasm.wasm must exist");
    const stat = fs.statSync(wasmPath);
    assert.ok(stat.size > 100_000, "sql-wasm.wasm must be a valid non-empty wasm binary");
  });

  it("executes setupSql, starterSql, and verificationSql for all SQL01~SQL08 nodes in sql.js", async () => {
    const wasmBinary = fs.readFileSync(wasmPath);
    const expectedCodes = ["SQL01", "SQL02", "SQL03", "SQL04", "SQL05", "SQL06", "SQL07", "SQL08"];
    assert.deepEqual(Object.keys(SQL_SANDBOX_PRESETS), expectedCodes);

    for (const code of expectedCodes) {
      const preset = SQL_SANDBOX_PRESETS[code];

      const starterRes = await runSqlInSandbox({
        setupSql: preset.setupSql,
        userSql: preset.starterSql,
        wasmBinary,
      });
      assert.equal(
        starterRes.ok,
        true,
        `${code} starterSql failed: ${starterRes.error ?? "unknown"}`
      );

      const verifyRes = await runSqlInSandbox({
        setupSql: preset.setupSql,
        userSql: preset.verificationSql,
        wasmBinary,
      });
      assert.equal(
        verifyRes.ok,
        true,
        `${code} verificationSql failed: ${verifyRes.error ?? "unknown"}`
      );
      assert.ok(
        verifyRes.rowCount >= preset.expectedMinRows,
        `${code} expected >= ${preset.expectedMinRows} rows, got ${verifyRes.rowCount}`
      );
    }
  });

  it("preserves explicit NULL vs empty string, LEFT JOIN NULL padding, and NOT IN NULL trap", async () => {
    const wasmBinary = fs.readFileSync(wasmPath);

    // SQL03: NULL vs '' + orders table NOT IN NULL trap
    const nullRows = await runSqlInSandbox({
      setupSql: SQL_SANDBOX_PRESETS.SQL03.setupSql,
      userSql: "SELECT id, email FROM users ORDER BY id;",
      wasmBinary,
    });
    assert.equal(nullRows.ok, true);
    assert.equal(nullRows.rows[1][1], null);
    assert.equal(nullRows.rows[2][1], "");

    const sql03OrdersNotIn = await runSqlInSandbox({
      setupSql: SQL_SANDBOX_PRESETS.SQL03.setupSql,
      userSql: "SELECT id, email FROM users WHERE id NOT IN (SELECT user_id FROM orders);",
      wasmBinary,
    });
    assert.equal(sql03OrdersNotIn.ok, true);
    assert.equal(sql03OrdersNotIn.rowCount, 0);

    // Fallback guard when dynamic starter references non-existent table
    assert.equal(
      resolveRunnableSqlStarter("SELECT * FROM missing_tbl;", SQL_SANDBOX_PRESETS.SQL03),
      SQL_SANDBOX_PRESETS.SQL03.starterSql
    );
    assert.equal(
      resolveRunnableSqlStarter("SELECT id, user_id FROM orders;", SQL_SANDBOX_PRESETS.SQL03),
      "SELECT id, user_id FROM orders;"
    );

    // SQL05: GROUP BY / HAVING
    const groupRes = await runSqlInSandbox({
      setupSql: SQL_SANDBOX_PRESETS.SQL05.setupSql,
      userSql: SQL_SANDBOX_PRESETS.SQL05.verificationSql,
      wasmBinary,
    });
    assert.equal(groupRes.ok, true);
    assert.deepEqual(groupRes.rows, [["East", 2, 500]]);

    // SQL06: LEFT JOIN preserves Bob with NULL order_id when filter is in ON
    const joinRes = await runSqlInSandbox({
      setupSql: SQL_SANDBOX_PRESETS.SQL06.setupSql,
      userSql: SQL_SANDBOX_PRESETS.SQL06.verificationSql,
      wasmBinary,
    });
    assert.equal(joinRes.ok, true);
    assert.equal(joinRes.rows[1][1], "Bob");
    assert.equal(joinRes.rows[1][2], null);

    // SQL07: NOT IN with NULL returns 0 rows, NOT EXISTS returns 2 rows
    const notInRes = await runSqlInSandbox({
      setupSql: SQL_SANDBOX_PRESETS.SQL07.setupSql,
      userSql: SQL_SANDBOX_PRESETS.SQL07.starterSql,
      wasmBinary,
    });
    assert.equal(notInRes.ok, true);
    assert.equal(notInRes.rowCount, 0);

    const notExistsRes = await runSqlInSandbox({
      setupSql: SQL_SANDBOX_PRESETS.SQL07.setupSql,
      userSql: SQL_SANDBOX_PRESETS.SQL07.verificationSql,
      wasmBinary,
    });
    assert.equal(notExistsRes.ok, true);
    assert.deepEqual(notExistsRes.rows, [
      [1, "A"],
      [3, "C"],
    ]);

    const tutorFmt = formatSqlResultForTutor(joinRes);
    assert.ok(tutorFmt.output?.includes("NULL"));
  });

  it("blocks dangerous SQL pragmas/ATTACH and translates SQLite errors into Chinese", async () => {
    const blocked = await runSqlInSandbox({
      setupSql: "",
      userSql: "ATTACH DATABASE ':memory:' AS extra;",
    });
    assert.equal(blocked.ok, false);
    assert.match(blocked.error ?? "", /沙盒安全拦截/);

    assert.match(translateSqliteError("no such table: foo"), /找不到指定的数据表/);
    assert.match(translateSqliteError("misuse of aggregate: SUM()"), /聚合函数使用位置错误/);
  });

  it("does not block blocked-keywords appearing inside string literals or quoted identifiers", async () => {
    const literal = await runSqlInSandbox({
      setupSql: "",
      userSql: "SELECT 'VACUUM' AS label, 'ATTACH DATABASE x' AS note;",
    });
    assert.equal(literal.ok, true);
    assert.equal(literal.rows[0]?.[0], "VACUUM");

    const ident = await runSqlInSandbox({
      setupSql: "CREATE TABLE t(\"vacuum\" TEXT); INSERT INTO t VALUES ('x');",
      userSql: "SELECT \"vacuum\" FROM t;",
    });
    assert.equal(ident.ok, true);
    assert.equal(ident.rows[0]?.[0], "x");
  });

  it("provides judge answer presets for SQL questions and dynamic domain fallbacks", () => {
    const sqlPreset = getJudgeAnswerPreset({
      questionId: "SQL03-concept-01",
      checkType: "concept",
      nodeTitle: "NULL 与三值逻辑",
    });
    assert.ok(sqlPreset.misconceptionAnswer.includes("NULL"));
    assert.ok(sqlPreset.correctAnswer.includes("IS NULL"));

    const dynamicPreset = getJudgeAnswerPreset({
      questionId: "PY02-boundary-01",
      checkType: "boundary",
      nodeTitle: "默认可变参数陷阱",
    });
    assert.ok(dynamicPreset.misconceptionAnswer.includes("默认可变参数陷阱"));
    assert.ok(dynamicPreset.correctAnswer.includes("默认可变参数陷阱"));
  });
});
