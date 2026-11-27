import type { CheckType } from "../types";

export interface JudgeAnswerPreset {
  misconceptionLabel: string;
  misconceptionAnswer: string;
  correctLabel: string;
  correctAnswer: string;
}

const SQL_QUESTION_PRESETS: Record<string, JudgeAnswerPreset> = {
  "SQL01-concept-01": {
    misconceptionLabel: "填入典型误区（用行号/姓名当主键）",
    misconceptionAnswer: "我觉得用 name（姓名）或者表格里的第几行顺序做主键就行，反正插进去顺序固定，一眼就能找到人。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "选 student_no（学号）作主键。因为主键必须同时满足唯一性（不可重复）和非空性（NOT NULL）；name 可能重名，关系表是无序集合，行号会随删除、更新或查询计划变化，不能作稳定标识。",
  },
  "SQL01-boundary-01": {
    misconceptionLabel: "填入典型误区（忽略 NULL 与重编号风险）",
    misconceptionAnswer: "email 允许 NULL 应该没关系，空值就当成一个特殊值；删除后把行号重新排成 1,2,3 反而更整齐。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "允许 NULL 的 email 违反了主键必须非空（NOT NULL）的约束；删除后手动重编号会改动已有记录的主键值，破坏外键引用稳定性与历史关联一致性（主键应尽量不可变）。",
  },
  "SQL01-app-01": {
    misconceptionLabel: "填入典型误区（误以为同名会自动覆盖）",
    misconceptionAnswer: "选 member_name，如果录第二个同名同学数据库应该会自动加一条新行或者覆盖旧的。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "选 student_id 作为主键。如果强行把 member_name 设为主键，录入第二位同名同学时会触发主键唯一性冲突（UNIQUE constraint failed / duplicate key），导致插入失败。",
  },
  "SQL01-app-02": {
    misconceptionLabel: "填入典型误区（只用两列忽略重修）",
    misconceptionAnswer: "用 (student_id, course_id) 作为主键就够了，一个学生选一门课肯定不会重复。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "单靠 student_id 不行（一名学生可选多门课），仅用 (student_id, course_id) 也不够（重修时会在不同 semester 再选同一门课）。应使用三列复合主键 (student_id, course_id, semester)，或引入独立代理主键 enrollment_id 配合唯一约束。",
  },
  "SQL02-concept-01": {
    misconceptionLabel: "填入典型误区（SELECT 没选就不能 WHERE）",
    misconceptionAnswer: "第二条会报错或者返回 100 行，因为 SELECT 里没有写 status，WHERE 应该没法按 status 过滤。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "两条查询返回的行数完全相同，都是 20 行。SELECT 只决定输出哪些列（投影），不改变过滤行数；逻辑执行顺序中 WHERE 先于 SELECT，因此即使 status 未出现在 SELECT 列表中，依然可用于 WHERE 过滤。",
  },
  "SQL02-boundary-01": {
    misconceptionLabel: "填入典型误区（忽略 AND/OR 优先级）",
    misconceptionAnswer: "不会把数学学院查出来，因为前面写了 dept = 'CS' AND，应该已经先限定在计算机学院里面了。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "会把它查出来。因为 AND 优先级高于 OR，原句等价于 (dept = 'CS' AND credits >= 3) OR (is_open = 1)。正确写法必须加括号：WHERE dept = 'CS' AND (credits >= 3 OR is_open = 1)。",
  },
  "SQL02-app-01": {
    misconceptionLabel: "填入典型误区（漏掉库存过滤）",
    misconceptionAnswer: "SELECT name FROM products WHERE category = 'peripheral' AND price <= 200; 返回无线鼠标和 USB集线器。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "SELECT name FROM products WHERE category = 'peripheral' AND stock > 0 AND price <= 200; 最终仅返回 1 行：'USB集线器'（无线鼠标 stock=0 被过滤，机械键盘 price=299 超预算）。",
  },
  "SQL02-app-02": {
    misconceptionLabel: "填入典型误区（漏括号导致 closed 被查出）",
    misconceptionAnswer: "SELECT id FROM tickets WHERE status = 'open' AND assignee = 'alice' OR priority = 'high'; 返回 101、103、104。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "SELECT id FROM tickets WHERE status = 'open' AND (assignee = 'alice' OR priority = 'high'); 必须给 OR 条件加括号，最终返回 id: 101 和 104（103 因 status='closed' 被排除）。",
  },
  "SQL03-concept-01": {
    misconceptionLabel: "填入典型误区（NULL = NULL）",
    misconceptionAnswer: "我觉得查不到是因为表里存的是空字符串，按道理数据库里 NULL = NULL 应该相等才对啊。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "NULL 表示未知值，任何值与 NULL 用 = 比较结果都是 UNKNOWN（既非 TRUE 也非 FALSE），而 WHERE 只保留 TRUE 的行，所以 email = NULL 永远返回 0 行。正确写法必须使用 WHERE email IS NULL。",
  },
  "SQL03-boundary-01": {
    misconceptionLabel: "填入典型误区（误以为 NULL != 'ENG' 为真）",
    misconceptionAnswer: "王五会出现，因为 NULL 不是 'ENG'，所以 dept != 'ENG' 应该成立。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "王五不会出现（只返回李四）。因为 NULL != 'ENG' 求值为 UNKNOWN，WHERE 仅保留 TRUE 的行；若要包含未知部门，需写成 WHERE dept != 'ENG' OR dept IS NULL。",
  },
  "SQL03-app-01": {
    misconceptionLabel: "填入典型误区（混淆 UNKNOWN OR TRUE）",
    misconceptionAnswer: "只返回 id=1 和 3，第 4 行 score 是 NULL 应该整行都被过滤掉了。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "返回 id: 1, 3, 4。第 2 行：score >= 80 为 UNKNOWN，reviewer IS NULL 为 FALSE，UNKNOWN OR FALSE = UNKNOWN 被排除；第 4 行：UNKNOWN OR TRUE = TRUE 被保留。",
  },
  "SQL03-app-02": {
    misconceptionLabel: "填入典型误区（漏写 OR status IS NULL）",
    misconceptionAnswer: "SELECT id FROM devices WHERE status != 'online'; 返回 id 1, 3, 4。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "SELECT id FROM devices WHERE status != 'online' OR status IS NULL; 若只写 status != 'online' 会漏掉状态为 NULL 的第 3 行；加上 OR status IS NULL 后返回 id: 1, 3, 4。",
  },
  "SQL05-concept-01": {
    misconceptionLabel: "填入典型误区（以为两个 COUNT 一样）",
    misconceptionAnswer: "COUNT(*) 和 COUNT(bonus) 应该都返回 4，反正表里一共就 4 行。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "COUNT(*) 返回 4，COUNT(bonus) 返回 2。COUNT(*) 统计全部满足条件的行数（包含 NULL），而 COUNT(列名) 会自动忽略该列为 NULL 的行。",
  },
  "SQL05-boundary-01": {
    misconceptionLabel: "填入典型误区（在 WHERE 里写 SUM）",
    misconceptionAnswer: "这条语句看着没问题，只是把 GROUP BY 放到 WHERE 前面应该就能运行了。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "WHERE 在 GROUP BY 之前执行，不允许使用聚合函数 SUM(amount)。应把行级条件 amount > 100 留在 WHERE，聚合过滤移到 HAVING：SELECT user_id, SUM(amount) FROM orders WHERE amount > 100 GROUP BY user_id HAVING SUM(amount) > 500;",
  },
  "SQL05-app-01": {
    misconceptionLabel: "填入典型误区（WHERE 混写 SUM）",
    misconceptionAnswer: "SELECT region, COUNT(*), SUM(amount) FROM sales WHERE status='paid' AND SUM(amount)>=300 GROUP BY region;",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "SELECT region, COUNT(*) AS cnt, SUM(amount) AS total FROM sales WHERE status = 'paid' GROUP BY region HAVING SUM(amount) >= 300; East 组 cnt=2, total=500 保留；West 组 SUM 忽略 NULL 得 100 被 HAVING 过滤，最终输出 ('East', 2, 500)。",
  },
  "SQL06-concept-01": {
    misconceptionLabel: "填入典型误区（以为 LEFT JOIN 恒等于左表行数）",
    misconceptionAnswer: "LEFT JOIN 左边 users 表只有 2 行，所以结果最多也就 2 行吧。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "INNER JOIN 返回 2 行：(1, 10) 和 (1, 11)；LEFT JOIN 返回 3 行：(1, 10), (1, 11), (2, NULL)。一对多连接会让 Alice 出现 2 行（大于左表行数），Bob 未匹配则右表补 NULL。",
  },
  "SQL06-boundary-01": {
    misconceptionLabel: "填入典型误区（以为 LEFT JOIN 会保住 Bob）",
    misconceptionAnswer: "Bob 还会出现，因为写的是 LEFT JOIN，左表所有用户都会保留。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "Bob 不会出现。LEFT JOIN 补出 (Bob, NULL) 后，WHERE o.status = 'paid' 对 NULL 求值为 UNKNOWN 将其过滤，退化成 INNER JOIN。应把右表条件放进 ON：SELECT u.id, o.id FROM users u LEFT JOIN orders o ON u.id = o.user_id AND o.status = 'paid';",
  },
  "SQL07-concept-01": {
    misconceptionLabel: "填入典型误区（以为 NOT IN 自动跳过 NULL）",
    misconceptionAnswer: "NOT IN 应该只会把子查询里的 NULL 忽略掉，其余不在黑名单里的用户照常返回吧。",
    correctLabel: "填入完整正确思路",
    correctAnswer:
      "x NOT IN (a, NULL) 等价于 x != a AND x != NULL。由于 x != NULL 为 UNKNOWN，整个 AND 表达式永不为 TRUE，WHERE 过滤掉全部行，最终返回 0 行。应改用 NOT EXISTS。",
  },
};

