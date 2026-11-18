import type { NodeQuestionPrompt, PublicCourseNode } from "./types";

export const SQL_TRACK_META = {
  slug: "sql-foundations",
  title: "SQL 与数据库基础",
  version: "1",
  dialectPolicy:
    "采用通用 SQL 概念；示例以 SQLite 与 PostgreSQL 共同支持的基础语法为主，存在方言差异时在节点内显式标注。 首版暂不执行在线 SQL。",
};

export const SQL_CURRICULUM_NODES: PublicCourseNode[] = [
  {
    code: "SQL01",
    slug: "sql01-tables-rows-pk",
    title: "表、行与主键",
    orderIndex: 1,
    prerequisites: [],
    coreObjectives: [
      "区分表（关系）、行（记录/元组）与列（属性/字段）的职责",
      "理解主键必须满足唯一性（Unique）与非空性（NOT NULL）",
      "破除“物理存储顺序或当前插入顺序等于主键/稳定标识”的误区",
    ],
    dialectNotes:
      "SQLite 存在隐式 rowid（除非声明 WITHOUT ROWID），但教学与业务建模一律以显式声明的 PRIMARY KEY 为准；PostgreSQL 不自动提供行号标识。",
  },
  {
    code: "SQL02",
    slug: "sql02-select-where",
    title: "SELECT 与 WHERE",
    orderIndex: 2,
    prerequisites: ["SQL01"],
    coreObjectives: [
      "区分投影（SELECT 决定返回哪些列）与选择/过滤（WHERE 决定保留哪些行）",
      "正确组合 AND、OR 与括号优先级",
      "破除“SELECT 没选某列就不能在 WHERE 中使用它”或“选列会改变过滤行数”的误区",
    ],
    dialectNotes:
      "SQLite 与 PostgreSQL 在 SELECT / WHERE 布尔逻辑与括号优先级（AND 高于 OR）上行为完全一致；字符串常量统一使用单引号 'value'。",
  },
  {
    code: "SQL03",
    slug: "sql03-null-three-valued-logic",
    title: "NULL 与三值逻辑",
    orderIndex: 3,
    prerequisites: ["SQL02"],
    coreObjectives: [
      "理解 NULL 表示“未知/缺失”，而不是空字符串 '' 或数字 0",
      "掌握 SQL 三值逻辑（TRUE / FALSE / UNKNOWN）及 WHERE 只保留 TRUE 的规则",
      "正确使用 IS NULL / IS NOT NULL，避免使用 = NULL 或 != NULL",
    ],
    dialectNotes:
      "SQLite 与 PostgreSQL 均严格遵循标准 SQL 三值逻辑：任何值与 NULL 做 =、!=、<>、< 等比较都返回 UNKNOWN，WHERE 子句将 UNKNOWN 当作不满足（过滤掉）。",
  },
  {
    code: "SQL04",
    slug: "sql04-order-limit-pagination",
    title: "排序与分页",
    orderIndex: 4,
    prerequisites: ["SQL02"],
    coreObjectives: [
      "理解不加 ORDER BY 时结果集顺序无保证",
      "掌握多列排序、LIMIT / OFFSET 分页及并列值导致的分页漂移/不稳定问题",
      "学会在排序键末尾追加唯一确定列（如主键 id）保证确定性分页",
    ],
    dialectNotes:
      "重点方言差异：ORDER BY score ASC 时，SQLite 默认将 NULL 排在最前面（NULLS FIRST），而 PostgreSQL 默认将 NULL 排在最后面（NULLS LAST）；跨库可显式书写 NULLS FIRST / NULLS LAST（SQLite 3.30+ 与 PostgreSQL 均支持）。",
  },
  {
    code: "SQL05",
    slug: "sql05-aggregation-grouping",
    title: "聚合与分组",
    orderIndex: 5,
    prerequisites: ["SQL03"],
    coreObjectives: [
      "区分 COUNT(*)（统计行数，包含 NULL）与 COUNT(col)（忽略 col 为 NULL 的行）",
      "区分 WHERE（分组前过滤行）与 HAVING（分组后过滤组）",
      "理解 SELECT 列表中非聚合列必须出现在 GROUP BY 中的原因",
    ],
    dialectNotes:
      "PostgreSQL 严格禁止在 SELECT 中出现既不在 GROUP BY 中又未被聚合函数包裹的列（除非函数依赖于主键）；SQLite 在部分旧模式下不报错但会任意取值，教学中必须统一要求严格遵循标准 GROUP BY 规则。",
  },
  {
    code: "SQL06",
    slug: "sql06-join-cardinality",
    title: "JOIN 与行数",
    orderIndex: 6,
    prerequisites: ["SQL03"],
    coreObjectives: [
      "理解 INNER JOIN 与 LEFT JOIN 的集合语义及行数变化（可能减少、不变，或在一对多/多对多时成倍增加）",
      "理解 LEFT JOIN 匹配不到右表行时，右表列以 NULL 填充",
      "区分 LEFT JOIN 中条件写在 ON 与写在 WHERE 之间的关键差异（避免把 LEFT JOIN 意外退化成 INNER JOIN）",
    ],
    dialectNotes: "标准 JOIN ON / WHERE 语义在 SQLite 与 PostgreSQL 中完全一致。",
  },
  {
    code: "SQL07",
    slug: "sql07-subquery-exists-in",
    title: "子查询与存在性",
    orderIndex: 7,
    prerequisites: ["SQL05", "SQL06"],
    coreObjectives: [
      "掌握 IN / EXISTS 进行成员与存在性判断的语义",
      "彻底理解 NOT IN 遇到子查询返回 NULL 时整句恒不返回任何行的经典陷阱",
      "掌握用 NOT EXISTS 安全表达“不存在”语义",
    ],
    dialectNotes:
      "SQLite 与 PostgreSQL 均严格按 SQL 三值逻辑展开 NOT IN：x NOT IN (a, NULL) 等价于 x != a AND x != NULL，后者为 UNKNOWN，导致整个表达式永不为 TRUE。",
  },
  {
    code: "SQL08",
    slug: "sql08-transactions-atomicity",
    title: "事务与原子性",
    orderIndex: 8,
    prerequisites: ["SQL06"],
    coreObjectives: [
      "理解多条 SQL 语句在自动提交（autocommit）模式下各自独立成功/失败的风险",
      "掌握 BEGIN / COMMIT / ROLLBACK 保证多步状态变更的原子性（要么全成功，要么全回滚）",
      "认识事务的局限：数据库事务不能回滚已经发出的外部网络请求（如第三方 API/邮件）",
    ],
    dialectNotes:
      "PostgreSQL 使用 BEGIN ... COMMIT / ROLLBACK；SQLite 也支持 BEGIN [TRANSACTION] ... COMMIT / ROLLBACK。注意在默认 autocommit 模式下，未显式开启事务时每条语句单独提交。",
  },
];

