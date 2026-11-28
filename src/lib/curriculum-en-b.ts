export interface NodeEn {
  title: string;
  coreObjectives: string[];
  questions: Record<string, string>;
}

export const CURRICULUM_EN_B: Record<string, NodeEn> = {
  SQL05: {
    title: "Aggregation and grouping",
    coreObjectives: [
      "Distinguish COUNT(*) (counts rows, includes NULL) from COUNT(col) (ignores NULL rows)",
      "Distinguish WHERE (filters rows before grouping) from HAVING (filters groups after grouping)",
      "Understand why non-aggregated SELECT columns must appear in GROUP BY",
    ],
    questions: {
      "SQL05-concept-01":
        "Table `students(id, class_name, bonus)` has 4 rows with `bonus` values `10, NULL, 20, NULL`. What does `SELECT COUNT(*), COUNT(bonus) FROM students;` output, and why do they differ?",
      "SQL05-boundary-01":
        "A student wants “users whose total spend exceeds 500 among orders above 100” and writes: `SELECT user_id, SUM(amount) FROM orders WHERE amount > 100 AND SUM(amount) > 500 GROUP BY user_id;`. What is wrong, why, and how should it be fixed?",
      "SQL05-app-01":
        "Table `sales(id, region, amount, status)`:\n- (1, 'East', 200, 'paid')\n- (2, 'East', 150, 'cancelled')\n- (3, 'East', 300, 'paid')\n- (4, 'West', 100, 'paid')\n- (5, 'West', NULL, 'paid')\nWrite SQL that counts only `'paid'` orders, groups by `region`, computes `COUNT(*)` and `SUM(amount)`, and keeps regions with total >= 300. Give the final output.",
      "SQL05-app-02":
        "[Variant]Table `reviews(id, product_id, rating)`:\n- (1, 'P1', 5)\n- (2, 'P1', 3)\n- (3, 'P1', NULL)\n- (4, 'P2', 4)\n- (5, 'P2', NULL)\nWrite SQL for each product's valid rating count `COUNT(rating)` and average `AVG(rating)`, keeping products with at least 2 valid ratings. Which products return, and with what values?",
    },
  },
  SQL06: {
    title: "JOINs and row counts",
    coreObjectives: [
      "Understand INNER JOIN vs LEFT JOIN set semantics and row-count changes (fewer, equal, or multiplied by one-to-many)",
      "Understand that unmatched LEFT JOIN rows are padded with NULL on the right side",
      "Distinguish conditions in ON vs WHERE (avoid accidentally degrading LEFT JOIN to INNER JOIN)",
    ],
    questions: {
      "SQL06-concept-01":
        "Table `users(id, name)` has (1, 'Alice'), (2, 'Bob'). Table `orders(id, user_id, amount)` has (10, 1, 50), (11, 1, 80), (12, 99, 30). How many rows does each query return?\n1) `SELECT u.id, o.id FROM users u INNER JOIN orders o ON u.id = o.user_id;`\n2) `SELECT u.id, o.id FROM users u LEFT JOIN orders o ON u.id = o.user_id;`",
      "SQL06-boundary-01":
        "With the same tables, a new requirement is “all users and their **paid** orders (`o.status = 'paid'`), keeping users without paid orders as a row”. A student writes:\n`SELECT u.id, o.id FROM users u LEFT JOIN orders o ON u.id = o.user_id WHERE o.status = 'paid';`\nIf Bob has no orders at all, does Bob still appear? Why? Write the correct SQL.",
      "SQL06-app-01":
        "Table `students(id, name)`: (1, 'A'), (2, 'B'), (3, 'C'). Table `enrollments(student_id, course, term)`: (1, 'DB', '2026F'), (1, 'OS', '2026S'), (2, 'DB', '2026F'). Write SQL that keeps all students and joins only `'2026F'` enrollments, and derive every returned row as `(student_id, name, course)`.",
      "SQL06-app-02":
        "[Variant]Anti-join: table `projects(id, title)` is (1, 'P1'), (2, 'P2'), (3, 'P3'); table `tasks(id, project_id, done)` is (10, 1, 1), (11, 1, 0), (12, 2, 1). Using `LEFT JOIN`, write a query for projects with **no tasks**, state whether the filter belongs in WHERE or ON, and give the result.",
    },
  },
  SQL07: {
    title: "Subqueries and existence",
    coreObjectives: [
      "Master the semantics of IN / EXISTS for membership and existence",
      "Understand the classic NOT IN trap when a subquery returns NULL",
      "Use NOT EXISTS to express “does not exist” safely",
    ],
    questions: {
      "SQL07-concept-01":
        "A student wants users not on a blacklist: `SELECT id FROM users WHERE id NOT IN (SELECT user_id FROM blacklist);`. If `blacklist` contains a single `NULL` user_id, the query returns 0 rows. Expand the logic and explain why.",
      "SQL07-boundary-01":
        "If the subquery is `WHERE EXISTS (SELECT NULL FROM orders o WHERE o.user_id = u.id)`, will the outer query treat it as FALSE because the subquery selects `NULL`? Why?",
      "SQL07-app-01":
        "Table `students(id, name)`: (1, 'A'), (2, 'B'), (3, 'C'). Table `exemptions(student_id)` (may contain dirty NULLs): (2), (NULL). We need students **not exempt** (should return 1 and 3). Which option should you choose, and what does the other return?\nA) `SELECT id, name FROM students WHERE id NOT IN (SELECT student_id FROM exemptions);`\nB) `SELECT s.id, s.name FROM students s WHERE NOT EXISTS (SELECT 1 FROM exemptions e WHERE e.student_id = s.id);`",
      "SQL07-app-02":
        "[Variant]Table `departments(id, name)`: (10, 'Engineering'), (20, 'Marketing'), (30, 'Logistics'). Table `budgets(dept_id, year, amount)`: (10, 2026, 50000), (NULL, 2026, 10000). Use a safe form to query departments with **no 2026 budget**, and derive the result.",
    },
  },
  SQL08: {
    title: "Transactions and atomicity",
    coreObjectives: [
      "Understand the risk of multiple statements succeeding/failing independently in autocommit mode",
      "Master BEGIN / COMMIT / ROLLBACK for atomic multi-step changes (all or nothing)",
      "Recognize the limit: a database transaction cannot undo an external HTTP request already sent",
    ],
    questions: {
      "SQL08-concept-01":
        "For a bank transfer, a program sends two independent statements:\n1) `UPDATE accounts SET balance = balance - 100 WHERE id = 'A';`\n2) `UPDATE accounts SET balance = balance + 100 WHERE id = 'B';`\nWithout an explicit transaction (default autocommit), what happens if statement 2 fails or the server crashes after statement 1? Why do you need BEGIN / COMMIT / ROLLBACK?",
      "SQL08-boundary-01":
        "A student designs “redeem a compute pack”: `BEGIN;` → change order status → increase user quota → **call a third-party SMS API before COMMIT** → hit a concurrency conflict and `ROLLBACK;`. Can ROLLBACK undo the SMS the user received? How should external calls be arranged?",
      "SQL08-app-01":
        "[Independent check]An e-commerce order needs two steps: 1) decrement `products.stock` by 1 (table has `CHECK (stock >= 0)`); 2) insert a row into `orders`. Product P1 currently has `stock = 0`. Write the SQL flow including transaction boundaries, and state what to run if step 1 or step 2 fails and what the final database state is.",
      "SQL08-app-02":
        "[Variant]For “redeem a code”: `redeem_codes(code, status)` starts as `('MATU-123', 'unused')`, and `entitlement_grants(user_id, available)` starts as `('u1', 50)`. Using `BEGIN / COMMIT / ROLLBACK`, write the transaction approach that prevents concurrent double redemption (hint: update with `WHERE code = 'MATU-123' AND status = 'unused'` and check the affected row count), and explain what to do if the quota update fails midway.",
    },
  },
};
