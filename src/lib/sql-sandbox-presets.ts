export interface SqlSandboxPreset {
  nodeCode: string;
  title: string;
  tableSummary: string;
  setupSql: string;
  starterSql: string;
  verificationSql: string;
  expectedMinRows: number;
}

/**
 * SQL01~SQL08 真实可运行 SQLite 建表与样例数据预置（覆盖主键、NULL 三值逻辑、排序分页、聚合分组、LEFT JOIN、NOT IN/EXISTS 与事务）。
 */
export const SQL_SANDBOX_PRESETS: Record<string, SqlSandboxPreset> = {
  SQL01: {
    nodeCode: "SQL01",
    title: "表、行与主键",
    tableSummary: "students(student_no PK, name, major, enroll_year)、club_members(student_id PK, member_name, department)",
    setupSql: `
CREATE TABLE students (
  student_no TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  major TEXT NOT NULL,
  enroll_year INTEGER NOT NULL
);
INSERT INTO students VALUES
  ('2024001', '张伟', '计算机科学', 2024),
  ('2024002', '张伟', '软件工程', 2024),
  ('2024003', '林悦', '数据科学', 2025);

CREATE TABLE club_members (
  student_id TEXT PRIMARY KEY NOT NULL,
  member_name TEXT NOT NULL,
  department TEXT NOT NULL
);
INSERT INTO club_members VALUES
  ('S101', '陈明', '计算机学院'),
  ('S102', '陈明', '数学学院');
`,
    starterSql: `-- 观察同名学生如何靠主键 student_no 唯一区分
SELECT student_no, name, major, enroll_year
FROM students
ORDER BY student_no;`,
    verificationSql: "SELECT student_no, name FROM students WHERE name = '张伟' ORDER BY student_no;",
    expectedMinRows: 2,
  },
  SQL02: {
    nodeCode: "SQL02",
    title: "SELECT 与 WHERE",
    tableSummary: "products(id, name, category, price, stock)、courses(id, dept, credits, is_open)、tickets(id, priority, status, assignee)",
    setupSql: `
CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL,
  stock INTEGER NOT NULL
);
INSERT INTO products VALUES
  (1, '机械键盘', 'peripheral', 299, 10),
  (2, '无线鼠标', 'peripheral', 99, 0),
  (3, 'USB集线器', 'peripheral', 129, 5),
  (4, '显示器', 'monitor', 1299, 3);

CREATE TABLE courses (
  id INTEGER PRIMARY KEY,
  dept TEXT NOT NULL,
  credits INTEGER NOT NULL,
  is_open INTEGER NOT NULL
);
INSERT INTO courses VALUES
  (1, 'CS', 4, 0),
  (2, 'CS', 2, 1),
  (3, 'MATH', 1, 1),
  (4, 'CS', 2, 0);

CREATE TABLE tickets (
  id INTEGER PRIMARY KEY,
  priority TEXT NOT NULL,
  status TEXT NOT NULL,
  assignee TEXT NOT NULL
);
INSERT INTO tickets VALUES
  (101, 'high', 'open', 'alice'),
  (102, 'low', 'open', 'bob'),
  (103, 'high', 'closed', 'bob'),
  (104, 'medium', 'open', 'alice');
`,
    starterSql: `-- 试试看：不加括号时 AND / OR 的优先级会查出哪条 MATH 课程？
SELECT id, dept, credits, is_open
FROM courses
WHERE dept = 'CS' AND credits >= 3 OR is_open = 1;`,
    verificationSql:
      "SELECT name FROM products WHERE category = 'peripheral' AND stock > 0 AND price <= 200;",
    expectedMinRows: 1,
  },
  SQL03: {
    nodeCode: "SQL03",
    title: "NULL 与三值逻辑",
    tableSummary:
      "users(id, email)、employees(id, name, dept)、submissions(id, score, reviewer)、devices(id, owner, status)、orders(id, user_id 含 NULL, amount, status)",
    setupSql: `
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  email TEXT
);
INSERT INTO users VALUES
  (1, 'alice@matu.edu'),
  (2, NULL),
  (3, ''),
  (4, NULL);

CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  dept TEXT
);
INSERT INTO employees VALUES
  (1, '张三', 'ENG'),
  (2, '李四', 'HR'),
  (3, '王五', NULL);

CREATE TABLE submissions (
  id INTEGER PRIMARY KEY,
  score INTEGER,
  reviewer TEXT
);
INSERT INTO submissions VALUES
  (1, 90, 'T1'),
  (2, NULL, 'T1'),
  (3, 75, NULL),
  (4, NULL, NULL);

CREATE TABLE devices (
  id INTEGER PRIMARY KEY,
  owner TEXT,
  status TEXT
);
INSERT INTO devices VALUES
  (1, 'u1', 'offline'),
  (2, 'u2', 'online'),
  (3, 'u3', NULL),
  (4, NULL, 'offline');

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  user_id INTEGER,
  amount INTEGER,
  status TEXT
);
INSERT INTO orders VALUES
  (101, 1, 120, 'paid'),
  (102, 2, NULL, 'pending'),
  (103, NULL, 80, 'cancelled'),
  (104, 3, 200, 'paid');
`,
    starterSql: `-- 试运行下面的错误写法，观察返回几行；再改成 IS NULL 对比结果！
SELECT id, email
FROM users
WHERE email = NULL;`,
    verificationSql: "SELECT id, email FROM users WHERE email IS NULL ORDER BY id;",
    expectedMinRows: 2,
  },
  SQL04: {
    nodeCode: "SQL04",
    title: "排序与分页",
    tableSummary: "exam_scores(id, score)、scores(student_id, name, score)",
    setupSql: `
CREATE TABLE exam_scores (
  id INTEGER PRIMARY KEY,
  score INTEGER
);
INSERT INTO exam_scores VALUES
  (1, 90),
  (2, NULL),
  (3, 80);

CREATE TABLE scores (
  student_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  score INTEGER NOT NULL
);
INSERT INTO scores VALUES
  (101, 'A', 95),
  (102, 'B', 90),
  (103, 'C', 90),
  (104, 'D', 90),
  (105, 'E', 85);
`,
    starterSql: `-- 观察 SQLite 默认 ORDER BY score ASC 时 NULL 排在哪里，再试试 NULLS LAST
SELECT id, score
FROM exam_scores
ORDER BY score ASC;`,
    verificationSql:
      "SELECT student_id, name, score FROM scores ORDER BY score DESC, student_id ASC LIMIT 2 OFFSET 2;",
    expectedMinRows: 2,
  },
  SQL05: {
    nodeCode: "SQL05",
    title: "聚合与分组",
    tableSummary: "students_bonus(id, class_name, bonus)、sales(id, region, amount, status)、reviews(id, product_id, rating)",
    setupSql: `
CREATE TABLE students_bonus (
  id INTEGER PRIMARY KEY,
  class_name TEXT NOT NULL,
  bonus INTEGER
);
INSERT INTO students_bonus VALUES
  (1, 'A班', 10),
  (2, 'A班', NULL),
  (3, 'B班', 20),
  (4, 'B班', NULL);

CREATE TABLE sales (
  id INTEGER PRIMARY KEY,
  region TEXT NOT NULL,
  amount INTEGER,
  status TEXT NOT NULL
);
INSERT INTO sales VALUES
  (1, 'East', 200, 'paid'),
  (2, 'East', 150, 'cancelled'),
  (3, 'East', 300, 'paid'),
  (4, 'West', 100, 'paid'),
  (5, 'West', NULL, 'paid');

CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  product_id TEXT NOT NULL,
  rating INTEGER
);
INSERT INTO reviews VALUES
  (1, 'P1', 5),
  (2, 'P1', 3),
  (3, 'P1', NULL),
  (4, 'P2', 4),
  (5, 'P2', NULL);
`,
    starterSql: `-- 对比 COUNT(*) 与 COUNT(bonus)，再尝试对 sales 按 region 分组聚合
SELECT COUNT(*) AS total_rows, COUNT(bonus) AS non_null_bonus
FROM students_bonus;`,
    verificationSql:
      "SELECT region, COUNT(*) AS cnt, SUM(amount) AS total FROM sales WHERE status = 'paid' GROUP BY region HAVING SUM(amount) >= 300;",
    expectedMinRows: 1,
  },
  SQL06: {
    nodeCode: "SQL06",
    title: "JOIN 与行数",
    tableSummary: "users(id, name)、orders(id, user_id, amount, status)、students(id, name)、enrollments(student_id, course, term)、projects/tasks",
    setupSql: `
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
INSERT INTO users VALUES
  (1, 'Alice'),
  (2, 'Bob');

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL
);
INSERT INTO orders VALUES
  (10, 1, 50, 'paid'),
  (11, 1, 80, 'pending'),
  (12, 99, 30, 'paid');

CREATE TABLE students (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
INSERT INTO students VALUES
  (1, '甲'),
  (2, '乙'),
  (3, '丙');

CREATE TABLE enrollments (
  student_id INTEGER NOT NULL,
  course TEXT NOT NULL,
  term TEXT NOT NULL
);
INSERT INTO enrollments VALUES
  (1, 'DB', '2026F'),
  (1, 'OS', '2026S'),
  (2, 'DB', '2026F');

CREATE TABLE projects (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL
);
INSERT INTO projects VALUES (1, 'P1'), (2, 'P2'), (3, 'P3');

CREATE TABLE tasks (
  id INTEGER PRIMARY KEY,
  project_id INTEGER NOT NULL,
  done INTEGER NOT NULL
);
INSERT INTO tasks VALUES (10, 1, 1), (11, 1, 0), (12, 2, 1);
`,
    starterSql: `-- 对比把 o.status = 'paid' 写在 WHERE 和写在 ON 中，Bob 是否还会出现？
SELECT u.id, u.name, o.id AS order_id, o.status
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
WHERE o.status = 'paid';`,
    verificationSql:
      "SELECT u.id, u.name, o.id AS order_id FROM users u LEFT JOIN orders o ON u.id = o.user_id AND o.status = 'paid' ORDER BY u.id;",
    expectedMinRows: 2,
  },
  SQL07: {
    nodeCode: "SQL07",
    title: "子查询与存在性",
    tableSummary: "students(id, name)、exemptions(student_id 含 NULL)、departments(id, name)、budgets(dept_id, year, amount)",
    setupSql: `
CREATE TABLE students (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
INSERT INTO students VALUES
  (1, 'A'),
  (2, 'B'),
  (3, 'C');

CREATE TABLE exemptions (
  student_id INTEGER
);
INSERT INTO exemptions VALUES
  (2),
  (NULL);

CREATE TABLE departments (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
INSERT INTO departments VALUES
  (10, '技术部'),
  (20, '市场部'),
  (30, '后勤部');

CREATE TABLE budgets (
  dept_id INTEGER,
  year INTEGER NOT NULL,
  amount INTEGER NOT NULL
);
INSERT INTO budgets VALUES
  (10, 2026, 50000),
  (NULL, 2026, 10000);
`,
    starterSql: `-- 亲自验证 NOT IN 遇到子查询含 NULL 时的“全空陷阱”，再改成 NOT EXISTS！
SELECT id, name
FROM students
WHERE id NOT IN (SELECT student_id FROM exemptions);`,
    verificationSql:
      "SELECT s.id, s.name FROM students s WHERE NOT EXISTS (SELECT 1 FROM exemptions e WHERE e.student_id = s.id) ORDER BY s.id;",
    expectedMinRows: 2,
  },
  SQL08: {
    nodeCode: "SQL08",
    title: "事务与原子性",
    tableSummary: "accounts(id, balance CHECK >= 0)、products(id, stock CHECK >= 0)、redeem_codes(code, status)",
    setupSql: `
CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  balance INTEGER NOT NULL CHECK (balance >= 0)
);
INSERT INTO accounts VALUES
  ('A', 500),
  ('B', 200);

CREATE TABLE products (
  id TEXT PRIMARY KEY,
  stock INTEGER NOT NULL CHECK (stock >= 0)
);
INSERT INTO products VALUES
  ('P1', 0),
  ('P2', 5);

CREATE TABLE redeem_codes (
  code TEXT PRIMARY KEY,
  status TEXT NOT NULL
);
INSERT INTO redeem_codes VALUES
  ('MATU-123', 'unused');
`,
    starterSql: `-- 实验事务原子性：尝试 BEGIN ... UPDATE ... ROLLBACK 后再查询余额
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 'A';
ROLLBACK;
SELECT id, balance FROM accounts ORDER BY id;`,
    verificationSql: "SELECT id, balance FROM accounts ORDER BY id;",
    expectedMinRows: 2,
  },
};

