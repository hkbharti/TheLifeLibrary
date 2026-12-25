-- =========================================================================
-- REORGANIZE 'SQL & Databases' STUDY HUB INTO A CLEAN, SEQUENTIAL STUDENT FLOW
-- Combines:
--   1. Core DBMS Interview Fundamentals (Keys, ER, Normalization, ACID/MVCC)
--   2. Data with Baraa — SQL Ultimate Course (chapter-free topic headings)
--   3. LeetCode Advanced SQL 50 Playlist Patterns (Gaps & Islands, Streaks,
--      Regex, Pivoting, Tree/Graph Queries, As-Of Lookups, Median)
-- Preserves any custom owner-created notes outside the known seeded titles.
-- =========================================================================

-- 1. Remove old chapter-prefixed / overlapping seeded titles so there are zero duplicates
DELETE FROM study_note
WHERE topic = 'SQL & Databases'
  AND title IN (
      'Indexing Internals: B-Tree, Composite Leftmost Prefix & Covering Indexes',
      'ACID, Isolation Levels, MVCC & Read Anomalies',
      'Essential SQL Patterns: Window Functions, CTEs & EXPLAIN ANALYZE',
      'Ch 1–4: SQL Foundations — Execution Order, DDL, DML & Filtering',
      'Ch 5–6: SQL Joins & Set Operators (Inner, Outer, Anti Joins & UNION)',
      'Ch 7–10: String, Numeric & Date/Time Functions + Formatting',
      'Ch 11–13: NULL Handling, CASE Statements & Aggregate Functions',
      'Ch 14–15: Window Functions Part 1 — OVER, PARTITION BY & Running Totals',
      'Ch 16–17: Window Ranking & Value Functions (Top-N, MoM Growth, Retention)',
      'Ch 18–19: Subqueries vs CTEs (Correlated, EXISTS & Recursive CTEs)',
      'Ch 20–23: Views, Temp Tables, CTAS, Stored Procedures & Triggers',
      'Ch 24–25: Indexes & Table Partitioning Deep Dive (B-Tree, Clustered & Pruning)',
      'Ch 26: SQL Performance Optimization — Top Production Rules',
      'SQL Ultimate Course — One-Page Master Quick-Reference',
      'SQL Ultimate Course — Top 5 Hands-On Coding Interview Problems'
  );

-- 2. Re-order the two existing interview Q&A notes to sit cleanly in the Interview Practice section
UPDATE study_note
SET sort_order = 160,
    tags = 'interview,internals,query-tuning,indexes,explain'
WHERE topic = 'SQL & Databases'
  AND title = 'Why might a SQL query still be slow even when an index exists?';

UPDATE study_note
SET sort_order = 170,
    tags = 'interview,dbms,locking,for-update,n-plus-1,concurrency'
WHERE topic = 'SQL & Databases'
  AND title = 'Optimistic vs Pessimistic Locking & Fixing the N+1 Query Problem';

