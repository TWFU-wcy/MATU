export interface ReviewSampleAnswerResult {
  text: string;
  isExactMatch: boolean;
}

const DEMO_SQL03_SUMMARY = {
  zh: "曾误以为 NULL = NULL 结果为 TRUE，导致 WHERE status <> 'online' 漏掉 status 为 NULL 的记录",
  en: "I once treated NULL = NULL as TRUE, so WHERE status <> 'online' silently dropped rows whose status was NULL",
};

const DEMO_SQL03_PROMPT = {
  zh: "【变式应用】表 `devices(id, owner, status)` 数据如下：\n- (1, 'u1', 'offline')\n- (2, 'u2', 'online')\n- (3, 'u3', NULL)\n- (4, NULL, 'offline')\n请写出查询“状态明确不是 `'online'`（含状态尚未上报即 `NULL` 的设备）”的 SQL，并推导出返回哪些设备 `id`。",
  en: "[Variant]Table `devices(id, owner, status)`:\n- (1, 'u1', 'offline')\n- (2, 'u2', 'online')\n- (3, 'u3', NULL)\n- (4, NULL, 'offline')\nWrite SQL for “devices whose status is definitely not `'online'` (including devices that have not reported, i.e. status `NULL`)”, and derive the returned device `id`s.",
};

/**
 * 内置「NULL = NULL」演示盲区的文案由前端内置，可在切换语言时即时切换；
 * 真实 AI 记录的盲区摘要仍保留生成时语言。
 */
export function localizeDemoMisconception<
  T extends { nodeCode: string; mistakeKey: string; summary: string; questionPrompt?: string },
>(item: T, en: boolean): T {
  if (item.nodeCode !== "SQL03" || item.mistakeKey !== "null_equals_null") return item;
  const isDemo =
    (item.summary === DEMO_SQL03_SUMMARY.zh || item.summary === DEMO_SQL03_SUMMARY.en) &&
    /devices/i.test(item.questionPrompt ?? "");
  if (!isDemo) return item;
  return {
    ...item,
    summary: en ? DEMO_SQL03_SUMMARY.en : DEMO_SQL03_SUMMARY.zh,
    questionPrompt: en ? DEMO_SQL03_PROMPT.en : DEMO_SQL03_PROMPT.zh,
  };
}

/**
 * 按盲区复查题干精确生成完整正确的示例回答；
 * 仅在题干完全命中已知场景且覆盖全部条件时返回 isExactMatch = true，
 * 避免对未知动态变式题硬塞漏条件的回答导致 AI 复查判 FAIL。
 */