export function getSqlSandboxPreset(nodeCode: string): SqlSandboxPreset {
  return SQL_SANDBOX_PRESETS[nodeCode] ?? SQL_SANDBOX_PRESETS.SQL01;
}

/**
 * 提取建表语句中定义的所有表名（小写集合），用于校验动态模板是否引用了不存在的表。
 */
export function extractSetupTableNames(setupSql: string): Set<string> {
  const names = new Set<string>();
  const re = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["`[]?([a-zA-Z_][a-zA-Z0-9_]*)["`\]]?/gi;
  for (const match of setupSql.matchAll(re)) {
    if (match[1]) names.add(match[1].toLowerCase());
  }
  return names;
}

/**
 * 校验并解析 SQL 默认模板：
 * 若动态生成的 starterSql 包含注释之外的可执行语句且所有 FROM/JOIN 引用的表均存在于当前节点 setupSql，则使用动态模板；
 * 否则回退到已验证可直接运行的节点预设 starterSql，避免一运行即报 no such table。
 */
export function resolveRunnableSqlStarter(
  dynamicStarter: string | undefined,
  preset: SqlSandboxPreset
): string {
  const trimmed = dynamicStarter?.trim();
  if (!trimmed) return preset.starterSql;

  // 去掉单行与块注释后检查是否仍有可执行语句
  const stripped = trimmed
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\r\n]*/g, " ")
    .trim();
  if (!stripped) return preset.starterSql;

  const allowedTables = extractSetupTableNames(preset.setupSql);
  // 收集动态模板中可能自建的 CTE / 临时表名，避免误判
  const cteRe = /\b(?:WITH|,)\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+AS\s*\(/gi;
  for (const match of stripped.matchAll(cteRe)) {
    if (match[1]) allowedTables.add(match[1].toLowerCase());
  }
  for (const name of extractSetupTableNames(stripped)) {
    allowedTables.add(name);
  }

  const refRe = /\b(?:FROM|JOIN|UPDATE|INTO)\s+["`[]?([a-zA-Z_][a-zA-Z0-9_]*)["`\]]?/gi;
  for (const match of stripped.matchAll(refRe)) {
    const tbl = match[1]?.toLowerCase();
    if (!tbl || tbl === "select" || tbl === "values") continue;
    if (!allowedTables.has(tbl)) {
      return preset.starterSql;
    }
  }

  return trimmed;
}

const STARTER_COMMENT_EN: Record<string, string> = {
  SQL01: "-- Watch how the primary key student_no uniquely separates same-name students",
  SQL02: "-- Try it: without parentheses, which MATH course does AND/OR precedence return?",
  SQL03: "-- Run the wrong form below and count the rows; then switch to IS NULL and compare!",
  SQL04: "-- See where NULL lands by default with ORDER BY score ASC in SQLite, then try NULLS LAST",
  SQL05: "-- Compare COUNT(*) with COUNT(bonus), then group sales by region and aggregate",
  SQL06: "-- Compare o.status = 'paid' in WHERE vs ON — does Bob still appear?",
  SQL07: "-- Verify the NOT IN “all-null trap” when the subquery contains NULL, then switch to NOT EXISTS!",
  SQL08: "-- Experiment with transaction atomicity: BEGIN ... UPDATE ... ROLLBACK, then query the balance",
};

export function localizeSqlStarterSql(starterSql: string, nodeCode: string, en: boolean): string {
  if (!en) return starterSql;
  const comment = STARTER_COMMENT_EN[nodeCode];
  return comment ? starterSql.replace(/^--[^\r\n]*/, comment) : starterSql;
}

export function localizeSqlTableSummary(summary: string, en: boolean): string {
  return en ? summary.replaceAll("、", ", ") : summary;
}
