import { NodeQuestionPrompt, PublicCourseNode } from "./types";

export const SQL_TRACK_META = {
  slug: "sql-foundations",
  title: "SQL 与数据库基础",
  version: "1",
  dialectPolicy:
    "采用通用 SQL 概念；示例以 SQLite 与 PostgreSQL 共同支持的基础语法为主，方言差异在节点内显式标注。首版暂不执行在线 SQL。",
};

export const SQL_CURRICULUM_NODES: PublicCourseNode[] = [
  {
    code: "SQL01",
    slug: "sql01-tables-rows-pk",
    title: "表、行与主键",
    orderIndex: 1,
    prerequisites: [],
    coreObjectives: [
      "区分表、行与列的职责",
      "理解主键的唯一性（Unique）与非空性（NOT NULL）",
      "破除“行顺序等于主键”的误区",
    ],
    dialectNotes: "SQLite 存在隐式 rowid，但教学与建模一律以显式 PRIMARY KEY 为准；PostgreSQL 不自动提供行号标识。",
  },
  {
    code: "SQL02",
    slug: "sql02-select-where",
    title: "SELECT 与 WHERE",
    orderIndex: 2,
    prerequisites: ["SQL01"],
    coreObjectives: [
      "区分投影（SELECT）与过滤（WHERE）",
      "正确使用 AND / OR 与括号优先级",
      "理解未出现在 SELECT 中的列仍可用于 WHERE",
    ],
    dialectNotes: "SQLite 与 PostgreSQL 在布尔逻辑及 AND 高于 OR 优先级上行为一致。",
  },
  {
    code: "SQL03",
    slug: "sql03-null-three-valued-logic",
    title: "NULL 与三值逻辑",
    orderIndex: 3,
    prerequisites: ["SQL02"],
    coreObjectives: [
      "理解 NULL 代表未知/缺失，而非 0 或空字符串",
      "掌握 TRUE / FALSE / UNKNOWN 三值逻辑",
      "正确使用 IS NULL / IS NOT NULL",
    ],
    dialectNotes: "两库均遵循标准三值逻辑：任何值与 NULL 做 = 或 != 比较都返回 UNKNOWN，WHERE 仅保留 TRUE。",
  },
  {
    code: "SQL04",
    slug: "sql04-order-limit-pagination",
    title: "排序与分页",
    orderIndex: 4,
    prerequisites: ["SQL02"],
    coreObjectives: [
      "理解无 ORDER BY 时结果集无默认有序保证",
      "解决排序并列值导致的分页漂移",
      "在 ORDER BY 末尾追加主键作为决胜列",
    ],
    dialectNotes: "升序时 SQLite 默认 NULLS FIRST，PostgreSQL 默认 NULLS LAST；跨库可显式指定 NULLS FIRST / NULLS LAST。",
  },
  {
    code: "SQL05",
    slug: "sql05-aggregation-grouping",
    title: "聚合与分组",
    orderIndex: 5,
    prerequisites: ["SQL03"],
    coreObjectives: [
      "区分 COUNT(*) 与 COUNT(col)",
      "区分 WHERE（分组前）与 HAVING（分组后）",
      "遵守非聚合列必须出现在 GROUP BY 中的规则",
    ],
    dialectNotes: "PostgreSQL 严格禁止 SELECT 中出现未分组也未聚合的列；教学中统一要求严格遵守标准 GROUP BY。",
  },
  {
    code: "SQL06",
    slug: "sql06-join-cardinality",
    title: "JOIN 与行数",
    orderIndex: 6,
    prerequisites: ["SQL03"],
    coreObjectives: [
      "理解一对多连接会导致结果行数增加",
      "理解 LEFT JOIN 未匹配行右表补 NULL",
      "区分右表过滤条件写在 ON 与 WHERE 中的差异",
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
      "掌握 IN 与 EXISTS 的存在性判断",
      "彻底理解 NOT IN 遇 NULL 返回空集的陷阱",
      "使用 NOT EXISTS 安全表达反存在语义",
    ],
    dialectNotes: "两库均严格按三值逻辑展开 NOT IN：含一个 NULL 即导致整句永不为 TRUE。",
  },
  {
    code: "SQL08",
    slug: "sql08-transactions-atomicity",
    title: "事务与原子性",
    orderIndex: 8,
    prerequisites: ["SQL06"],
    coreObjectives: [
      "理解默认自动提交模式下多条 SQL 的风险",
      "掌握 BEGIN / COMMIT / ROLLBACK 保证原子性",
      "理解数据库事务无法回滚已发出的外部网络调用",
    ],
    dialectNotes: "PostgreSQL 与 SQLite 均支持 BEGIN ... COMMIT / ROLLBACK 事务边界。",
  },
];