export function buildReviewSampleAnswer(
  item: {
    mistakeKey: string;
    summary: string;
    questionPrompt?: string;
  },
  en = false
): ReviewSampleAnswerResult {
  const prompt = item.questionPrompt ?? "";
  const isNullTopic = /null/i.test(item.mistakeKey) || /\bNULL\b/i.test(prompt);
  const misconceptionFix = en
    ? item.summary
      ? `Correcting the earlier misconception (${item.summary}): in SQL, NULL means “unknown”, not 0 and not an empty string ''. Any ordinary comparison (=, !=, <>) with NULL evaluates to UNKNOWN, and WHERE keeps only rows that evaluate to TRUE.`
      : "Correcting the earlier misconception: in SQL, NULL means “unknown”, not 0 and not an empty string ''. Any ordinary comparison with NULL evaluates to UNKNOWN, and WHERE keeps only rows that evaluate to TRUE."
    : item.summary
      ? `纠正历史误区（${item.summary}）：SQL 中 NULL 表示“未知值”，不是 0 也不是空字符串 ''；任何普通比较符（=、!=、<>）遇到 NULL 都会求值为 UNKNOWN，而 WHERE 只保留结果为 TRUE 的行。`
      : "纠正历史误区：SQL 中 NULL 表示“未知值”，不是 0 也不是空字符串 ''；任何普通比较符遇到 NULL 都求值为 UNKNOWN，而 WHERE 只保留 TRUE 的行。";

  // 1. email 带指定值过滤（如「email 不是 'a@x.com' 且 email 不为空」或「含空值」）— 必须优先于纯 email 非空/空值匹配，防止漏掉不等条件
  if (/email/i.test(prompt)) {
    const quotedVal = prompt.match(/['"]([^'"]+)['"]/)?.[1];
    if (quotedVal && /不是|不等于|!=|<>|排除|is not|not equal|excluding/i.test(prompt)) {
      const wantsIncludeNull =
        /含空|包含\s*NULL|包括\s*NULL|含\s*NULL|或.*空|include\s+NULL|including\s+NULL|or\s+NULL/i.test(prompt);
      if (wantsIncludeNull) {
        return {
          isExactMatch: true,
          text: [
            misconceptionFix,
            en
              ? `Correct form: SELECT id, email FROM users WHERE email <> '${quotedVal}' OR email IS NULL;`
              : `正确写法：SELECT id, email FROM users WHERE email <> '${quotedVal}' OR email IS NULL;`,
            en
              ? `Why: email <> '${quotedVal}' alone evaluates to UNKNOWN when email is NULL, so those rows are dropped. Add OR email IS NULL explicitly to keep users with a NULL email.`
              : `要点说明：单独写 email <> '${quotedVal}' 时，NULL <> '${quotedVal}' 求值为 UNKNOWN 会漏掉空邮箱行；显式补上 OR email IS NULL 才能同时保留邮箱为 NULL 的用户。`,
          ].join("\n"),
        };
      }
      return {
        isExactMatch: true,
        text: [
          misconceptionFix,
          en
            ? `Correct form: SELECT id, email FROM users WHERE email IS NOT NULL AND email <> '${quotedVal}';`
            : `正确写法：SELECT id, email FROM users WHERE email IS NOT NULL AND email <> '${quotedVal}';`,
          en
            ? `Why: both conditions are required — email IS NOT NULL excludes NULLs (email != NULL is always UNKNOWN), and email <> '${quotedVal}' excludes '${quotedVal}'.`
            : `要点说明：必须同时满足两个条件——用 email IS NOT NULL 显式排除空值（不能写 email != NULL，因为其结果恒为 UNKNOWN），并用 email <> '${quotedVal}' 排除 '${quotedVal}'。`,
        ].join("\n"),
      };
    }

    if (/非空|不为空|!=\s*NULL|<>\s*NULL|IS NOT NULL|not\s+NULL|non-?null|filled\s+in/i.test(prompt)) {
      return {
        isExactMatch: true,
        text: [
          misconceptionFix,
          en
            ? "Correct form: SELECT id, email FROM users WHERE email IS NOT NULL;"
            : "正确写法：SELECT id, email FROM users WHERE email IS NOT NULL;",
          en
            ? "Verification: email != NULL evaluates to UNKNOWN for every row, so WHERE always returns 0 rows. IS NOT NULL correctly keeps users who filled in an email and drops NULL rows."
            : "验证结论：email != NULL 对所有行求值均为 UNKNOWN，WHERE 过滤后永远返回 0 行；使用 IS NOT NULL 才能准确筛出所有已填写邮箱的用户并排除 NULL 行。",
        ].join("\n"),
      };
    }

    if (
      /为空|没有填写|未填写|未知|email\s*=\s*NULL|IS NULL|no\s+email|empty|missing|blank/i.test(
        prompt
      )
    ) {
      return {
        isExactMatch: true,
        text: [
          misconceptionFix,
          en
            ? "Correct form: SELECT id FROM users WHERE email IS NULL;"
            : "正确写法：SELECT id FROM users WHERE email IS NULL;",
          en
            ? "Verification: email = NULL evaluates to UNKNOWN rather than TRUE, and WHERE keeps only TRUE rows, so it returns 0 rows. Use the dedicated IS NULL predicate to find NULLs."
            : "验证结论：email = NULL 求值为 UNKNOWN 而非 TRUE，WHERE 只保留 TRUE 行因此返回 0 行；查询空值必须使用专用谓词 IS NULL。",
        ].join("\n"),
      };
    }
  }

  // 2. 其他已知 SQL03 / NULL 场景
  if (isNullTopic) {
    if (/占比|比例|分子|分母|缺失.*订单|amount/i.test(prompt)) {
      return {
        isExactMatch: true,
        text: [
          misconceptionFix,
          en ? "Aggregate query approach (numerator / denominator):" : "聚合查询思路（分子 / 分母）：",
          en
            ? "1. Denominator (total orders): COUNT(*) counts every order row (including rows where amount is NULL). COUNT(amount) is wrong here."
            : "1. 分母（总订单数）：用 COUNT(*) 统计全部订单行（含 amount 为 NULL 的行），不能用 COUNT(amount)。",
          en
            ? "2. Numerator (orders missing an amount): SUM(CASE WHEN amount IS NULL THEN 1 ELSE 0 END) or COUNT(*) - COUNT(amount) (test for NULL with IS NULL)."
            : "2. 分子（金额缺失订单数）：用 SUM(CASE WHEN amount IS NULL THEN 1 ELSE 0 END) 或 COUNT(*) - COUNT(amount)（判空必须用 IS NULL）。",
          en
            ? "3. Full query: SELECT 1.0 * SUM(CASE WHEN amount IS NULL THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0) AS missing_ratio FROM orders;"
            : "3. 完整写法：SELECT 1.0 * SUM(CASE WHEN amount IS NULL THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0) AS missing_ratio FROM orders;",
        ].join("\n"),
      };
    }
    if (/devices/i.test(prompt) && /status/i.test(prompt)) {
      return {
        isExactMatch: true,
        text: [
          misconceptionFix,
          en
            ? "Correct form: SELECT id FROM devices WHERE status <> 'online' OR status IS NULL;"
            : "正确写法：SELECT id FROM devices WHERE status <> 'online' OR status IS NULL;",
          en
            ? "Row by row: id=1 (offline) is kept; id=2 (online) is excluded; id=3 (NULL) is kept by IS NULL; id=4 (offline) is kept. The result is 1, 3, 4."
            : "逐行推导：id=1(offline) 保留；id=2(online) 排除；id=3(NULL) 由 IS NULL 命中保留；id=4(offline) 保留。最终返回 1、3、4。",
        ].join("\n"),
      };
    }
    if (/employees/i.test(prompt) && /dept/i.test(prompt) && /ENG/i.test(prompt)) {
      return {
        isExactMatch: true,
        text: [
          misconceptionFix,
          en
            ? "Conclusion: Wang does not appear (only Li is returned), because NULL != 'ENG' evaluates to UNKNOWN and WHERE keeps only TRUE rows."
            : "结论：王五不会出现在结果里（仅返回李四）。因为 NULL != 'ENG' 求值为 UNKNOWN，WHERE 仅保留 TRUE 行。",
          en
            ? "Correct form: to include employees with an unknown department, write SELECT name FROM employees WHERE dept != 'ENG' OR dept IS NULL;"
            : "正确写法：若要包含未知部门员工，需显式写 SELECT name FROM employees WHERE dept != 'ENG' OR dept IS NULL;",
        ].join("\n"),
      };
    }
    if (/submissions/i.test(prompt) && /reviewer/i.test(prompt)) {
      return {
        isExactMatch: true,
        text: [
          misconceptionFix,
          en
            ? "Returns ids 1, 3, 4. Row 2: score >= 80 is UNKNOWN and reviewer IS NULL is FALSE, so UNKNOWN OR FALSE = UNKNOWN and the row is excluded. Row 4: UNKNOWN OR TRUE = TRUE, so it is kept."
            : "返回 id: 1, 3, 4。第 2 行：score >= 80 为 UNKNOWN、reviewer IS NULL 为 FALSE，UNKNOWN OR FALSE = UNKNOWN 被排除；第 4 行：UNKNOWN OR TRUE = TRUE 被保留。",
        ].join("\n"),
      };
    }
    if (/NOT\s+IN/i.test(prompt) && /exemptions|orders/i.test(prompt)) {
      const subTable = /exemptions/i.test(prompt) ? "exemptions" : "orders";
      const subCol = /exemptions/i.test(prompt) ? "student_id" : "user_id";
      const mainTable = /exemptions/i.test(prompt) ? "students" : "users";
      return {
        isExactMatch: true,
        text: [
          misconceptionFix,
          en
            ? "Cause: when the subquery returns NULL, x NOT IN (a, NULL) is equivalent to x != a AND x != NULL; the NULL comparison is UNKNOWN, so the condition is never TRUE and 0 rows come back."
            : "原因：当子查询结果包含 NULL 时，x NOT IN (a, NULL) 等价于 x != a AND x != NULL，后者为 UNKNOWN 导致整个条件永不为 TRUE，返回 0 行。",
          en
            ? `Correct form: use NOT EXISTS (SELECT m.id FROM ${mainTable} m WHERE NOT EXISTS (SELECT 1 FROM ${subTable} s WHERE s.${subCol} = m.id);) or add WHERE ${subCol} IS NOT NULL inside the subquery.`
            : `正确写法：改用 NOT EXISTS（SELECT m.id FROM ${mainTable} m WHERE NOT EXISTS (SELECT 1 FROM ${subTable} s WHERE s.${subCol} = m.id);）或在子查询中显式加 WHERE ${subCol} IS NOT NULL。`,
        ].join("\n"),
      };
    }
  }

  // 3. 其他 SQL 种子题库常见场景（SQL01 / SQL02 / SQL04 / SQL05 / SQL06 / SQL07）
  if (/student_no/i.test(prompt) && /students/i.test(prompt)) {
    return {
      isExactMatch: true,
      text: en
        ? "Choose student_no as the primary key. A primary key must be unique (no duplicates) and NOT NULL; name can repeat, a relational table is an unordered set, and row numbers can change with inserts/deletes or execution plans, so they cannot identify a row."
        : "选 student_no（学号）作主键。主键必须同时满足唯一性（不可重复）与非空性（NOT NULL）；name 可能重名，关系表是无序集合，行号会随增删和执行计划变动，不能作稳定标识。",
    };
  }
  if (/enrollments/i.test(prompt) && /semester/i.test(prompt)) {
    return {
      isExactMatch: true,
      text: en
        ? "Neither student_id alone nor (student_id, course_id) is enough (a retake enrolls the same student in the same course in another semester). Use the composite primary key (student_id, course_id, semester), or a surrogate key plus a three-column unique constraint."
        : "单靠 student_id 或 (student_id, course_id) 均不够（同一学生重修会在不同 semester 再选同一门课）。应使用复合主键 (student_id, course_id, semester)，或引入独立代理主键配合三列唯一约束。",
    };
  }
  if (/courses/i.test(prompt) && /credits/i.test(prompt) && /is_open/i.test(prompt)) {
    return {
      isExactMatch: true,
      text: en
        ? "It would return MATH courses too. AND binds tighter than OR, so the original is (dept = 'CS' AND credits >= 3) OR is_open = 1. Parenthesize: SELECT id FROM courses WHERE dept = 'CS' AND (credits >= 3 OR is_open = 1);"
        : "会把 MATH 课程查出来。因为 AND 优先级高于 OR，原句等价于 (dept = 'CS' AND credits >= 3) OR is_open = 1。正确写法必须加括号：SELECT id FROM courses WHERE dept = 'CS' AND (credits >= 3 OR is_open = 1);",
    };
  }
  if (/tickets/i.test(prompt) && /assignee/i.test(prompt) && /priority/i.test(prompt)) {
    return {
      isExactMatch: true,
      text: en
        ? "SELECT id FROM tickets WHERE status = 'open' AND (assignee = 'alice' OR priority = 'high'); Parenthesize the OR so records with status='closed' are not returned; the result is ids 101, 104."
        : "SELECT id FROM tickets WHERE status = 'open' AND (assignee = 'alice' OR priority = 'high'); 必须给 OR 条件加括号以防止 status='closed' 的记录被查出，最终返回 id: 101, 104。",
    };
  }
  if (/products/i.test(prompt) && /peripheral/i.test(prompt) && /stock/i.test(prompt)) {
    return {
      isExactMatch: true,
      text: en
        ? "SELECT name FROM products WHERE category = 'peripheral' AND stock > 0 AND price <= 200; This drops the out-of-stock wireless mouse and the over-budget mechanical keyboard, returning only the USB hub."
        : "SELECT name FROM products WHERE category = 'peripheral' AND stock > 0 AND price <= 200; 过滤掉缺货的无线鼠标与超预算的机械键盘，仅返回 'USB集线器'。",
    };
  }
  if (/COUNT\(\*\)/i.test(prompt) && /COUNT\(bonus\)/i.test(prompt)) {
    return {
      isExactMatch: true,
      text: en
        ? "COUNT(*) returns 4 and COUNT(bonus) returns 2. COUNT(*) counts every matching row (including NULLs), while COUNT(column) skips rows where that column is NULL."
        : "COUNT(*) 返回 4，COUNT(bonus) 返回 2。COUNT(*) 统计所有满足条件的行（包含 NULL），而 COUNT(列名) 自动忽略该列为 NULL 的行。",
    };
  }
  if (/SUM\(amount\)/i.test(prompt) && /HAVING|GROUP BY/i.test(prompt) && /orders/i.test(prompt)) {
    return {
      isExactMatch: true,
      text: en
        ? "WHERE runs before GROUP BY and cannot contain an aggregate like SUM(amount). Filter rows in WHERE and aggregates in HAVING: SELECT user_id, SUM(amount) FROM orders WHERE amount > 100 GROUP BY user_id HAVING SUM(amount) > 500;"
        : "WHERE 在 GROUP BY 之前执行，不能包含聚合函数 SUM(amount)。行级过滤放 WHERE，聚合过滤移至 HAVING：SELECT user_id, SUM(amount) FROM orders WHERE amount > 100 GROUP BY user_id HAVING SUM(amount) > 500;",
    };
  }
  if (/sales/i.test(prompt) && /region/i.test(prompt) && /East/i.test(prompt)) {
    return {
      isExactMatch: true,
      text: en
        ? "SELECT region, COUNT(*) AS cnt, SUM(amount) AS total FROM sales WHERE status = 'paid' GROUP BY region HAVING SUM(amount) >= 300; East is kept with cnt=2 and total=500, West is filtered by HAVING with total=100, returning ('East', 2, 500)."
        : "SELECT region, COUNT(*) AS cnt, SUM(amount) AS total FROM sales WHERE status = 'paid' GROUP BY region HAVING SUM(amount) >= 300; East 组 cnt=2、total=500 保留，West 组 total=100 被 HAVING 过滤，返回 ('East', 2, 500)。",
    };
  }
  if (/reviews/i.test(prompt) && /rating/i.test(prompt) && /P1/i.test(prompt)) {
    return {
      isExactMatch: true,
      text: en
        ? "SELECT product_id, COUNT(rating) AS valid_cnt, AVG(rating) AS avg_rating FROM reviews GROUP BY product_id HAVING COUNT(rating) >= 2; P1 has two valid ratings (5, 3) with average 4.0 and is kept, P2 has only one valid rating and is filtered, returning ('P1', 2, 4.0)."
        : "SELECT product_id, COUNT(rating) AS valid_cnt, AVG(rating) AS avg_rating FROM reviews GROUP BY product_id HAVING COUNT(rating) >= 2; P1 有 2 条有效评分 (5,3) 均值 4.0 保留，P2 仅 1 条有效评分被过滤，返回 ('P1', 2, 4.0)。",
    };
  }
  if (/LEFT JOIN/i.test(prompt) && /Bob/i.test(prompt) && /paid/i.test(prompt)) {
    return {
      isExactMatch: true,
      text: en
        ? "Bob does not appear. LEFT JOIN produces (Bob, NULL), then WHERE o.status = 'paid' evaluates to UNKNOWN for NULL and filters it out, degrading to an INNER JOIN. Move the right-table condition into ON: SELECT u.id, o.id FROM users u LEFT JOIN orders o ON u.id = o.user_id AND o.status = 'paid';"
        : "Bob 不会出现。LEFT JOIN 补出 (Bob, NULL) 后，WHERE o.status = 'paid' 对 NULL 求值为 UNKNOWN 将其过滤，退化为 INNER JOIN。应把右表条件移入 ON：SELECT u.id, o.id FROM users u LEFT JOIN orders o ON u.id = o.user_id AND o.status = 'paid';",
    };
  }

  return {
    isExactMatch: false,
    text: en
      ? [
          `1. Correct the earlier misconception: ${item.summary}.`,
          "2. Full form / key conditions for this question: [fill in the SQL or code strictly against the table names, columns and every constraint in the prompt above]",
          "3. Boundary check: go row by row to confirm NULLs, inequality conditions and execution order are all covered.",
        ].join("\n")
      : [
          `1. 纠正此前误区：${item.summary}。`,
          "2. 本题完整写法 / 核心条件：【请严格对照上方题干中的表名、字段与全部限定条件补全 SQL 或代码】",
          "3. 边界验证：逐行核对空值（NULL）、不等条件或执行顺序是否全部覆盖。",
        ].join("\n"),
  };
}

