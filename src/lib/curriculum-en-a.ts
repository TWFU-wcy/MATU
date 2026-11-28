export interface NodeEn {
  title: string;
  coreObjectives: string[];
  questions: Record<string, string>;
}

export const CURRICULUM_EN_A: Record<string, NodeEn> = {
  SQL01: {
    title: "Tables, rows and primary keys",
    coreObjectives: [
      "Distinguish the roles of tables (relations), rows (records/tuples) and columns (attributes)",
      "Understand that a primary key must be unique and NOT NULL",
      "Break the misconception that physical or insertion order is a primary key or stable identity",
    ],
    questions: {
      "SQL01-concept-01":
        "A university registrar needs a `students` table with columns: `name`, `major`, `enroll_year`, `student_no`. Which column would you choose as the PRIMARY KEY? Why can neither `name` nor “the row number in the sheet” uniquely identify a student?",
      "SQL01-boundary-01":
        "When designing a `users` table, one classmate suggests using `email` as the primary key (some users sign up with a phone number only, so `email` may be `NULL`); another suggests `row_index` (numbered 1, 2, 3 by hand, then renumbering row 3 back to 2 after deleting row 2). Which primary-key boundary rule does each proposal violate?",
      "SQL01-app-01":
        "[Independent check]Create a `club_members` table with candidate fields: `member_name`, `student_id` (non-null and unique on campus), `department`, `joined_at`. Write the primary key you would choose, and explain what happens when you add a second student with the same name if `member_name` were forced to be the primary key.",
      "SQL01-app-02":
        "[Variant]An `enrollments` table records which student took which course in which semester: `student_id`, `course_id`, `semester`, `score`. A student may take many courses, a course has many students, and a retake selects the same course again in a different semester. Can `student_id` alone or `(student_id, course_id)` alone be the primary key? How would you define it?",
    },
  },
  SQL02: {
    title: "SELECT and WHERE",
    coreObjectives: [
      "Distinguish projection (SELECT chooses columns) from filtering (WHERE keeps rows)",
      "Combine AND, OR and parentheses with the correct precedence",
      "Break the misconceptions that “a column not selected cannot be used in WHERE” or “selecting columns changes the row count”",
    ],
    questions: {
      "SQL02-concept-01":
        "If `orders` has 100 rows and 20 of them have `status = 'paid'`, how many rows does each query return? In the second query `status` is not in the SELECT list — can it still filter correctly in WHERE?\n1) `SELECT id, status, amount FROM orders WHERE status = 'paid';`\n2) `SELECT id FROM orders WHERE status = 'paid';`",
      "SQL02-boundary-01":
        "Table `courses(id, dept, credits, is_open)`. A student wants “CS courses (dept='CS') with credits >= 3, or courses that are open (is_open=1)” and writes: `SELECT id FROM courses WHERE dept = 'CS' AND credits >= 3 OR is_open = 1;`. Suppose a MATH course has 1 credit but `is_open = 1`. Will this query return it? Why?",
      "SQL02-app-01":
        "Given `products(id, name, category, price, stock)`:\n- (1, 'mechanical keyboard', 'peripheral', 299, 10)\n- (2, 'wireless mouse', 'peripheral', 99, 0)\n- (3, 'USB hub', 'peripheral', 129, 5)\n- (4, 'monitor', 'monitor', 1299, 3)\nWrite one SQL statement that returns only the `name` of **peripheral items with stock > 0 and price <= 200**, and derive which rows are returned.",
      "SQL02-app-02":
        "[Variant]Given `tickets(id, priority, status, assignee)`:\n- (101, 'high', 'open', 'alice')\n- (102, 'low', 'open', 'bob')\n- (103, 'high', 'closed', 'bob')\n- (104, 'medium', 'open', 'alice')\nWrite SQL that returns ticket `id`s where status is `'open'` AND (assignee is `'alice'` OR priority is `'high'`), and state which ids come back.",
    },
  },
  SQL03: {
    title: "NULL and three-valued logic",
    coreObjectives: [
      "Understand NULL as “unknown/missing”, not an empty string '' or the number 0",
      "Master SQL three-valued logic (TRUE / FALSE / UNKNOWN) and that WHERE keeps only TRUE",
      "Use IS NULL / IS NOT NULL correctly and never = NULL or != NULL",
    ],
    questions: {
      "SQL03-concept-01":
        "A student wants all users with no email (`email` is `NULL`) and writes `SELECT id FROM users WHERE email = NULL;`. It returns 0 rows even though such users exist. Explain why and give the correct statement.",
      "SQL03-boundary-01":
        "Table `employees(id, name, dept)` has:\n- (1, 'Zhang', 'ENG')\n- (2, 'Li', 'HR')\n- (3, 'Wang', NULL)\nExecuting `SELECT name FROM employees WHERE dept != 'ENG';` — does 'Wang' appear in the result? Why?",
      "SQL03-app-01":
        "Table `submissions(id, score, reviewer)`:\n- (1, 90, 'T1')\n- (2, NULL, 'T1')\n- (3, 75, NULL)\n- (4, NULL, NULL)\nDerive which `id`s `SELECT id FROM submissions WHERE score >= 80 OR reviewer IS NULL;` returns, and explain why rows 2 and 4 are kept or excluded.",
      "SQL03-app-02":
        "[Variant]Table `devices(id, owner, status)`:\n- (1, 'u1', 'offline')\n- (2, 'u2', 'online')\n- (3, 'u3', NULL)\n- (4, NULL, 'offline')\nWrite SQL for “devices whose status is definitely not `'online'` (including devices that have not reported, i.e. status `NULL`)”, and derive the returned device `id`s.",
    },
  },
  SQL04: {
    title: "Sorting and pagination",
    coreObjectives: [
      "Understand that result order is not guaranteed without ORDER BY",
      "Master multi-column sorting, LIMIT/OFFSET pagination and drift caused by ties",
      "Append a unique tiebreaker (such as primary key id) for deterministic pagination",
    ],
    questions: {
      "SQL04-concept-01":
        "While building a leaderboard endpoint, a student writes `SELECT id, name, score FROM players LIMIT 10;` (no `ORDER BY`) and argues that “rows were inserted in order anyway”. What are the risks?",
      "SQL04-boundary-01":
        "Table `exam_scores(id, score)` contains (1, 90), (2, NULL), (3, 80). If you only write `SELECT id, score FROM exam_scores ORDER BY score ASC LIMIT 2;`, how may SQLite and PostgreSQL differ? How can you remove the dialect difference?",
      "SQL04-app-01":
        "Table `scores(student_id, name, score)`:\n- (101, 'A', 95)\n- (102, 'B', 90)\n- (103, 'C', 90)\n- (104, 'D', 90)\n- (105, 'E', 85)\nFor “sort by score descending, 2 per page, ties by student_id ascending”, write the SQL for **page 2** and list which two students it returns.",
      "SQL04-app-02":
        "[Variant]Table `posts(id, published_at, views)`. Page 1 returns the 3 newest posts. If several posts share the same `published_at` second, what can go wrong on page 2 with only `ORDER BY published_at DESC LIMIT 3 OFFSET 3`? Write an improved page-2 query.",
    },
  },
};