// 静态种子题干关键词守卫：防止 AI 动态生成路线复用相同 questionId 但换了表/场景时，误展示不匹配的静态示范胶囊
const SQL_PROMPT_KEYWORDS: Record<string, readonly string[]> = {
  "SQL01-concept-01": ["student_no", "学号", "主键"],
  "SQL01-boundary-01": ["email", "重编号", "主键"],
  "SQL01-app-01": ["member_name", "student_id"],
  "SQL01-app-02": ["semester", "course_id", "重修"],
  "SQL02-concept-01": ["status", "SELECT"],
  "SQL02-boundary-01": ["credits", "is_open", "CS"],
  "SQL02-app-01": ["peripheral", "stock", "products"],
  "SQL02-app-02": ["tickets", "assignee", "priority"],
  "SQL03-concept-01": ["email", "users"],
  "SQL03-boundary-01": ["employees", "ENG", "王五"],
  "SQL03-app-01": ["submissions", "reviewer", "score"],
  "SQL03-app-02": ["devices", "online", "offline"],
  "SQL05-concept-01": ["bonus", "COUNT"],
  "SQL05-boundary-01": ["orders", "SUM", "amount"],
  "SQL05-app-01": ["sales", "region", "East"],
  "SQL06-concept-01": ["Alice", "Bob", "LEFT JOIN"],
  "SQL06-boundary-01": ["Bob", "paid", "LEFT JOIN"],
  "SQL07-concept-01": ["NOT IN", "黑名单", "NOT EXISTS"],
};