-- 3. Insert the complete, cleanly ordered student curriculum (1 -> 19)
WITH organized_notes(topic, kind, title, summary, content, difficulty, status, tags, sort_order) AS (
    VALUES
    -- =====================================================================
    -- PHASE 1: DBMS INTERVIEW FUNDAMENTALS (TOP OF SECTION)
    -- =====================================================================
    (
        'SQL & Databases',
        'concept',
        'DBMS Fundamentals: Relational Model, Keys, Schemas & ER Concepts',
        'Essential DBMS theory asked at the start of backend interviews: RDBMS vs DBMS, all key types, and ER cardinality.',
        $md$### 1. DBMS vs RDBMS & Three-Schema Architecture
- **DBMS:** Software to store and retrieve data (file-based or hierarchical; no enforced table relationships).
- **RDBMS (PostgreSQL, MySQL, Oracle):** Stores data in **tables (relations)** with rows (**tuples**) and columns (**attributes**), enforcing **referential integrity** via keys and **ACID** transactions.

```text
THREE-SCHEMA ARCHITECTURE (Data Independence)
┌──────────────────────────────────────────────────────────┐
│ External Level (Views)    -> What each user/app sees     │
├──────────────────────────────────────────────────────────┤
│ Conceptual Level (Schema) -> Tables, columns, constraints│
├──────────────────────────────────────────────────────────┤
│ Internal Level (Physical) -> B-Tree pages, heap, WAL     │
└──────────────────────────────────────────────────────────┘
```

### 2. All Database Keys (Interview Must-Know)
- **Super Key:** Any set of columns that uniquely identifies a row (may include extra unnecessary columns).
- **Candidate Key:** A *minimal* super key (no redundant columns). A table can have multiple candidate keys (e.g., `employee_id`, `email`).
- **Primary Key (PK):** The one chosen candidate key — must be **UNIQUE + NOT NULL**.
- **Alternate Key:** Candidate keys *not* chosen as Primary Key (usually marked `UNIQUE`).
- **Composite Key:** A key made of 2+ columns together (e.g., `(student_id, course_id)` in an enrollment table).
- **Foreign Key (FK):** A column referencing another table's Primary/Unique Key to enforce **Referential Integrity** (`ON DELETE CASCADE / RESTRICT / SET NULL`).
- **Surrogate vs Natural Key:** Surrogate = auto-generated ID (`BIGINT IDENTITY` / UUID); Natural = real-world identifier (`email`, `isbn`). Backend systems prefer **surrogate PKs** so business changes don't break foreign keys.

### 3. ER Diagram Cardinalities
```text
1 : 1   User ────── Profile          (FK with UNIQUE constraint on one side)
1 : N   Customer ──< Orders          (FK goes on the "Many" side: orders.customer_id)
M : N   Student >──< Course          (Needs a Junction Table: enrollments(student_id, course_id))
```

### Interview Quick Tip
When asked **"What is Referential Integrity?"**, answer: *A Foreign Key value must either match an existing Primary Key in the parent table or be `NULL`, preventing orphan child records.*$md$,
        'Core',
        'To Revise',
        'dbms,fundamentals,keys,er-model,rdbms',
        10
    ),
    (
        'SQL & Databases',
        'concept',
        'Normalization (1NF, 2NF, 3NF, BCNF) & Denormalization Trade-offs',
        'Eliminating insert/update/delete anomalies step by step, plus when production systems intentionally denormalize.',
        $md$### 1. Why Normalize? (The 3 Data Anomalies)
Storing `customer_name` and `customer_city` inside every `orders` row causes:
- **Insertion Anomaly:** Can't add a new customer until they place an order.
- **Update Anomaly:** Changing a customer's city requires updating 500 order rows (risking inconsistent data).
- **Deletion Anomaly:** Deleting a customer's last order erases the customer's record completely.

### 2. Normal Forms Progression (Memorize the 1-Line Rule for Each!)
```text
1NF (Atomic Values)
 └─ Every cell holds ONE indivisible value; no repeating groups/arrays.
    Bad:  skills = 'Java, SQL'  ->  Good: separate user_skills table.

2NF (1NF + No Partial Dependency)
 └─ Matters for COMPOSITE PKs: every non-key column must depend on the ENTIRE PK.
    Bad:  (student_id, course_id) -> student_name (depends only on student_id!)
    Good: Move student_name to students(student_id).

3NF (2NF + No Transitive Dependency)
 └─ Non-key columns must NOT depend on other non-key columns.
    "The key, the whole key, and nothing but the key!"
    Bad:  emp_id -> dept_id -> dept_name
    Good: Separate departments(dept_id, dept_name).

BCNF (Boyce-Codd Normal Form — Stricter 3NF)
 └─ For every non-trivial functional dependency X -> Y, X MUST be a Super Key.
```

### 3. When to Intentionally Denormalize
- **OLTP (Write-heavy apps — Banking, E-commerce):** Stay in **3NF** for strict consistency and fast small writes.
- **OLAP / Read-heavy feeds & dashboards:** Controlled denormalization (e.g., caching `order_count` or storing `total_amount` on `orders`, or using Materialized Views) avoids expensive 5-table joins on every page load.
- **Rule of Thumb:** *Normalize until it hurts, denormalize until it works* — and back denormalized columns with transactions or triggers.$md$,
        'Core',
        'To Revise',
        'dbms,normalization,1nf,2nf,3nf,bcnf,schema-design',
        20
    ),
    (
        'SQL & Databases',
        'concept',
        'ACID Properties, Transactions, Isolation Levels & MVCC',
        'Atomicity, Consistency, Isolation, Durability, read anomalies, and how PostgreSQL MVCC prevents dirty reads.',
        $md$### 1. ACID Properties (Every Backend Interview)
- **Atomicity (All or Nothing):** Either every SQL statement in a transaction succeeds, or the entire transaction rolls back (e.g., debit + credit transfer).
- **Consistency:** Every committed transaction moves the DB from one valid state to another, respecting all constraints (`PK`, `FK`, `CHECK`, `UNIQUE`).
- **Isolation:** Concurrent transactions don't corrupt each other's intermediate state.
- **Durability:** Once `COMMIT` returns, data survives power loss/crashes via **WAL (Write-Ahead Logging)**.

### 2. Concurrency Read Anomalies
- **Dirty Read:** Reading uncommitted data from another transaction that might roll back *(impossible in PostgreSQL!)*.
- **Non-Repeatable Read:** Reading the same row twice in one transaction and seeing different values because another tx committed an `UPDATE`.
- **Phantom Read:** Re-running a range query returns newly inserted rows matching the `WHERE` clause.

### 3. SQL Isolation Levels Comparison
```text
Isolation Level    Dirty Read   Non-Repeatable   Phantom Read   PostgreSQL Behavior
─────────────────  ───────────  ───────────────  ─────────────  ──────────────────────────
Read Uncommitted   Possible*    Possible         Possible       (*Treated as Read Committed)
Read Committed     Prevented    Possible         Possible       Default — per-statement snap
Repeatable Read    Prevented    Prevented        Prevented*     MVCC snapshot from tx start
Serializable       Prevented    Prevented        Prevented      SSI — retry on code 40001
```
- **MVCC (Multi-Version Concurrency Control):** Readers never block writers and writers never block readers — Postgres keeps row versions (`xmin`/`xmax`) so each transaction sees its own consistent snapshot.$md$,
        'Core',
        'To Revise',
        'dbms,acid,transactions,isolation,mvcc',
        30
    ),

    -- =====================================================================
    -- PHASE 2: CORE SQL FOUNDATIONS
    -- =====================================================================
    (
        'SQL & Databases',
        'concept',
        'SQL Query Execution Order, DDL, DML & Filtering',
        'How SQL actually executes a query (not top-to-bottom!), DDL vs DML commands, and every WHERE filter operator.',
        $md$### 1. Written Order vs Actual Execution Order
SQL does **not** run top-to-bottom starting at `SELECT`. That is why you cannot reference a `SELECT` alias inside `WHERE`, but you *can* reference it inside `ORDER BY`.

```text
WRITTEN ORDER                 ACTUAL EXECUTION ORDER (Engine Pipeline)
─────────────────             ────────────────────────────────────────
1. SELECT                     1. FROM / JOIN    (Load & combine tables)
2. FROM                       2. WHERE          (Filter raw rows)
3. WHERE                      3. GROUP BY       (Bucket rows into groups)
4. GROUP BY                   4. HAVING         (Filter aggregated groups)
5. HAVING                     5. SELECT         (Compute expressions & aliases)
6. ORDER BY                   6. DISTINCT       (Remove duplicate output rows)
7. LIMIT / TOP                7. ORDER BY       (Sort final result set)
                              8. LIMIT / TOP    (Keep top N rows)
```

### 2. Core Query Structure (`SELECT`, `GROUP BY`, `HAVING`, `ORDER BY`)
```sql
SELECT
    country,
    COUNT(*)   AS total_customers,
    AVG(score) AS avg_score
FROM customers
WHERE score != 0                     -- Step 2: filter individual rows BEFORE grouping
GROUP BY country                     -- Step 3: aggregate per country
HAVING AVG(score) > 430              -- Step 4: filter groups AFTER aggregation
ORDER BY avg_score DESC              -- Step 7: alias works here!
LIMIT 3;                             -- Step 8: (SQL Server uses SELECT TOP 3)
```

### 3. DDL vs DML Quick Distinction
- **DDL (Table Structure):** `CREATE`, `ALTER`, `DROP`, `TRUNCATE`
- **DML (Table Rows):** `INSERT`, `UPDATE`, `DELETE`

```sql
CREATE TABLE persons (
    id          INT PRIMARY KEY,
    person_name VARCHAR(50) NOT NULL,
    birth_date  DATE,
    email       VARCHAR(100) UNIQUE
);

INSERT INTO customers (id, first_name, country, score)
VALUES (6, 'Anna', 'USA', 500), (7, 'Sam', 'Germany', 350);

-- Always test UPDATE/DELETE filters with SELECT first!
UPDATE customers SET score = 0 WHERE score IS NULL;
DELETE FROM customers WHERE id > 5;
```

### 4. Filtering Operators (`WHERE`)
- **Comparison & Logical:** `=`, `<>`/`!=`, `>`, `>=`, `<`, `<=`, `AND`, `OR`, `NOT` *(always parenthesize mixed `AND`/`OR`!)*.
- **Range & Membership:** `score BETWEEN 100 AND 500` *(inclusive!)*, `country IN ('Germany', 'USA')`.
- **Wildcards (`LIKE`):** `%` = 0+ chars, `_` = exactly 1 char (`'M%'`, `'%n'`, `'__b%'`).

### Exam Trap
- `DELETE` deletes row-by-row (logged, triggers fire, rollbackable); `TRUNCATE` empties the whole table instantly; `DROP` removes data **and** table definition.$md$,
        'Core',
        'To Revise',
        'sql-basics,execution-order,ddl,dml,where,filtering',
        40
    ),
    (
        'SQL & Databases',
        'concept',
        'SQL Joins & Set Operators (Inner, Outer, Self, Anti Joins & UNION)',
        'Visual Venn diagrams for every Join type, Self-Joins, Anti-Joins, and Set Operator rules.',
        $md$### 1. Visual Join Map (`A = customers`, `B = orders`)
```text
INNER JOIN          LEFT JOIN           LEFT ANTI JOIN      FULL ANTI JOIN
  ┌───┬─┬───┐         ┌───┬─┬───┐         ┌───┬─┬───┐         ┌───┬─┬───┐
  │ A │█│ B │         │███│█│ B │         │███│ │ B │         │███│ │███│
  └───┴─┴───┘         └───┴─┴───┘         └───┴─┴───┘         └───┴─┴───┘
  Only matches        All A + matches     A with NO match     Unmatched in A or B
                                          (WHERE B.id IS NULL)
```

### 2. Practical Join Patterns (Including Anti-Join & Self-Join)
```sql
-- INNER JOIN: Only customers who placed at least one order
SELECT c.id, c.first_name, o.order_id, o.sales
FROM customers c
INNER JOIN orders o ON c.id = o.customer_id;

-- LEFT ANTI JOIN (Interview Favorite!): Customers who NEVER placed an order
SELECT c.id, c.first_name
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id
WHERE o.customer_id IS NULL;

-- SELF JOIN: Compare rows within the same table (e.g., Employee earning more than Manager)
SELECT e.name AS employee, e.salary, m.name AS manager, m.salary AS manager_salary
FROM employees e
INNER JOIN employees m ON e.manager_id = m.id
WHERE e.salary > m.salary;

-- Multi-Table Join (SalesDB star pattern)
SELECT o.order_id, c.first_name AS customer, p.product_name, o.sales
FROM orders o
LEFT JOIN customers c ON o.customer_id = c.id
LEFT JOIN products  p ON o.product_id  = p.product_id;
```

### 3. Set Operators (Stacking Rows Vertically)
**JOINs combine columns horizontally; SET operators stack rows vertically.**
```text
UNION       -> A + B (removes duplicates — slower due to sort/hash)
UNION ALL   -> A + B (keeps ALL rows — FASTER, use by default!)
EXCEPT      -> Rows in A not in B  (Oracle calls this MINUS)
INTERSECT   -> Only rows present in BOTH A and B
```
**4 Strict Rules:** (1) Same number of columns, (2) compatible data types, (3) column names come from the **first** `SELECT`, (4) `ORDER BY` only once at the very end.

### Student Tip
- **ON vs WHERE in `LEFT JOIN`:** Putting a filter on the right table inside `WHERE` (e.g., `WHERE o.status = 'PAID'`) silently turns your `LEFT JOIN` into an `INNER JOIN`! Put right-table filters inside `ON` if you want to keep unmatched left rows.$md$,
        'Core',
        'To Revise',
        'sql-basics,joins,self-join,anti-join,union,except,intersect',
        50
    ),
    (
        'SQL & Databases',
        'concept',
        'Row-Level Functions: Strings, Regular Expressions, Numbers & Date/Time',
        'Data cleaning, Regex pattern validation (Advanced SQL 50), date math, bucketing, and SARGable date ranges.',
        $md$### 1. String Cleaning & Formatting
```sql
SELECT
    CONCAT(UPPER(LEFT(name, 1)), LOWER(SUBSTRING(name, 2))) AS fixed_name,   -- Fix Names pattern!
    LOWER(TRIM(email))                                      AS clean_email,
    REPLACE('123-456-7890', '-', '')                        AS digits_only,
    LENGTH(TRIM(name))                                      AS name_len      -- SQL Server: LEN()
FROM users;
```

### 2. Regular Expressions in SQL (Advanced SQL 50 Pattern!)
Used in problems like *Find Users With Valid E-Mails* and *Patients With a Condition*:
```sql
-- PostgreSQL regex (~) / MySQL (REGEXP): Valid email starting with letter, domain @leetcode.com
SELECT user_id, name, mail
FROM users
WHERE mail ~ '^[A-Za-z][A-Za-z0-9_.-]*@leetcode\.com$';

-- Match condition code starting with DIAB1 at word boundary (start of string or after space)
SELECT patient_id, patient_name, conditions
FROM patients
WHERE conditions ~ '(^| )DIAB1';
```

### 3. Date & Time Extraction, Truncation & Math
```text
Timestamp:  2025-08-20 18:55:45
DATE_TRUNC('month', ts)  -> 2025-08-01 00:00:00  (Best for monthly GROUP BY!)
EXTRACT(YEAR FROM ts)    -> 2025                 (SQL Server: DATEPART(year, ts))
```
```sql
-- Monthly revenue rollup + shipping duration
SELECT
    DATE_TRUNC('month', order_date)::date AS order_month,
    COUNT(*)                              AS total_orders,
    ROUND(AVG(ship_date - order_date), 1) AS avg_ship_days
FROM orders
GROUP BY 1
ORDER BY 1;
```

### 4. Critical Rule: Keep Date Filters SARGable!
- **BAD (disables index):** `WHERE EXTRACT(YEAR FROM order_date) = 2025`
- **GOOD (B-Tree Index Range Scan):**
```sql
WHERE order_date >= DATE '2025-01-01' AND order_date < DATE '2026-01-01'
```$md$,
        'Core',
        'To Revise',
        'sql-basics,strings,regex,dates,date-trunc,sargable,advanced-sql-50',
        60
    ),
    (
        'SQL & Databases',
        'concept',
        'NULL Handling, CASE Logic, Conditional Aggregation & Row Pivoting',
        'NULL vs empty string, divide-by-zero safety with NULLIF, conditional aggregation, and pivoting rows into columns.',
        $md$### 1. Visual Difference: `NULL` vs Empty String `''` vs Whitespace `' '`
```text
Value      Meaning               LENGTH()   IS NULL?   COALESCE(val, 'N/A')
─────────  ────────────────────  ─────────  ─────────  ────────────────────
NULL       Unknown / Missing     NULL       TRUE       'N/A'
''         Known empty string    0          FALSE      ''  (NOT replaced!)
'   '      Whitespace string     3          FALSE      '   '
```
**One-Line Cleaner:** `COALESCE(NULLIF(TRIM(col), ''), 'Unknown')`

### 2. Essential NULL Functions
- `COALESCE(a, b, 'default')` *(SQL Server: `ISNULL`)* — returns first non-NULL.
- `NULLIF(a, b)` — returns `NULL` if `a = b`; **prevents Divide-by-Zero:** `sales / NULLIF(quantity, 0)`.
- Always use `IS NULL` / `IS NOT NULL` (never `= NULL`!).

### 3. Conditional Aggregation & Pivoting Rows to Columns (Advanced SQL 50!)
```sql
-- Pivot monthly sales into Q1..Q4 columns in ONE single table scan!
SELECT
    product_id,
    SUM(CASE WHEN EXTRACT(QUARTER FROM order_date) = 1 THEN sales ELSE 0 END) AS q1_sales,
    SUM(CASE WHEN EXTRACT(QUARTER FROM order_date) = 2 THEN sales ELSE 0 END) AS q2_sales,
    SUM(CASE WHEN EXTRACT(QUARTER FROM order_date) = 3 THEN sales ELSE 0 END) AS q3_sales,
    SUM(CASE WHEN EXTRACT(QUARTER FROM order_date) = 4 THEN sales ELSE 0 END) AS q4_sales
FROM orders
GROUP BY product_id;

-- Guarantee ZERO-count categories appear (Count Salary Categories pattern!)
SELECT 'Low Salary'  AS category, COUNT(*) FILTER (WHERE income < 20000) AS accounts_count FROM accounts
UNION ALL
SELECT 'Average'     AS category, COUNT(*) FILTER (WHERE income BETWEEN 20000 AND 50000) FROM accounts
UNION ALL
SELECT 'High Salary' AS category, COUNT(*) FILTER (WHERE income > 50000) FROM accounts;
```

### 4. Aggregate Gotcha
- `COUNT(*)` counts **all rows**; `COUNT(col)` **ignores NULLs**; `AVG(col)` divides only by non-NULL count (`AVG([10, 20, NULL]) = 15`, whereas `AVG(COALESCE(col, 0)) = 10`).$md$,
        'Core',
        'To Revise',
        'sql-basics,null,coalesce,nullif,case,pivoting,aggregates,advanced-sql-50',
        70
    ),

    -- =====================================================================
    -- PHASE 3: WINDOW FUNCTIONS, CTEs & ADVANCED SQL 50 PATTERNS
    -- =====================================================================
    (
        'SQL & Databases',
        'concept',
        'Window Functions: OVER, PARTITION BY, Sliding Frames & Running Totals',
        'How Window Functions preserve row detail while computing partition totals, running sums, and rolling averages.',
        $md$### 1. Visual Mental Model: `GROUP BY` vs `WINDOW FUNCTION`
```text
INPUT (4 rows)          GROUP BY country (2 rows)    SUM() OVER (PARTITION BY country) (4 rows!)
──────────────          ─────────────────────────    ──────────────────────────────────────────
USA  | 100              USA  | 300                   USA  | 100 | country_total = 300
USA  | 200              DE   | 150                   USA  | 200 | country_total = 300
DE   |  50                                           DE   |  50 | country_total = 150
DE   | 100                                           DE   | 100 | country_total = 150
```

### 2. Window Frame Sliding-Box Diagram (`ROWS BETWEEN`)
```text
  UNBOUNDED PRECEDING ◄─── 2 PRECEDING ◄─── CURRENT ROW ───► 1 FOLLOWING ───► UNBOUNDED FOLLOWING
  [first row of bucket]                     [this row]                        [last row of bucket]

  • Running Total:  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  • 3-Row Moving:   ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
  • Full Partition: ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
```

### 3. Production Window Aggregation Patterns
```sql
SELECT
    order_id,
    order_date,
    product_id,
    sales,
    ROUND(100.0 * sales / SUM(sales) OVER (), 2) AS pct_of_total_sales,
    SUM(sales) OVER (
        ORDER BY order_date, order_id
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS running_total,
    ROUND(AVG(sales) OVER (
        PARTITION BY product_id
        ORDER BY order_date, order_id
        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
    ), 2) AS moving_avg_3
FROM orders;
```

### 4 Golden Rules
1. Allowed **only** in `SELECT` and `ORDER BY` (wrap in a CTE to filter with `WHERE`).
2. Cannot nest a window function inside another window function.
3. Window functions run **after** `WHERE` and `GROUP BY`.
4. **`ROWS` vs `RANGE`:** `RANGE` groups tied `ORDER BY` values together at once; `ROWS` counts exact physical rows (use `ROWS` for predictable running totals!).$md$,
        'Intermediate',
        'To Revise',
        'window-functions,partition-by,frames,running-total,moving-average',
        80
    ),
    (
        'SQL & Databases',
        'concept',
        'Window Ranking & Value Functions (Top-N, MoM Growth, Retention & Median)',
        'Tie behavior of ROW_NUMBER/RANK/DENSE_RANK/NTILE, LAG/LEAD growth & retention, and LAST_VALUE/Median traps.',
        $md$### 1. Ranking Functions Visual Comparison (Notice Ties at `sales = 80`!)
```text
sales  | ROW_NUMBER() | RANK() | DENSE_RANK() | NTILE(2) | Best Use Case
───────┼──────────────┼────────┼──────────────┼──────────┼──────────────────────────────────
  100  |      1       |   1    |      1       |    1     | ROW_NUMBER: Deduplication / 1 per group
   80  |      2       |   2    |      2       |    1     | RANK:       Leaderboard (skips 3)
   80  |      3       |   2    |      2       |    2     | DENSE_RANK: "Top N salaries" (no gaps!)
   50  |      4       |   4    |      3       |    2     | NTILE(N):   Quartiles / customer tiers
```

### 2. Value Functions: `LAG()`, `LEAD()`, `FIRST_VALUE()`, `LAST_VALUE()`
```sql
-- Month-over-Month (MoM) Revenue Growth % using LAG()
WITH monthly AS (
    SELECT DATE_TRUNC('month', order_date)::date AS month, SUM(sales) AS current_sales
    FROM orders
    GROUP BY 1
)
SELECT
    month,
    current_sales,
    LAG(current_sales) OVER (ORDER BY month) AS prev_month_sales,
    ROUND(100.0 * (current_sales - LAG(current_sales) OVER (ORDER BY month))
          / NULLIF(LAG(current_sales) OVER (ORDER BY month), 0), 2) AS mom_growth_pct
FROM monthly;

-- Customer Retention: average days between consecutive orders using LEAD()
SELECT customer_id, ROUND(AVG(next_dt - order_date), 1) AS avg_days_between_orders
FROM (
    SELECT customer_id, order_date,
           LEAD(order_date) OVER (PARTITION BY customer_id ORDER BY order_date) AS next_dt
    FROM orders
) t
WHERE next_dt IS NOT NULL
GROUP BY customer_id;
```

### 3. Finding Median in SQL (Advanced SQL 50 Pattern!)
```sql
-- PostgreSQL built-in ordered-set aggregate:
SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary) AS median_salary FROM employees;

-- Dialect-agnostic window method (works in MySQL / SQL Server / Oracle too!):
WITH ordered AS (
    SELECT salary,
           ROW_NUMBER() OVER (ORDER BY salary) AS rn,
           COUNT(*) OVER ()                    AS cnt
    FROM employees
)
SELECT AVG(salary) AS median_salary
FROM ordered
WHERE rn IN (FLOOR((cnt + 1) / 2.0), CEIL((cnt + 1) / 2.0));
```

### Classic `LAST_VALUE()` Trap
Default frame with `ORDER BY` stops at `CURRENT ROW`, so always add `ROWS BETWEEN CURRENT ROW AND UNBOUNDED FOLLOWING` when using `LAST_VALUE()`.$md$,
        'Intermediate',
        'To Revise',
        'window-functions,row-number,dense-rank,lag,lead,median,advanced-sql-50',
        90
    ),
    (
        'SQL & Databases',
        'concept',
        'Subqueries, Correlated Queries, EXISTS & Recursive CTEs',
        'Subquery types, why NOT EXISTS beats NOT IN on NULLs, modular multi-step CTEs, and Recursive CTE hierarchies.',
        $md$### 1. Subquery Types & Correlated vs Non-Correlated
- **Scalar:** 1 row × 1 col (`WHERE price > (SELECT AVG(price) FROM products)`).
- **Table (Derived):** Used in `FROM (...) AS sub`.
- **Correlated:** Inner query references the outer row (e.g., `EXISTS`).

### 2. Why `NOT EXISTS` Beats `NOT IN` (The NULL Trap!)
If `NOT IN (1, 2, NULL)` sees **even one `NULL`**, the entire expression becomes `UNKNOWN` and returns **0 rows**!
```sql
-- SAFE & FAST: Stops on first match, immune to NULLs
SELECT c.id, c.first_name
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);
```

### 3. Modular Multi-Step CTEs
```sql
WITH customer_sales AS (
    SELECT customer_id, SUM(sales) AS total_sales, MAX(order_date) AS last_order_date
    FROM orders GROUP BY customer_id
),
customer_rank AS (
    SELECT customer_id, DENSE_RANK() OVER (ORDER BY total_sales DESC) AS sales_rank
    FROM customer_sales
)
SELECT c.first_name, cs.total_sales, cr.sales_rank
FROM customers c
LEFT JOIN customer_sales cs ON c.id = cs.customer_id
LEFT JOIN customer_rank  cr ON c.id = cr.customer_id
ORDER BY cr.sales_rank;
```

### 4. Recursive CTEs (Org Charts, Trees & Missing ID Generation)
```text
[Anchor Member]      -> Starting row (e.g., CEO where manager_id IS NULL, level = 1)
   UNION ALL
[Recursive Member]   -> Joins previous level to find children (level + 1)
   TERMINATES        -> Automatically stops when recursive join yields 0 rows
```
```sql
WITH RECURSIVE org_hierarchy AS (
    SELECT employee_id, first_name, manager_id, 1 AS level
    FROM employees
    WHERE manager_id IS NULL
    UNION ALL
    SELECT e.employee_id, e.first_name, e.manager_id, h.level + 1
    FROM employees e
    INNER JOIN org_hierarchy h ON e.manager_id = h.employee_id
)
SELECT * FROM org_hierarchy ORDER BY level, employee_id;
```$md$,
        'Intermediate',
        'To Revise',
        'subqueries,cte,recursive-cte,exists,not-in,hierarchies',
        100
    ),
    (
        'SQL & Databases',
        'concept',
        'Advanced SQL 50 Patterns: Gaps & Islands, Consecutive Streaks, Trees & As-Of Lookups',
        'Master the signature hard/medium patterns from LeetCode Advanced SQL 50 using reusable templates.',
        $md$### 1. Gaps & Islands (`id - ROW_NUMBER()` / `date - ROW_NUMBER()` Trick)
When asked to find **contiguous date ranges**, **consecutive streaks**, or **3+ consecutive high-traffic rows** (*Human Traffic of Stadium*, *Report Contiguous Dates*):
```text
id   | ROW_NUMBER() | grp = id - rn   <-- Consecutive rows share the EXACT same grp!
─────┼──────────────┼──────────────
  5  |      1       |      4  ┐
  6  |      2       |      4  ├─ Island #1 (length 3!)
  7  |      3       |      4  ┘
 10  |      4       |      6  ── Island #2 (length 1)
```
```sql
-- Human Traffic of Stadium: rows with people >= 100 in runs of 3+ consecutive ids
WITH qualified AS (
    SELECT id, visit_date, people,
           id - ROW_NUMBER() OVER (ORDER BY id) AS grp
    FROM stadium
    WHERE people >= 100
),
islands AS (
    SELECT *, COUNT(*) OVER (PARTITION BY grp) AS island_len
    FROM qualified
)
SELECT id, visit_date, people
FROM islands
WHERE island_len >= 3
ORDER BY visit_date;
```

### 2. Consecutive Numbers (3+ Identical Values in a Row)
```sql
WITH neighbors AS (
    SELECT num,
           LAG(num, 1)  OVER (ORDER BY id) AS prev1,
           LAG(num, 2)  OVER (ORDER BY id) AS prev2
    FROM logs
)
SELECT DISTINCT num AS consecutive_nums
FROM neighbors
WHERE num = prev1 AND num = prev2;
```

### 3. Tree Node Classification (`Root` / `Inner` / `Leaf`)
```sql
SELECT id,
       CASE
           WHEN p_id IS NULL THEN 'Root'
           WHEN id IN (SELECT DISTINCT p_id FROM tree WHERE p_id IS NOT NULL) THEN 'Inner'
           ELSE 'Leaf'
       END AS type
FROM tree;
```

### 4. Undirected Graph Degree (*Friend Requests II: Who Has Most Friends*)
```sql
-- Count both requester_id and accepter_id using UNION ALL, then GROUP BY!
WITH all_edges AS (
    SELECT requester_id AS user_id FROM request_accepted
    UNION ALL
    SELECT accepter_id  AS user_id FROM request_accepted
)
SELECT user_id AS id, COUNT(*) AS num
FROM all_edges
GROUP BY user_id
ORDER BY num DESC
LIMIT 1;
```

### 5. Point-in-Time / As-Of Lookup (*Product Price at a Given Date*)
```sql
-- Latest price change on or before '2019-08-16', defaulting to 10 if never changed
WITH latest_change AS (
    SELECT DISTINCT ON (product_id) product_id, new_price
    FROM products
    WHERE change_date <= DATE '2019-08-16'
    ORDER BY product_id, change_date DESC
)
SELECT p.product_id, COALESCE(lc.new_price, 10) AS price
FROM (SELECT DISTINCT product_id FROM products) p
LEFT JOIN latest_change lc ON p.product_id = lc.product_id;
```$md$,
        'Senior',
        'To Revise',
        'advanced-sql-50,gaps-and-islands,streaks,tree-node,graph,as-of',
        110
    ),

    -- =====================================================================
    -- PHASE 4: DATABASE OBJECTS, INDEXING & PARTITIONING
    -- =====================================================================
    (
        'SQL & Databases',
        'concept',
        'Views, Temp Tables, CTAS, Stored Procedures & Triggers',
        'Choosing between CTE, View, Materialized View, Temp Table & CTAS, plus Stored Procedures and Audit Triggers.',
        $md$### 1. Decision Matrix: CTE vs View vs Temp Table vs CTAS
```text
Object              Stored on Disk?   Lifetime        Best Used For
──────────────────  ────────────────  ──────────────  ───────────────────────────────────────────
CTE (WITH ...)      No (in-memory)    Single query    Readable multi-step logic, recursion
View                No (query def)    Permanent       Reusable abstraction, hide PII columns
Materialized View   Yes (snapshot)    Permanent       Heavy dashboards (REFRESH periodically)
Temp Table          Yes (tempdb)      DB Session      Staging multi-step ETL, add temp indexes
CTAS                Yes (table)       Permanent       Fast pre-aggregated analytics snapshots
```

### 2. Security View & Temp Table
```sql
CREATE OR REPLACE VIEW v_order_summary AS
SELECT o.order_id, o.order_date, c.first_name AS customer, p.product_name, o.sales
FROM orders o
JOIN customers c ON o.customer_id = c.id
JOIN products  p ON o.product_id  = p.product_id;

CREATE TEMP TABLE tmp_high_value_orders AS
SELECT * FROM orders WHERE sales >= 500;
```

### 3. Stored Procedures & Audit Triggers
- **Stored Procedures:** Encapsulate parameterized multi-step workflows with `TRY/CATCH` or `EXCEPTION` blocks.
- **Triggers:** Fire automatically `BEFORE`/`AFTER` writes — great for immutable audit logs (keep them fast!).

```sql
CREATE OR REPLACE FUNCTION log_new_employee() RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO employee_audit_log (employee_id, log_message)
    VALUES (NEW.employee_id, 'Created employee: ' || NEW.first_name);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_after_insert_employee
AFTER INSERT ON employees
FOR EACH ROW EXECUTE FUNCTION log_new_employee();
```$md$,
        'Intermediate',
        'To Revise',
        'db-objects,views,temp-tables,ctas,stored-procedures,triggers',
        120
    ),
    (
        'SQL & Databases',
        'concept',
        'Indexing Internals (B-Tree, Clustered, Composite, Partial) & Table Partitioning',
        'How B-Tree seeks avoid full table scans, Leftmost Prefix rule, Covering/Partial indexes, and Range Partitioning.',
        $md$### 1. How a B-Tree Index Searches 10 Million Rows in ~3 Hops
```text
                  [ Root Node:  500 ]
                  /                 \
       [ Branch: 200 ]           [ Branch: 800 ]
        /          \              /           \
  [1..199]     [200..499]    [500..799]    [800..1000]  <-- Leaf Pages (doubly linked!)
```
- **Heap / Seq Scan:** Scans every 8 KB page (`O(N)`).
- **B-Tree Index Seek:** Root → Branch → Leaf in `O(log N)` (supports `=`, `<`, `<=`, `>`, `>=`, `BETWEEN`, `ORDER BY`, prefix `LIKE 'abc%'`).
- **GIN Index:** Best for full-text search (`tsvector`), JSONB (`@>`), and arrays.

### 2. Clustered vs Non-Clustered, Composite & Covering Indexes
- **Clustered Index (InnoDB PK / SQL Server):** Physically orders table rows — **max 1 per table**, blazing fast range scans.
- **Non-Clustered (Secondary) Index:** Separate B-Tree pointing to row locations — speeds up reads, adds write overhead on `INSERT`/`UPDATE`/`DELETE`.
- **Composite Index `(user_id, status, created_at)` — Leftmost Prefix Rule:**
  - Golden rule: put **equality (`=`) columns first**, **range (`>`, `BETWEEN`) or `ORDER BY` last**.
- **Covering Index (`INCLUDE`):** `CREATE INDEX idx_cover ON orders (user_id) INCLUDE (total_amount);` → enables **Index-Only Scans** without touching the heap!
- **Partial / Filtered Index:** `CREATE INDEX idx_pending ON orders (created_at) WHERE status = 'PENDING';` → tiny index covering only the hot 2% of rows.

### 3. Table Partitioning & Partition Pruning
```text
Logical Table: orders
  ├── orders_2024  [2024-01-01 .. 2024-12-31]   <-- SKIPPED (Partition Pruning!)
  ├── orders_2025  [2025-01-01 .. 2025-12-31]   <-- SKIPPED
  └── orders_2026  [2026-01-01 .. 2026-12-31]   <-- ONLY THIS PARTITION SCANNED!
```
```sql
CREATE TABLE orders_partitioned (
    order_id   BIGINT NOT NULL,
    order_date DATE   NOT NULL,
    sales      NUMERIC(10, 2) NOT NULL
) PARTITION BY RANGE (order_date);

CREATE TABLE orders_2026 PARTITION OF orders_partitioned
    FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
```$md$,
        'Senior',
        'To Revise',
        'internals,indexes,btree,clustered,covering-index,partial-index,partitioning',
        130
    ),

    -- =====================================================================
    -- PHASE 5: CHEAT SHEETS & INTERVIEW PRACTICE
    -- =====================================================================
    (
        'SQL & Databases',
        'cheatsheet',
        'SQL Performance Optimization & Query Tuning Cheat Sheet',
        'Before/After SARGable SQL rewrites, join & index hygiene, and reading EXPLAIN (ANALYZE, BUFFERS).',
        $md$### 1. Keep `WHERE` Predicates SARGable
```sql
-- SLOW (Seq Scan — function wraps indexed column)
WHERE LOWER(email) = 'user@example.com'
WHERE EXTRACT(YEAR FROM order_date) = 2025

-- FAST (Index Seek)
WHERE email = 'user@example.com'
WHERE order_date >= '2025-01-01' AND order_date < '2026-01-01'
```

### 2. High-Impact Production Rules
- **Avoid `SELECT *`:** Fetch only needed columns to cut I/O and enable **Index-Only Scans**.
- **Index Foreign Keys** used in `JOIN ... ON` predicates and filter rows *before* joining.
- **Prefer `EXISTS` over `IN`** on large/nullable subqueries; prefer **`UNION ALL`** over `UNION` when duplicates aren't possible.
- **Avoid leading wildcards** (`LIKE '%abc'`) on B-Tree columns — use `pg_trgm` / `tsvector` GIN indexes.
- **Drop unused indexes** (`pg_stat_user_indexes` where `idx_scan = 0`) and keep stats fresh with `ANALYZE`.

### 3. Reading `EXPLAIN (ANALYZE, BUFFERS)`
Watch for: **Seq Scan** on large tables, **estimated vs actual row mismatch** (stale stats), **Sort Method: external merge Disk** (bump `work_mem` or index sort key), and **Nested Loop** multiplying outer × inner scans.$md$,
        'Senior',
        'To Revise',
        'performance,optimization,sargable,explain-analyze,cheatsheet',
        140
    ),
    (
        'SQL & Databases',
        'cheatsheet',
        'DBMS & SQL One-Page Master Quick-Reference',
        '5-minute pre-interview refresher covering Normalization, ACID, clause order, joins, window functions, and CTEs.',
        $md$### DBMS Essentials
- **Keys:** Super → Candidate (minimal) → Primary (`UNIQUE + NOT NULL`) · Foreign Key enforces Referential Integrity.
- **Normalization:** `1NF` atomic cells · `2NF` no partial dependency · `3NF` no transitive dependency · `BCNF` every determinant is a super key.
- **ACID:** Atomicity, Consistency, Isolation (MVCC snapshots), Durability (WAL).

### SQL Execution Order
`FROM / JOIN` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `DISTINCT` → `ORDER BY` → `LIMIT`

### Joins, Sets & NULLs
- `LEFT ANTI JOIN`: `LEFT JOIN ... WHERE r.id IS NULL` · `UNION ALL` (fast) vs `UNION` (dedupes)
- `COALESCE(a, b, 'fallback')` · `NULLIF(denom, 0)` · `NOT EXISTS` over `NOT IN`

### Window & Advanced SQL 50 Patterns
- **Ranking:** `ROW_NUMBER()` (1,2,3,4) · `RANK()` (1,2,2,4) · `DENSE_RANK()` (1,2,2,3)
- **Value:** `LAG(x)` / `LEAD(x)` · `FIRST_VALUE(x)` · `LAST_VALUE(x)` *(with `UNBOUNDED FOLLOWING`)*
- **Gaps & Islands:** `grp = id - ROW_NUMBER() OVER (ORDER BY id)` (or `date - rn * INTERVAL '1 day'`)
- **Recursive CTE:** `WITH RECURSIVE t AS (anchor UNION ALL recursive) SELECT * FROM t;`
- **As-Of Latest Row:** `DISTINCT ON (key) ... ORDER BY key, dt DESC` (or `ROW_NUMBER() = 1`)$md$,
        'Core',
        'Reviewing',
        'cheatsheet,quick-reference,dbms,sql-basics,window-functions,advanced-sql-50',
        150
    ),
    (
        'SQL & Databases',
        'interview',
        'SQL Coding Interview Practice: Top-N, Deduping, MoM Growth & Anti-Joins',
        'High-frequency SQL coding rounds: Top-N per group, unmatched rows, latest deduping, MoM growth & running totals.',
        $md$### Problem 1: Top 2 Highest-Paid Employees per Department
```sql
WITH ranked AS (
    SELECT department, employee_name, salary,
           DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS rnk
    FROM employees
)
SELECT department, employee_name, salary FROM ranked WHERE rnk <= 2;
```

### Problem 2: Customers Who Never Placed an Order (Safe from NULLs)
```sql
SELECT c.id, c.first_name
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);
```

### Problem 3: Deduplicate Users Keeping Only the Latest Record per Email
```sql
WITH ranked AS (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY LOWER(email) ORDER BY updated_at DESC, id DESC) AS rn
    FROM users
)
DELETE FROM users WHERE id IN (SELECT id FROM ranked WHERE rn > 1);
```

### Problem 4: Month-over-Month (MoM) Revenue Growth %
```sql
WITH monthly AS (
    SELECT DATE_TRUNC('month', order_date)::date AS m, SUM(sales) AS rev
    FROM orders GROUP BY 1
)
SELECT m, rev,
       ROUND(100.0 * (rev - LAG(rev) OVER (ORDER BY m)) / NULLIF(LAG(rev) OVER (ORDER BY m), 0), 2) AS mom_pct
FROM monthly ORDER BY m;
```

### Problem 5: Running Total & 3-Day Moving Average
```sql
WITH daily AS (
    SELECT order_date, SUM(sales) AS day_sales FROM orders GROUP BY order_date
)
SELECT order_date, day_sales,
       SUM(day_sales) OVER (ORDER BY order_date ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
       ROUND(AVG(day_sales) OVER (ORDER BY order_date ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS moving_avg_3d
FROM daily ORDER BY order_date;
```$md$,
        'Intermediate',
        'To Revise',
        'interview,window-functions,dedup,anti-join,mom-growth',
        180
    ),
    (
        'SQL & Databases',
        'interview',
        'Advanced SQL 50 Practice: Gaps & Islands, Consecutive Streaks, Tree Nodes & As-Of Prices',
        'Quiz-ready solutions to the hardest LeetCode Advanced SQL 50 interview questions.',
        $md$### Problem 1: Find All Dates in Consecutive 3+ Day Active Streaks (Gaps & Islands)
```sql
WITH numbered AS (
    SELECT user_id, activity_date,
           activity_date - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY activity_date) * INTERVAL '1 day') AS island_key
    FROM (SELECT DISTINCT user_id, activity_date FROM user_activity) d
)
SELECT user_id, MIN(activity_date) AS streak_start, MAX(activity_date) AS streak_end, COUNT(*) AS streak_days
FROM numbered
GROUP BY user_id, island_key
HAVING COUNT(*) >= 3;
```

### Problem 2: Investments in 2016 (Same 2015 Value, Unique Lat/Lon)
```sql
WITH stats AS (
    SELECT tiv_2016,
           COUNT(*) OVER (PARTITION BY tiv_2015) AS same_2015_cnt,
           COUNT(*) OVER (PARTITION BY lat, lon) AS same_city_cnt
    FROM insurance
)
SELECT ROUND(SUM(tiv_2016)::numeric, 2) AS tiv_2016
FROM stats
WHERE same_2015_cnt > 1 AND same_city_cnt = 1;
```

### Problem 3: Classify Every Node in a Tree (`Root`, `Inner`, `Leaf`)
```sql
SELECT id,
       CASE
           WHEN p_id IS NULL THEN 'Root'
           WHEN id IN (SELECT DISTINCT p_id FROM tree WHERE p_id IS NOT NULL) THEN 'Inner'
           ELSE 'Leaf'
       END AS type
FROM tree;
```

### Problem 4: Product Price on a Specific Date (`2019-08-16`, Default = 10)
```sql
WITH latest AS (
    SELECT product_id, new_price,
           ROW_NUMBER() OVER (PARTITION BY product_id ORDER BY change_date DESC) AS rn
    FROM products
    WHERE change_date <= DATE '2019-08-16'
)
SELECT p.product_id, COALESCE(l.new_price, 10) AS price
FROM (SELECT DISTINCT product_id FROM products) p
LEFT JOIN latest l ON p.product_id = l.product_id AND l.rn = 1;
```$md$,
        'Senior',
        'To Revise',
        'interview,advanced-sql-50,gaps-and-islands,streaks,tree-node,as-of',
        190
    )
)
INSERT INTO study_note (topic, kind, title, summary, content, difficulty, status, tags, sort_order)
SELECT n.topic, n.kind, n.title, n.summary, n.content, n.difficulty, n.status, n.tags, n.sort_order
FROM organized_notes n
WHERE NOT EXISTS (
    SELECT 1 FROM study_note existing
    WHERE existing.topic = n.topic AND existing.title = n.title
);