const MISTAKE_LABEL_MAP: Record<string, string> = {
  null_equals_null: "NULL 等值比较误区",
  null_not_in_trap: "NOT IN 空值陷阱",
  pk_not_unique: "主键唯一性误区",
  pk_nullable: "主键非空约束误区",
  and_or_precedence: "AND / OR 优先级混淆",
  left_join_where_filter: "LEFT JOIN 过滤时机误区",
  where_with_aggregate: "WHERE 与聚合函数混用",
  count_star_vs_col: "COUNT(*) 与 COUNT(列) 混淆",
  having_vs_where: "HAVING 与 WHERE 混淆",
};

const MISTAKE_LABEL_MAP_EN: Record<string, string> = {
  null_equals_null: "NULL equality misconception",
  null_not_in_trap: "NOT IN NULL trap",
  pk_not_unique: "Primary key uniqueness",
  pk_nullable: "Primary key NOT NULL constraint",
  and_or_precedence: "AND / OR precedence",
  left_join_where_filter: "LEFT JOIN filter placement",
  where_with_aggregate: "WHERE with aggregates",
  count_star_vs_col: "COUNT(*) vs COUNT(column)",
  having_vs_where: "HAVING vs WHERE",
};

/**
 * 将内部 mistakeKey 映射为面向学生的短标签，避免暴露下划线英文标识符。
 */