// 仅包含展示给学生的题面（参考答案要点保留在服务端，不下发浏览器）
export const MOCK_QUESTIONS_BY_NODE: Record<string, NodeQuestionPrompt[]> = {
  SQL01: [
    {
      questionId: "SQL01-concept-01",
      checkType: "concept",
      promptToStudent:
        "某高校教务系统需要建一张 `students` 表，目前有列：`name`、`major`、`enroll_year`、`student_no`（学号）。你会选哪一列作为主键（PRIMARY KEY）？为什么不能用 `name` 或“表格里的第几行”来唯一标识学生？",
    },
    {
      questionId: "SQL01-boundary-01",
      checkType: "boundary",
      promptToStudent:
        "设计 `users` 表时，有同学提议用允许为空（`NULL`）的 `email` 作主键；也有人用手动编号 `row_index`（删除第 2 行后把第 3 行改回 2）。这两种方案分别踩了什么边界问题？",
    },
    {
      questionId: "SQL01-app-01",
      checkType: "application",
      promptToStudent:
        "社团成员表 `club_members` 有字段：`member_name`、`student_id`（非空唯一）、`department`、`joined_at`。请选定主键并说明强行用 `member_name` 作主键在录入第二位同名同学时会发生什么。",
    },
    {
      questionId: "SQL01-app-02",
      checkType: "application",
      promptToStudent:
        "【独立复测变式】选课记录表 `enrollments(student_id, course_id, semester, score)` 支持同一学生在不同学期重修同一门课。单靠 `student_id` 或 `(student_id, course_id)` 能否作主键？应如何设计？",
    },
  ],
  SQL02: [
    {
      questionId: "SQL02-concept-01",
      checkType: "concept",
      promptToStudent:
        "表 `orders` 有 100 行，其中 20 行 `status = 'paid'`。`SELECT id FROM orders WHERE status = 'paid';` 返回多少行？`status` 没写在 `SELECT` 里，能否正常用于 `WHERE`？",
    },
    {
      questionId: "SQL02-boundary-01",
      checkType: "boundary",
      promptToStudent:
        "执行 `SELECT id FROM courses WHERE dept = 'CS' AND credits >= 3 OR is_open = 1;`，一门 `dept='MATH'`、学分 1 但 `is_open = 1` 的课程会被查出来吗？为什么？",
    },
    {
      questionId: "SQL02-app-01",
      checkType: "application",
      promptToStudent:
        "表 `products(id, name, category, price, stock)` 有数据 (1,'机械键盘','peripheral',299,10), (2,'无线鼠标','peripheral',99,0), (3,'USB集线器','peripheral',129,5), (4,'显示器','monitor',1299,3)。请写出查询“外设类、有库存、价格<=200”商品名称的 SQL 并给出结果。",
    },
    {
      questionId: "SQL02-app-02",
      checkType: "application",
      promptToStudent:
        "【独立复测变式】工单表 `tickets(id, priority, status, assignee)` 需查询“状态为 `'open'`，且负责人是 `'alice'` 或者优先级为 `'high'`”的工单 `id`，请写出 SQL。",
    },
  ],
  SQL03: [
    {
      questionId: "SQL03-concept-01",
      checkType: "concept",
      promptToStudent:
        "写 `SELECT id FROM users WHERE email = NULL;` 为什么一条记录都查不到？正确写法是什么？",
    },
    {
      questionId: "SQL03-boundary-01",
      checkType: "boundary",
      promptToStudent:
        "员工表有 (1,'张三','ENG'), (2,'李四','HR'), (3,'王五',NULL)。执行 `SELECT name FROM employees WHERE dept != 'ENG';`，王五会出现在结果里吗？",
    },
    {
      questionId: "SQL03-app-01",
      checkType: "application",
      promptToStudent:
        "表 `submissions(id, score, reviewer)` 有 (1,90,'T1'), (2,NULL,'T1'), (3,75,NULL), (4,NULL,NULL)。执行 `WHERE score >= 80 OR reviewer IS NULL` 会返回哪些 `id`？",
    },
    {
      questionId: "SQL03-app-02",
      checkType: "application",
      promptToStudent:
        "【独立复测变式】设备表 `devices(id, owner, status)` 需查出所有“状态明确不是 `'online'`（含 `status IS NULL`）”的设备 `id`，请写出 SQL。",
    },
  ],
  SQL04: [
    {
      questionId: "SQL04-concept-01",
      checkType: "concept",
      promptToStudent: "不写 `ORDER BY` 直接写 `SELECT id, name, score FROM players LIMIT 10;` 有什么隐患？",
    },
    {
      questionId: "SQL04-boundary-01",
      checkType: "boundary",
      promptToStudent: "`ORDER BY score ASC LIMIT 2` 在面对 `(1,90),(2,NULL),(3,80)` 时，SQLite 和 PostgreSQL 返回有何差异？如何消解？",
    },
    {
      questionId: "SQL04-app-01",
      checkType: "application",
      promptToStudent: "成绩表 `scores` 有同分 90 分多人，要求按成绩降序、同分按学号升序，每页 2 条，写出第 2 页 SQL。",
    },
    {
      questionId: "SQL04-app-02",
      checkType: "application",
      promptToStudent: "【独立复测变式】多篇文章同一秒 `published_at` 发布，仅按 `published_at DESC` 分页会有什么问题？请写出改进 SQL。",
    },
  ],
  SQL05: [
    {
      questionId: "SQL05-concept-01",
      checkType: "concept",
      promptToStudent: "`bonus` 列值为 `10, NULL, 20, NULL`，`COUNT(*)` 与 `COUNT(bonus)` 分别返回多少？为什么？",
    },
    {
      questionId: "SQL05-boundary-01",
      checkType: "boundary",
      promptToStudent: "`SELECT user_id, SUM(amount) FROM orders WHERE amount > 100 AND SUM(amount) > 500 GROUP BY user_id;` 哪里错了？",
    },
    {
      questionId: "SQL05-app-01",
      checkType: "application",
      promptToStudent: "统计 `status='paid'` 的订单按 `region` 分组，只保留总金额 >= 300 的区域，写出 SQL。",
    },
    {
      questionId: "SQL05-app-02",
      checkType: "application",
      promptToStudent: "【独立复测变式】查询 `reviews(id, product_id, rating)` 每个商品有效评分次数与平均分，只保留至少有 2 条有效评分的商品。",
    },
  ],
  SQL06: [
    {
      questionId: "SQL06-concept-01",
      checkType: "concept",
      promptToStudent: "Alice 有 2 笔订单，Bob 无订单，还有 1 笔无主订单。`INNER JOIN` 和 `LEFT JOIN` 分别返回几行？",
    },
    {
      questionId: "SQL06-boundary-01",
      checkType: "boundary",
      promptToStudent: "为什么把 `o.status = 'paid'` 写在 `LEFT JOIN` 的 `WHERE` 里会把没订单的 Bob 过滤掉？怎么改？",
    },
    {
      questionId: "SQL06-app-01",
      checkType: "application",
      promptToStudent: "写出保留所有学生、仅关联 `'2026F'` 学期选课记录的 SQL 并推导结果行。",
    },
    {
      questionId: "SQL06-app-02",
      checkType: "application",
      promptToStudent: "【独立复测变式】用 `LEFT JOIN` 查出没有任何任务的项目，说明筛选条件应放 `WHERE` 还是 `ON`。",
    },
  ],
  SQL07: [
    {
      questionId: "SQL07-concept-01",
      checkType: "concept",
      promptToStudent: "为什么 `blacklist` 只要有一行 `user_id IS NULL`，`id NOT IN (SELECT user_id FROM blacklist)` 就返回 0 行？",
    },
    {
      questionId: "SQL07-boundary-01",
      checkType: "boundary",
      promptToStudent: "`WHERE EXISTS (SELECT NULL FROM orders o WHERE o.user_id = u.id)` 会因为子查询 `SELECT NULL` 判定为 FALSE 吗？",
    },
    {
      questionId: "SQL07-app-01",
      checkType: "application",
      promptToStudent: "免修名单含 `NULL` 时，在 `NOT IN` 和 `NOT EXISTS` 方案中该选哪一个？另一个返回什么？",
    },
    {
      questionId: "SQL07-app-02",
      checkType: "application",
      promptToStudent: "【独立复测变式】预算表含 `dept_id=NULL` 脏数据，安全查询 2026 年尚未分配预算的部门。",
    },
  ],
  SQL08: [
    {
      questionId: "SQL08-concept-01",
      checkType: "concept",
      promptToStudent: "默认自动提交下，扣款 `UPDATE` 成功但加款 `UPDATE` 失败会发生什么？为何需要 `BEGIN/COMMIT/ROLLBACK`？",
    },
    {
      questionId: "SQL08-boundary-01",
      checkType: "boundary",
      promptToStudent: "如果在事务未提交前就调用外部短信 API，随后数据库 `ROLLBACK`，发出的短信能撤回吗？应如何安排？",
    },
    {
      questionId: "SQL08-app-01",
      checkType: "application",
      promptToStudent: "商品 `stock=0`（有 `CHECK(stock>=0)` 约束），写出下单扣库存+插订单的事务边界与失败回滚行为。",
    },
    {
      questionId: "SQL08-app-02",
      checkType: "application",
      promptToStudent: "【独立复测变式】用 `BEGIN/COMMIT/ROLLBACK` 与条件更新写出防止并发重复核销兑换码的 SQL 事务思路。",
    },
  ],
};