// 仅包含展示给学生的题面（参考答案要点保留在服务端，不下发浏览器）
export const MOCK_QUESTIONS_BY_NODE: Record<string, NodeQuestionPrompt[]> = {
  SQL01: [
    {
      questionId: "SQL01-concept-01",
      checkType: "concept",
      promptToStudent:
        "某高校教务系统需要建一张 `students` 表，目前有列：`name`（姓名）、`major`（专业）、`enroll_year`（入学年份）、`student_no`（学号）。如果让你选一列作为主键（PRIMARY KEY），你会选哪一列？为什么不能用 `name` 或“表格里的第几行”来唯一标识学生？",
    },
    {
      questionId: "SQL01-boundary-01",
      checkType: "boundary",
      promptToStudent:
        "在设计 `users` 表时，有同学提议用 `email`（允许部分仅手机号注册的用户该列留 `NULL`）作为主键；还有同学提议用 `row_index`（手动按 1, 2, 3 编号，但删除第 2 行后把第 3 行改回 2）。这两种方案各自踩了主键约束的什么边界问题？",
    },
    {
      questionId: "SQL01-app-01",
      checkType: "application",
      promptToStudent:
        "【独立验收】新建一张社团成员表 `club_members`，候选字段有：`member_name`（成员姓名）、`student_id`（学号，非空且校内唯一）、`department`（学院）、`joined_at`（加入时间）。请写出你选定的主键字段，并说明如果强行把 `member_name` 设为主键，在录入第二位同名同学时会发生什么。",
    },
    {
      questionId: "SQL01-app-02",
      checkType: "application",
      promptToStudent:
        "【变式应用】某课程选课记录表 `enrollments` 需要记录“哪个学生在哪个学期选了哪门课”，字段有 `student_id`、`course_id`、`semester`、`score`。已知同一学生可以选多门课，同一门课也有很多学生选，甚至同一学生重修时会在不同学期再选同一门课。单靠 `student_id` 或 `(student_id, course_id)` 能否作为主键？你认为应该如何定义主键？",
    },
  ],
  SQL02: [
    {
      questionId: "SQL02-concept-01",
      checkType: "concept",
      promptToStudent:
        "如果表 `orders` 有 100 行，其中 20 行的 `status = 'paid'`。下面两条查询返回的行数分别是多少？第二条语句中 `status` 没有写在 `SELECT` 后面，能否在 `WHERE` 中正常过滤？\n1) `SELECT id, status, amount FROM orders WHERE status = 'paid';`\n2) `SELECT id FROM orders WHERE status = 'paid';`",
    },
    {
      questionId: "SQL02-boundary-01",
      checkType: "boundary",
      promptToStudent:
        "有表 `courses(id, dept, credits, is_open)`，某同学想查询“计算机学院（dept='CS'）中，学分 >= 3 或者处于开放状态（is_open=1）的课程”，写出了：`SELECT id FROM courses WHERE dept = 'CS' AND credits >= 3 OR is_open = 1;`。假设有一门数学学院（dept='MATH'）学分为 1 但 `is_open = 1` 的课程，这条 SQL 会不会把它查出来？为什么？",
    },
    {
      questionId: "SQL02-app-01",
      checkType: "application",
      promptToStudent:
        "已知 `products(id, name, category, price, stock)` 数据如下：\n- (1, '机械键盘', 'peripheral', 299, 10)\n- (2, '无线鼠标', 'peripheral', 99, 0)\n- (3, 'USB集线器', 'peripheral', 129, 5)\n- (4, '显示器', 'monitor', 1299, 3)\n请写出一条 SQL，只返回**外设类（'peripheral'）且有库存（stock > 0）且价格不超过 200** 的商品名称（`name`），并推导出最终返回哪些行。",
    },
    {
      questionId: "SQL02-app-02",
      checkType: "application",
      promptToStudent:
        "【变式应用】已知 `tickets(id, priority, status, assignee)` 数据如下：\n- (101, 'high', 'open', 'alice')\n- (102, 'low', 'open', 'bob')\n- (103, 'high', 'closed', 'bob')\n- (104, 'medium', 'open', 'alice')\n请写出 SQL 查询“状态为 `'open'`，且负责人是 `'alice'` 或者优先级为 `'high'`”的工单 `id`，并说明最终会返回哪些 `id`。",
    },
  ],
  SQL03: [
    {
      questionId: "SQL03-concept-01",
      checkType: "concept",
      promptToStudent:
        "某同学想找出所有没有填写邮箱（`email` 为 `NULL`）的用户，写出了：`SELECT id FROM users WHERE email = NULL;`。执行后发现 0 条记录被返回，即使表里明明有邮箱为空的用户。请解释原因，并给出正确写法。",
    },
    {
      questionId: "SQL03-boundary-01",
      checkType: "boundary",
      promptToStudent:
        "表 `employees(id, name, dept)` 有 3 行数据：\n- (1, '张三', 'ENG')\n- (2, '李四', 'HR')\n- (3, '王五', NULL)\n执行 `SELECT name FROM employees WHERE dept != 'ENG';`，请问 `'王五'` 会不会出现在结果里？为什么？",
    },
    {
      questionId: "SQL03-app-01",
      checkType: "application",
      promptToStudent:
        "表 `submissions(id, score, reviewer)` 数据如下：\n- (1, 90, 'T1')\n- (2, NULL, 'T1')\n- (3, 75, NULL)\n- (4, NULL, NULL)\n请推导执行 `SELECT id FROM submissions WHERE score >= 80 OR reviewer IS NULL;` 会返回哪些 `id`，并分别解释第 2 行和第 4 行为什么被保留或排除。",
    },
    {
      questionId: "SQL03-app-02",
      checkType: "application",
      promptToStudent:
        "【变式应用】表 `devices(id, owner, status)` 数据如下：\n- (1, 'u1', 'offline')\n- (2, 'u2', 'online')\n- (3, 'u3', NULL)\n- (4, NULL, 'offline')\n请写出查询“状态明确不是 `'online'`（含状态尚未上报即 `NULL` 的设备）”的 SQL，并推导出返回哪些设备 `id`。",
    },
  ],
  SQL04: [
    {
      questionId: "SQL04-concept-01",
      checkType: "concept",
      promptToStudent:
        "开发排行榜接口时，某同学写了 `SELECT id, name, score FROM players LIMIT 10;`（未写 `ORDER BY`），理由是“表里本来就是按先后顺序插进去的”。这种写法有什么隐患？",
    },
    {
      questionId: "SQL04-boundary-01",
      checkType: "boundary",
      promptToStudent:
        "表 `exam_scores(id, score)` 有数据：(1, 90), (2, NULL), (3, 80)。如果只写 `SELECT id, score FROM exam_scores ORDER BY score ASC LIMIT 2;`，在 SQLite 和 PostgreSQL 里结果可能有什么差异？怎么写能消除这种方言差异？",
    },
    {
      questionId: "SQL04-app-01",
      checkType: "application",
      promptToStudent:
        "学生成绩表 `scores(student_id, name, score)` 数据如下：\n- (101, 'A', 95)\n- (102, 'B', 90)\n- (103, 'C', 90)\n- (104, 'D', 90)\n- (105, 'E', 85)\n要实现“按成绩从高到低分页，每页 2 条，成绩相同按学号从小到大排”，请写出查询**第 2 页**的 SQL，并列出第 2 页返回哪两位同学。",
    },
    {
      questionId: "SQL04-app-02",
      checkType: "application",
      promptToStudent:
        "【变式应用】文章表 `posts(id, published_at, views)` 中，第 1 页查最新发布的 3 篇文章。若有多篇文章在同一秒 `published_at` 发布，仅写 `ORDER BY published_at DESC LIMIT 3 OFFSET 3` 在翻到第 2 页时可能出现什么问题？请写出改进后的第 2 页 SQL。",
    },
  ],
  SQL05: [
    {
      questionId: "SQL05-concept-01",
      checkType: "concept",
      promptToStudent:
        "表 `students(id, class_name, bonus)` 共有 4 行，其中 `bonus` 列的值分别是 `10, NULL, 20, NULL`。请问 `SELECT COUNT(*), COUNT(bonus) FROM students;` 的输出分别是什么？为什么不同？",
    },
    {
      questionId: "SQL05-boundary-01",
      checkType: "boundary",
      promptToStudent:
        "某同学想统计“单笔金额大于 100 的订单中，每个用户总消费超过 500 的记录”，写出了：`SELECT user_id, SUM(amount) FROM orders WHERE amount > 100 AND SUM(amount) > 500 GROUP BY user_id;`。这条语句哪里错了？请说明原因并修改。",
    },
    {
      questionId: "SQL05-app-01",
      checkType: "application",
      promptToStudent:
        "表 `sales(id, region, amount, status)` 数据如下：\n- (1, 'East', 200, 'paid')\n- (2, 'East', 150, 'cancelled')\n- (3, 'East', 300, 'paid')\n- (4, 'West', 100, 'paid')\n- (5, 'West', NULL, 'paid')\n请写出 SQL：只统计状态为 `'paid'` 的订单，按 `region` 分组，计算每个区域的已支付订单数 `COUNT(*)` 和总金额 `SUM(amount)`，并只保留总金额 >= 300 的区域。请给出最终输出结果。",
    },
    {
      questionId: "SQL05-app-02",
      checkType: "application",
      promptToStudent:
        "【变式应用】表 `reviews(id, product_id, rating)` 数据如下：\n- (1, 'P1', 5)\n- (2, 'P1', 3)\n- (3, 'P1', NULL)\n- (4, 'P2', 4)\n- (5, 'P2', NULL)\n请写出 SQL 查询每个商品的有效评分次数 `COUNT(rating)` 与平均分 `AVG(rating)`，并只保留至少有 2 条有效评分的商品。请问会返回哪几个商品，各自数值是多少？",
    },
  ],
  SQL06: [
    {
      questionId: "SQL06-concept-01",
      checkType: "concept",
      promptToStudent:
        "表 `users(id, name)` 有 2 行：(1, 'Alice'), (2, 'Bob')。表 `orders(id, user_id, amount)` 有 3 行：(10, 1, 50), (11, 1, 80), (12, 99, 30)。请问以下两条查询分别返回多少行？\n1) `SELECT u.id, o.id FROM users u INNER JOIN orders o ON u.id = o.user_id;`\n2) `SELECT u.id, o.id FROM users u LEFT JOIN orders o ON u.id = o.user_id;`",
    },
    {
      questionId: "SQL06-boundary-01",
      checkType: "boundary",
      promptToStudent:
        "接上题表结构，新增场景：要“查出所有用户及其**已支付**（`o.status = 'paid'`）的订单，没有已支付订单的用户也要显示一行”。某同学写了：\n`SELECT u.id, o.id FROM users u LEFT JOIN orders o ON u.id = o.user_id WHERE o.status = 'paid';`\n如果 Bob 没有任何订单，Bob 还会出现吗？为什么？请写出正确 SQL。",
    },
    {
      questionId: "SQL06-app-01",
      checkType: "application",
      promptToStudent:
        "表 `students(id, name)` 数据：(1, '甲'), (2, '乙'), (3, '丙')。\n表 `enrollments(student_id, course, term)` 数据：(1, 'DB', '2026F'), (1, 'OS', '2026S'), (2, 'DB', '2026F')。\n请写出一条保留所有学生、仅关联 `'2026F'` 学期选课记录的 SQL，并推导出最终返回的所有结果行（用 `(student_id, name, course)` 表示）。",
    },
    {
      questionId: "SQL06-app-02",
      checkType: "application",
      promptToStudent:
        "【变式应用】使用反连接（Anti-join）模式：表 `projects(id, title)` 数据为 (1, 'P1'), (2, 'P2'), (3, 'P3')；表 `tasks(id, project_id, done)` 数据为 (10, 1, 1), (11, 1, 0), (12, 2, 1)。请用 `LEFT JOIN` 写出查询“**没有任何任务**的项目 `id` 和 `title`”，说明筛选条件该写在 `WHERE` 还是 `ON`，并给出结果。",
    },
  ],
  SQL07: [
    {
      questionId: "SQL07-concept-01",
      checkType: "concept",
      promptToStudent:
        "某同学想查“不在黑名单里的用户”，写了：`SELECT id FROM users WHERE id NOT IN (SELECT user_id FROM blacklist);`。只要 `blacklist` 里有一条记录的 `user_id` 为 `NULL`，这条查询就会返回 0 行。请用逻辑展开解释为什么。",
    },
    {
      questionId: "SQL07-boundary-01",
      checkType: "boundary",
      promptToStudent:
        "如果子查询写成 `WHERE EXISTS (SELECT NULL FROM orders o WHERE o.user_id = u.id)`，外层会因为子查询 `SELECT NULL` 而判定为 FALSE 吗？为什么？",
    },
    {
      questionId: "SQL07-app-01",
      checkType: "application",
      promptToStudent:
        "表 `students(id, name)`：(1, 'A'), (2, 'B'), (3, 'C')。\n表 `exemptions(student_id)`（免修名单，可能含脏数据 NULL）：(2), (NULL)。\n我们需要查出**不在免修名单中**的学生（应返回 1 和 3）。以下两个方案该选哪一个？另一个会返回什么？\nA) `SELECT id, name FROM students WHERE id NOT IN (SELECT student_id FROM exemptions);`\nB) `SELECT s.id, s.name FROM students s WHERE NOT EXISTS (SELECT 1 FROM exemptions e WHERE e.student_id = s.id);`",
    },
    {
      questionId: "SQL07-app-02",
      checkType: "application",
      promptToStudent:
        "【变式应用】表 `departments(id, name)`：(10, '技术部'), (20, '市场部'), (30, '后勤部')。\n表 `budgets(dept_id, year, amount)`：(10, 2026, 50000), (NULL, 2026, 10000)。\n请用安全写法写出查询“在 2026 年**尚未分配任何预算**的部门 `id` 和 `name`”的 SQL，并推导出返回结果。",
    },
  ],
  SQL08: [
    {
      questionId: "SQL08-concept-01",
      checkType: "concept",
      promptToStudent:
        "实现银行转账时，程序依次发送两条独立 SQL：\n1) `UPDATE accounts SET balance = balance - 100 WHERE id = 'A';`\n2) `UPDATE accounts SET balance = balance + 100 WHERE id = 'B';`\n在未显式开启事务（默认 autocommit）时，如果第 2 句执行失败或服务器在第 1 句后崩溃，会发生什么？为什么需要 `BEGIN / COMMIT / ROLLBACK`？",
    },
    {
      questionId: "SQL08-boundary-01",
      checkType: "boundary",
      promptToStudent:
        "某同学设计“用户兑换算力包”流程：先 `BEGIN;` → 修改订单状态 → 增加用户额度 → **在事务还没 COMMIT 时直接调用第三方短信平台发通知** → 随后发现并发冲突执行了 `ROLLBACK;`。请问用户收到的短信能被 `ROLLBACK` 撤回吗？这类外部调用应该怎么安排才合理？",
    },
    {
      questionId: "SQL08-app-01",
      checkType: "application",
      promptToStudent:
        "【独立验收】某电商下单需完成两步：1）`products` 表库存 `stock` 减 1（表有 `CHECK (stock >= 0)` 约束）；2）`orders` 表插入一条新订单。已知商品 P1 当前 `stock = 0`。请写出包含事务边界的 SQL 执行流程，并说明当第 1 步或第 2 步失败时应执行什么指令、最终库里状态如何。",
    },
    {
      questionId: "SQL08-app-02",
      checkType: "application",
      promptToStudent:
        "【变式应用】对应学习平台“核销兑换码”场景：`redeem_codes(code, status)` 初始为 `('MATU-123', 'unused')`，`entitlement_grants(user_id, available)` 初始为 `('u1', 50)`。请用 `BEGIN / COMMIT / ROLLBACK` 写出防止并发重复核销的 SQL 事务思路（提示：更新兑换码时带条件 `WHERE code = 'MATU-123' AND status = 'unused'` 并判断受影响行数），并说明如果中途更新额度失败该如何处理。",
    },
  ],
};