export function getMistakeLabel(mistakeKey: string, en = false): string {
  const normalized = mistakeKey.trim().toLowerCase();
  const map = en ? MISTAKE_LABEL_MAP_EN : MISTAKE_LABEL_MAP;
  if (map[normalized]) return map[normalized];
  if (en) {
    if (/null/i.test(normalized)) return "NULL boundary misconception";
    if (/join/i.test(normalized)) return "Join condition / filter misconception";
    if (/pk|primary/i.test(normalized)) return "Primary key misconception";
    if (/group|having|agg|count/i.test(normalized)) return "Grouping & aggregate misconception";
    return "Blind spot to review";
  }
  if (/null/i.test(normalized)) return "空值（NULL）边界误区";
  if (/join/i.test(normalized)) return "连接条件与过滤误区";
  if (/pk|primary/i.test(normalized)) return "主键约束误区";
  if (/group|having|agg|count/i.test(normalized)) return "分组与聚合误区";
  return "待巩固盲区";
}

/**
 * 生成不剧透完整答案的思路骨架，帮助学习者按步骤组织回答。
 */
export function buildReviewHintScaffold(
  item: {
    mistakeKey: string;
    summary: string;
    questionPrompt?: string;
  },
  en = false
): string {
  const isNull = /null/i.test(item.mistakeKey) || /\bNULL\b/i.test(item.questionPrompt ?? "");
  if (en) {
    return [
      `[Step 1 · Unpack the misconception] In one sentence, say why the earlier approach fails (${item.summary}).`,
      isNull
        ? "[Step 2 · Boundary evaluation] Using three-valued logic (TRUE / FALSE / UNKNOWN), explain why conditions involving NULL become UNKNOWN and are filtered out or kept."
        : "[Step 2 · Key boundary] List the boundary inputs, execution order or constraints this question involves.",
      "[Step 3 · Give the fix] Write the corrected key code or expression, then check the required result item by item.",
    ].join("\n");
  }
  return [
    `【思路步骤 1 · 拆解误区】用一句话点明为什么不能沿用此前思路（${item.summary}）。`,
    isNull
      ? "【思路步骤 2 · 边界求值】结合三值逻辑（TRUE / FALSE / UNKNOWN），说明涉及空值的条件为什么会得到 UNKNOWN 并被过滤或保留。"
      : "【思路步骤 2 · 关键边界】逐一列出本题涉及的边界输入、执行顺序或约束条件。",
    "【思路步骤 3 · 给出修正方案】写出修正后的关键代码或表达式，并逐条核对题目要求的结果。",
  ].join("\n");
}