export function getJudgeAnswerPreset(params: {
  questionId?: string;
  checkType?: CheckType;
  nodeTitle?: string;
  questionPrompt?: string;
}): JudgeAnswerPreset {
  if (params.questionId && SQL_QUESTION_PRESETS[params.questionId]) {
    const keywords = SQL_PROMPT_KEYWORDS[params.questionId];
    const prompt = params.questionPrompt?.trim();
    const promptMatches =
      !prompt ||
      !keywords ||
      keywords.some((kw) => prompt.toLowerCase().includes(kw.toLowerCase()));
    if (promptMatches) {
      return SQL_QUESTION_PRESETS[params.questionId];
    }
  }

  const title = params.nodeTitle || "当前知识点";
  const checkType = params.checkType ?? "concept";

  if (checkType === "boundary") {
    return {
      misconceptionLabel: "填入典型误区回答",
      misconceptionAnswer: `我觉得在「${title}」里这种边界情况应该不会触发异常，按常规直觉处理就行，不需要额外判断空值或并发边界。`,
      correctLabel: "填入结构化思考示例",
      correctAnswer: `针对「${title}」的边界场景：必须显式区分正常路径与空值/异常/状态变化边界，先检查前置条件与不变量是否仍成立，再给出防御性写法。`,
    };
  }

  if (checkType === "application") {
    return {
      misconceptionLabel: "填入典型误区回答",
      misconceptionAnswer: `我先按最简单的直觉写了一个版本，但没有检查「${title}」的边界条件和执行顺序，不知道为什么结果和预期不太一样。`,
      correctLabel: "填入结构化思考示例",
      correctAnswer: `结合「${title}」的实战要求，我会先把输入约束、核心执行顺序和关键边界拆开验证，再用最小代码片段验证输出是否与预期一致。`,
    };
  }

  return {
    misconceptionLabel: "填入典型误区回答",
    misconceptionAnswer: `我对「${title}」的直觉是按表面字面意思理解，觉得默认行为应该会自动帮我处理好底层差异。`,
    correctLabel: "填入结构化思考示例",
    correctAnswer: `我认为「${title}」的核心机制在于区分表层语法与底层语义/执行顺序：需要明确它的前提约束、不可变性质以及反例下为什么会失效。`,
  };
}
