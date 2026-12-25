-- =========================================================================
-- DATA WITH BARAA — SQL ULTIMATE COURSE (PLAYLIST: PLNcg_FV9n7qZY_2eAtUzEUulNjTJREhQe)
-- Complete Student Study Notes (Chapters 1–26) with Visual Diagrams,
-- Runnable SQL Code, Mental Models & Interview Practice under 'SQL & Databases'
-- =========================================================================

WITH course_notes(topic, kind, title, summary, content, difficulty, status, tags, sort_order) AS (
    VALUES
    -- 1. Chapters 1–4: Foundations, Execution Order, DDL, DML & Filtering
    (
        'SQL & Databases',
        'concept',
        'Ch 1–4: SQL Foundations — Execution Order, DDL, DML & Filtering',
        'How SQL actually executes a query (not top-to-bottom!), DDL vs DML commands, and every WHERE filter operator.',
        $md$### 1. The #1 Mental Model: Written Order vs Execution Order
Most beginners think SQL runs top-to-bottom starting at `SELECT`. **It does NOT!** That is why you cannot use a `SELECT` alias inside `WHERE`, but you *can* use it inside `ORDER BY`.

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

### 2. Core Query Structure (SELECT, GROUP BY, HAVING, ORDER BY)
```sql
-- Find countries whose average active customer score > 430, top 3 highest
SELECT
    country,
    COUNT(*)        AS total_customers,
    AVG(score)      AS avg_score
FROM customers
WHERE score != 0                     -- Step 2: filter individual rows BEFORE grouping
GROUP BY country                     -- Step 3: aggregate per country
HAVING AVG(score) > 430              -- Step 4: filter groups AFTER aggregation
ORDER BY avg_score DESC              -- Step 7: alias works here!
LIMIT 3;                             -- Step 8: (SQL Server uses SELECT TOP 3)
```

### 3. DDL vs DML Quick Distinction
- **DDL (Data Definition — changes table structure):** `CREATE`, `ALTER`, `DROP`, `TRUNCATE`
- **DML (Data Manipulation — changes table rows):** `INSERT`, `UPDATE`, `DELETE`

```sql
-- DDL: Create & alter a table with constraints
CREATE TABLE persons (
    id         INT PRIMARY KEY,
    person_name VARCHAR(50) NOT NULL,
    birth_date DATE,
    phone      VARCHAR(15) NOT NULL
);
ALTER TABLE persons ADD COLUMN email VARCHAR(100) UNIQUE;

-- DML: Insert, Copy from another table, Update, Delete
INSERT INTO customers (id, first_name, country, score)
VALUES (6, 'Anna', 'USA', 500), (7, 'Sam', 'Germany', 350);

-- Copy rows from one table into another
INSERT INTO persons (id, person_name, birth_date, phone)
SELECT id, first_name, NULL, 'Unknown' FROM customers;

-- ALWAYS write WHERE on UPDATE / DELETE (test with SELECT first!)
UPDATE customers SET score = 0 WHERE score IS NULL;
DELETE FROM customers WHERE id > 5;
-- TRUNCATE TABLE logs;  -- Faster than DELETE (no row-by-row logging), resets table
```

### 4. Filtering Operators (`WHERE`)
- **Comparison:** `=`, `<>` / `!=`, `>`, `>=`, `<`, `<=`
- **Logical:** `AND` (all true), `OR` (at least one true), `NOT` (negate) — use parentheses when mixing `AND` + `OR`!
- **Range:** `score BETWEEN 100 AND 500` *(inclusive on both ends!)*
- **Membership:** `country IN ('Germany', 'USA')` *(cleaner than chained `OR`)*
- **Pattern Matching (`LIKE`):** `%` = zero or more chars, `_` = exactly 1 char
  - `'M%'` starts with M · `'%n'` ends with n · `'%r%'` contains r · `'__b%'` has `b` in 3rd position

### Student Exam Trap
- `WHERE` filters **before** aggregation (cannot contain `SUM`/`AVG`); `HAVING` filters **after** `GROUP BY`.
- `DELETE` removes rows one-by-one (can be rolled back, fires triggers); `TRUNCATE` empties the entire table instantly; `DROP` deletes both data and table definition.$md$,
        'Core',
        'To Revise',
        'sql-course,execution-order,ddl,dml,where,filtering',
        100
    ),

    -- 2. Chapters 5–6: SQL Joins & Set Operators (Visual Guide)
    (
        'SQL & Databases',
        'concept',
        'Ch 5–6: SQL Joins & Set Operators (Inner, Outer, Anti Joins & UNION)',
        'Visual Venn diagrams for every Join type, the underrated Anti-Join pattern, and Set Operator rules.',
        $md$### 1. Visual Join Map (Table A = `customers`, Table B = `orders`)
```text
INNER JOIN          LEFT JOIN           LEFT ANTI JOIN      FULL ANTI JOIN
  ┌───┬─┬───┐         ┌───┬─┬───┐         ┌───┬─┬───┐         ┌───┬─┬───┐
  │ A │█│ B │         │███│█│ B │         │███│ │ B │         │███│ │███│
  └───┴─┴───┘         └───┴─┴───┘         └───┴─┴───┘         └───┴─┴───┘
  Only matches        All A + matches     A with NO match     Unmatched in A or B
                                          (WHERE B.id IS NULL)
```

### 2. Practical Join Queries
```sql
-- INNER JOIN: Only customers who placed at least one order
SELECT c.id, c.first_name, o.order_id, o.sales
FROM customers c
INNER JOIN orders o ON c.id = o.customer_id;

-- LEFT JOIN: All customers, plus orders if they exist (NULL if no orders)
SELECT c.id, c.first_name, o.order_id, o.sales
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id;

-- LEFT ANTI JOIN (Interview Favorite!): Customers who NEVER placed an order
SELECT c.id, c.first_name
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id
WHERE o.customer_id IS NULL;

-- FULL ANTI JOIN: Find mismatched/orphan rows on BOTH sides
SELECT c.id, o.order_id
FROM customers c
FULL OUTER JOIN orders o ON c.id = o.customer_id
WHERE c.id IS NULL OR o.customer_id IS NULL;

-- Multi-Table Join (SalesDB pattern: Orders -> Customers + Products + Employees)
SELECT o.order_id, c.first_name AS customer, p.product_name, o.sales, e.first_name AS sales_rep
FROM orders o
LEFT JOIN customers c ON o.customer_id = c.id
LEFT JOIN products  p ON o.product_id  = p.product_id
LEFT JOIN employees e ON o.sales_person_id = e.employee_id;
```

### 3. Set Operators (Combining Rows Vertically)
Whereas **JOINs combine columns horizontally**, **SET operators stack rows vertically**.

```text
UNION       -> A + B (removes duplicates — slower due to sort/hash)
UNION ALL   -> A + B (keeps ALL rows — FASTER, use by default if no dupes!)
EXCEPT      -> Rows in A that are NOT in B  (Oracle calls this MINUS)
INTERSECT   -> Only rows present in BOTH A and B
```

### 4. Four Strict Rules for Set Operators
1. **Same number of columns** in every `SELECT`.
2. **Compatible data types** in matching positions.
3. **Column names** come from the **first** `SELECT` statement.
4. `ORDER BY` is allowed **only once** at the very end of the combined query.

```sql
-- Combine active orders & archived orders into one unified report
SELECT 'Active'  AS source_table, order_id, order_date, sales FROM orders
UNION ALL
SELECT 'Archive' AS source_table, order_id, order_date, sales FROM orders_archive
ORDER BY order_date DESC;
```

### Student Note
- Never use `RIGHT JOIN` when you can rewrite it as a `LEFT JOIN` by swapping table order — teams strongly prefer reading `LEFT JOIN` top-to-bottom.
- Always prefer `UNION ALL` over `UNION` unless you explicitly need deduplication.$md$,
        'Core',
        'To Revise',
        'sql-course,joins,anti-join,union,except,intersect',
        110
    ),

    -- 3. Chapters 7–10: String, Numeric & Date/Time Functions
    (
        'SQL & Databases',
        'concept',
        'Ch 7–10: String, Numeric & Date/Time Functions + Formatting',
        'Essential row-level transformations for cleaning data, date math, bucketing, and keeping date filters SARGable.',
        $md$### 1. String Functions (Data Cleaning & Parsing)
```sql
SELECT
    CONCAT(first_name, ' ', last_name)                  AS full_name,
    LOWER(TRIM(email))                                  AS clean_email,
    REPLACE('123-456-7890', '-', '')                    AS digits_only,
    LENGTH(TRIM(first_name))                            AS name_len,     -- SQL Server: LEN()
    LEFT(first_name, 2)                                 AS first_two,
    SUBSTRING(TRIM(first_name), 2, LENGTH(first_name))  AS without_first_char
FROM customers
-- Detect hidden leading/trailing whitespace bugs!
WHERE first_name != TRIM(first_name);
```

### 2. Numeric Functions
- `ROUND(3.516, 2)` → `3.52` · `ROUND(3.516, 0)` → `4`
- `ABS(-10)` → `10` (useful for absolute variance / error delta)
- `CEIL(4.2)` → `5` · `FLOOR(4.8)` → `4`

### 3. Date & Time Functions (Extraction, Truncation & Math)
```text
Timestamp:  2025-08-20 18:55:45
            ├────┤ ├─┤ ├─┤
             YEAR   M   D
DATE_TRUNC('month', ts)  -> 2025-08-01 00:00:00  (Great for monthly GROUP BY!)
EXTRACT(YEAR FROM ts)    -> 2025                 (SQL Server: DATEPART(year, ts))
```

```sql
-- Monthly revenue rollup using DATE_TRUNC (keeps chronological sort order!)
SELECT
    DATE_TRUNC('month', order_date)::date AS order_month,
    COUNT(*)                              AS total_orders,
    SUM(sales)                            AS monthly_sales
FROM orders
GROUP BY DATE_TRUNC('month', order_date)
ORDER BY order_month;

-- Shipping duration in days (PostgreSQL vs SQL Server)
SELECT
    order_id,
    (ship_date - order_date) AS shipping_days        -- SQL Server: DATEDIFF(day, order_date, ship_date)
FROM orders;

-- Adding / subtracting intervals
SELECT order_date, (order_date + INTERVAL '30 days')::date AS payment_due_date
FROM orders;
```

### 4. Type Casting (`CAST` & `TO_CHAR`)
```sql
SELECT
    CAST('123' AS INT)                    AS as_int,
    CAST('2025-08-20' AS DATE)            AS as_date,
    TO_CHAR(order_date, 'Mon YYYY')       AS display_month   -- SQL Server: FORMAT(order_date, 'MMM yyyy')
FROM orders;
```

### Critical Production Rule: Keep Date Filters SARGable!
- **BAD (disables index on `order_date`):** `WHERE EXTRACT(YEAR FROM order_date) = 2025`
- **GOOD (uses B-Tree Index Range Scan):**
```sql
WHERE order_date >= DATE '2025-01-01'
  AND order_date <  DATE '2026-01-01'
```$md$,
        'Core',
        'To Revise',
        'sql-course,strings,dates,date-trunc,casting,sargable',
        120
    ),

    -- 4. Chapters 11–13: NULL Functions, CASE Statements & Aggregates
    (
        'SQL & Databases',
        'concept',
        'Ch 11–13: NULL Handling, CASE Statements & Aggregate Functions',
        'Why NULL != NULL, preventing divide-by-zero with NULLIF, conditional aggregation with CASE, and COUNT pitfalls.',
        $md$### 1. Visual Difference: `NULL` vs Empty String `''` vs Blank `' '`
```text
Value      Meaning               LENGTH()   IS NULL?   COALESCE(val, 'N/A')
─────────  ────────────────────  ─────────  ─────────  ────────────────────
NULL       Unknown / Missing     NULL       TRUE       'N/A'
''         Known empty string    0          FALSE      ''  (NOT replaced!)
'   '      Whitespace string     3          FALSE      '   '
```
**Pro Cleaning Pipeline:** `COALESCE(NULLIF(TRIM(col), ''), 'Unknown')` converts spaces → empty → `NULL` → `'Unknown'` in one clean expression!

### 2. Essential NULL Functions
- **`COALESCE(a, b, 'default')`** (SQL Standard; SQL Server also has `ISNULL(a, b)`): Returns the first non-NULL value.
- **`NULLIF(a, b)`**: Returns `NULL` if `a = b`, else `a`. **Best use: prevent Divide-by-Zero crashes!**
- **`IS NULL` / `IS NOT NULL`**: Never write `WHERE score = NULL` (always evaluates to `UNKNOWN`!).

```sql
-- Safe average price per item without Divide-by-Zero error
SELECT
    order_id,
    sales,
    quantity,
    sales / NULLIF(quantity, 0) AS unit_price
FROM orders;

-- Sort NULLs cleanly at the bottom (instead of top!)
SELECT customer_id, score
FROM customers
ORDER BY CASE WHEN score IS NULL THEN 1 ELSE 0 END, score DESC;
-- (PostgreSQL shortcut: ORDER BY score DESC NULLS LAST)
```

### 3. CASE Statements & Conditional Aggregation (Pivot Pattern!)
```sql
-- Categorize orders into High / Medium / Low buckets
SELECT
    category,
    COUNT(*)   AS order_count,
    SUM(sales) AS total_sales
FROM (
    SELECT
        order_id,
        sales,
        CASE
            WHEN sales > 50 THEN 'High'
            WHEN sales > 20 THEN 'Medium'
            ELSE 'Low'
        END AS category
    FROM orders
) t
GROUP BY category
ORDER BY total_sales DESC;

-- Conditional Aggregation: Count high-value vs total orders in ONE table scan!
SELECT
    customer_id,
    COUNT(*)                                       AS total_orders,
    SUM(CASE WHEN sales > 30 THEN 1 ELSE 0 END)    AS high_value_orders
FROM orders
GROUP BY customer_id;
```

### 4. Aggregate Functions Gotcha (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`)
- `COUNT(*)` counts **every row** (including NULLs).
- `COUNT(score)` **ignores NULLs**!
- `AVG(score)` divides by **non-NULL count only** — so `[10, 20, NULL]` gives `AVG = 15`, whereas `AVG(COALESCE(score, 0))` gives `10`! Always clarify with interviewers whether NULLs should count as `0`.$md$,
        'Core',
        'To Revise',
        'sql-course,null,coalesce,nullif,case,aggregates',
        130
    ),

    -- 5. Chapters 14–15: Window Functions Part 1 (Basics, Frames & Aggregations)
    (
        'SQL & Databases',
        'concept',
        'Ch 14–15: Window Functions Part 1 — OVER, PARTITION BY & Running Totals',
        'How Window Functions keep row granularity while computing partition totals, moving averages, and frame bounds.',
        $md$### 1. Visual Mental Model: `GROUP BY` vs `WINDOW FUNCTION`
```text
INPUT (4 rows)          GROUP BY country (2 rows)    SUM() OVER (PARTITION BY country) (4 rows!)
──────────────          ─────────────────────────    ──────────────────────────────────────────
USA  | 100              USA  | 300                   USA  | 100 | country_total = 300
USA  | 200              DE   | 150                   USA  | 200 | country_total = 300
DE   |  50                                           DE   |  50 | country_total = 150
DE   | 100                                           DE   | 100 | country_total = 150
```
**Key Insight:** `GROUP BY` collapses rows into summary buckets; `OVER (...)` computes the aggregate **while preserving every detail row**.

### 2. Anatomy of a Window Function
```sql
function_name(expr) OVER (
    PARTITION BY col1          -- Optional: split rows into independent buckets
    ORDER BY     col2 ASC      -- Optional: sort rows inside each bucket
    ROWS BETWEEN ... AND ...   -- Optional: sliding frame relative to CURRENT ROW
)
```

### 3. Visual Guide to Window Frames (`ROWS BETWEEN`)
```text
  UNBOUNDED PRECEDING ◄─── 2 PRECEDING ◄─── CURRENT ROW ───► 1 FOLLOWING ───► UNBOUNDED FOLLOWING
  [first row of bucket]                     [this row]                        [last row of bucket]

  • Running Total:  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  • 3-Day Moving:   ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
  • Full Partition: ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
```

### 4. Production Window Aggregation Patterns
```sql
SELECT
    order_id,
    order_date,
    product_id,
    sales,
    -- 1. Percentage contribution of this order to total revenue
    ROUND(100.0 * sales / SUM(sales) OVER (), 2) AS pct_of_total_sales,

    -- 2. Running cumulative revenue over time
    SUM(sales) OVER (
        ORDER BY order_date, order_id
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS running_total,

    -- 3. 3-order rolling moving average per product
    ROUND(AVG(sales) OVER (
        PARTITION BY product_id
        ORDER BY order_date, order_id
        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
    ), 2) AS moving_avg_3
FROM orders;
```

### 4 Golden Rules of Window Functions
1. Allowed **only** in `SELECT` and `ORDER BY` (never directly in `WHERE` — wrap in a CTE to filter!).
2. Cannot nest a window function inside another window function.
3. Window functions run **after** `WHERE` and `GROUP BY`.
4. **`ROWS` vs `RANGE`:** When `ORDER BY` has ties, `RANGE` includes all peers with the same sort value at once; `ROWS` counts exact physical rows (usually what you want for running totals!).$md$,
        'Intermediate',
        'To Revise',
        'sql-course,window-functions,partition-by,frames,running-total',
        140
    ),

    -- 6. Chapters 16–17: Window Ranking & Value Functions
    (
        'SQL & Databases',
        'concept',
        'Ch 16–17: Window Ranking & Value Functions (Top-N, MoM Growth, Retention)',
        'Side-by-side tie comparison of ROW_NUMBER/RANK/DENSE_RANK/NTILE plus LAG/LEAD/FIRST_VALUE patterns.',
        $md$### 1. Ranking Functions Visual Comparison (Notice Ties at `sales = 80`!)
```text
sales  | ROW_NUMBER() | RANK() | DENSE_RANK() | NTILE(2) | Use Case
───────┼──────────────┼────────┼──────────────┼──────────┼──────────────────────────────────
  100  |      1       |   1    |      1       |    1     | ROW_NUMBER: Deduplication / unique ID
   80  |      2       |   2    |      2       |    1     | RANK:       Sports leaderboard (skips 3)
   80  |      3       |   2    |      2       |    2     | DENSE_RANK: "Top N salaries" (no gaps!)
   50  |      4       |   4    |      3       |    2     | NTILE(N):   Quartiles / customer tiers
```

### 2. Top-N Per Group & Deduplication Patterns
```sql
-- Pattern A: Top 2 highest-selling orders per product (handles ties cleanly)
WITH ranked_orders AS (
    SELECT
        product_id, order_id, sales,
        DENSE_RANK() OVER (PARTITION BY product_id ORDER BY sales DESC) AS rnk
    FROM orders
)
SELECT product_id, order_id, sales
FROM ranked_orders
WHERE rnk <= 2;

-- Pattern B: Deduplicate table keeping only the latest record per order_id
WITH deduped AS (
    SELECT *,
        ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC) AS rn
    FROM orders_archive
)
SELECT * FROM deduped WHERE rn = 1;
```

### 3. Value Functions: `LAG()`, `LEAD()`, `FIRST_VALUE()`, `LAST_VALUE()`
```text
Row 1 (Jan): sales = 100   LAG = NULL   LEAD = 120   FIRST_VALUE = 100
Row 2 (Feb): sales = 120   LAG = 100    LEAD = 150   FIRST_VALUE = 100
Row 3 (Mar): sales = 150   LAG = 120    LEAD = NULL  FIRST_VALUE = 100
```

```sql
-- Pattern C: Month-over-Month (MoM) Revenue Growth % using LAG()
WITH monthly AS (
    SELECT
        DATE_TRUNC('month', order_date)::date AS month,
        SUM(sales)                            AS current_sales
    FROM orders
    GROUP BY DATE_TRUNC('month', order_date)
)
SELECT
    month,
    current_sales,
    LAG(current_sales) OVER (ORDER BY month) AS prev_month_sales,
    ROUND(
        100.0 * (current_sales - LAG(current_sales) OVER (ORDER BY month))
        / NULLIF(LAG(current_sales) OVER (ORDER BY month), 0),
        2
    ) AS mom_growth_pct
FROM monthly;

-- Pattern D: Customer Retention — average days between consecutive orders using LEAD()
SELECT
    customer_id,
    ROUND(AVG(next_order_date - order_date), 1) AS avg_days_between_orders
FROM (
    SELECT
        customer_id,
        order_date,
        LEAD(order_date) OVER (PARTITION BY customer_id ORDER BY order_date) AS next_order_date
    FROM orders
) t
WHERE next_order_date IS NOT NULL
GROUP BY customer_id;
```

### Classic `LAST_VALUE()` Interview Trap!
Because the default window frame with `ORDER BY` ends at `CURRENT ROW`, `LAST_VALUE(sales) OVER (ORDER BY order_date)` just returns the **current row's** sales! Always extend the frame:
```sql
LAST_VALUE(sales) OVER (
    PARTITION BY product_id
    ORDER BY order_date
    ROWS BETWEEN CURRENT ROW AND UNBOUNDED FOLLOWING
)
```$md$,
        'Intermediate',
        'To Revise',
        'sql-course,row-number,dense-rank,lag,lead,top-n,mom-growth',
        150
    ),

    -- 7. Chapters 18–19: Subqueries & CTEs (Including Recursive CTEs)
    (
        'SQL & Databases',
        'concept',
        'Ch 18–19: Subqueries vs CTEs (Correlated, EXISTS & Recursive CTEs)',
        'When to use Subqueries vs CTEs, why EXISTS beats IN on large/nullable sets, and building Recursive CTE hierarchies.',
        $md$### 1. Subquery Types & Where They Live
- **Scalar Subquery:** Returns 1 row × 1 column (usable in `SELECT` or `WHERE price > (SELECT AVG(price) FROM products)`).
- **Row / List Subquery:** Returns 1 column × N rows (used with `IN`, `ANY`, `ALL`).
- **Table Subquery (Derived Table):** Returns M rows × N columns (used in `FROM (...) AS sub`).
- **Non-Correlated:** Inner query runs **once** independently.
- **Correlated:** Inner query references the outer row (e.g., `EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)`).

### 2. Why `NOT EXISTS` Is Safer Than `NOT IN` (The NULL Trap!)
If the subquery inside `NOT IN (1, 2, NULL)` returns **even ONE `NULL`**, the entire `NOT IN` expression evaluates to `UNKNOWN` and returns **0 rows**!
```sql
-- SAFE & FAST: Customers with no orders (immune to NULLs, stops on first match!)
SELECT c.id, c.first_name
FROM customers c
WHERE NOT EXISTS (
    SELECT 1 FROM orders o WHERE o.customer_id = c.id
);
```

### 3. Common Table Expressions (CTEs) — Readable Modular SQL
Use CTEs whenever a query has **2+ logical steps** or you need to **reuse** an intermediate result.
```sql
-- Multi-step CTE: Total sales per customer + last order date + customer rank
WITH customer_sales AS (
    SELECT customer_id, SUM(sales) AS total_sales, MAX(order_date) AS last_order_date
    FROM orders
    GROUP BY customer_id
),
customer_rank AS (
    SELECT customer_id,
           RANK() OVER (ORDER BY total_sales DESC) AS sales_rank
    FROM customer_sales
)
SELECT c.first_name, cs.total_sales, cs.last_order_date, cr.sales_rank
FROM customers c
LEFT JOIN customer_sales cs ON c.id = cs.customer_id
LEFT JOIN customer_rank  cr ON c.id = cr.customer_id
ORDER BY cr.sales_rank;
```

### 4. Recursive CTEs (Org Charts, Trees, Graphs & Number Sequences)
```text
[Anchor Member]      -> Root row (e.g., CEO where manager_id IS NULL, level = 1)
   UNION ALL
[Recursive Member]   -> Joins previous level to find direct reports (level + 1)
   STOP              -> Terminates automatically when recursive join returns 0 rows
```
```sql
WITH RECURSIVE org_hierarchy AS (
    -- 1. Anchor member (top-level manager)
    SELECT employee_id, first_name, manager_id, 1 AS level
    FROM employees
    WHERE manager_id IS NULL

    UNION ALL

    -- 2. Recursive member
    SELECT e.employee_id, e.first_name, e.manager_id, h.level + 1
    FROM employees e
    INNER JOIN org_hierarchy h ON e.manager_id = h.employee_id
)
SELECT * FROM org_hierarchy ORDER BY level, employee_id;
```$md$,
        'Intermediate',
        'To Revise',
        'sql-course,subqueries,cte,recursive-cte,exists,not-in',
        160
    ),

    -- 8. Chapters 20–23: Views, Temp Tables, CTAS, Stored Procedures & Triggers
    (
        'SQL & Databases',
        'concept',
        'Ch 20–23: Views, Temp Tables, CTAS, Stored Procedures & Triggers',
        'Choosing the right database object (CTE vs View vs Temp Table vs CTAS) plus Stored Procedures and Audit Triggers.',
        $md$### 1. Decision Matrix: CTE vs View vs Temp Table vs CTAS vs Physical Table
```text
Object              Stored on Disk?   Lifetime        Best Used For
──────────────────  ────────────────  ──────────────  ───────────────────────────────────────────
CTE (WITH ...)      No (in-memory)    Single query    Readable multi-step logic, recursion
View                No (query def)    Permanent       Reusable abstraction, hide PII columns
Materialized View   Yes (snapshot)    Permanent       Expensive dashboards (REFRESH periodically)
Temp Table          Yes (tempdb)      DB Session      Staging multi-step ETL/scripts, add indexes
CTAS                Yes (table)       Permanent       Fast pre-aggregated analytics snapshots
```

### 2. Views (Abstraction & Column-Level Security)
```sql
-- Expose a clean public reporting view without sensitive salary/PII columns
CREATE OR REPLACE VIEW v_order_summary AS
SELECT
    o.order_id,
    o.order_date,
    c.first_name AS customer_name,
    p.product_name,
    o.sales
FROM orders o
JOIN customers c ON o.customer_id = c.id
JOIN products  p ON o.product_id  = p.product_id;
```

### 3. Temp Tables & CTAS
```sql
-- Session-scoped temporary table for multi-step transformations
CREATE TEMP TABLE tmp_high_value_orders AS
SELECT * FROM orders WHERE sales >= 500;

-- CTAS: Create a permanent physical snapshot table from a query
CREATE TABLE monthly_sales_snapshot AS
SELECT DATE_TRUNC('month', order_date)::date AS month, SUM(sales) AS total_sales
FROM orders
GROUP BY 1;
```

### 4. Stored Procedures & Triggers (Backend Automation)
- **Stored Procedures:** Encapsulate multi-statement workflows with parameters, transactions, and error handling (`BEGIN ... EXCEPTION ... END`).
- **Triggers:** Automatically fire `BEFORE` or `AFTER` an `INSERT`/`UPDATE`/`DELETE` — ideal for **immutable audit logs** (keep triggers lightweight so writes don't slow down!).

```sql
-- PostgreSQL Audit Trigger example: log every newly inserted employee
CREATE TABLE employee_audit_log (
    log_id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    employee_id INT NOT NULL,
    log_message TEXT NOT NULL,
    logged_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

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
        'sql-course,views,temp-tables,ctas,stored-procedures,triggers',
        170
    ),

    -- 9. Chapters 24–25: Indexes & Table Partitioning Deep Dive
    (
        'SQL & Databases',
        'concept',
        'Ch 24–25: Indexes & Table Partitioning (B-Tree, Clustered & Pruning)',
        'How B-Tree traversal avoids full table scans, Clustered vs Non-Clustered indexes, Partial indexes, and Range Partitioning.',
        $md$### 1. How a B-Tree Index Searches 10 Million Rows in ~3 Hops
```text
                  [ Root Node:  500 ]
                  /                 \
       [ Branch: 200 ]           [ Branch: 800 ]
        /          \              /           \
  [1..199]     [200..499]    [500..799]    [800..1000]  <-- Leaf Pages (doubly linked!)
```
- **Without index (Heap / Full Table Scan):** Reads every single 8 KB page (`O(N)`).
- **With B-Tree Index (Index Seek):** Navigates Root → Branch → Leaf in `O(log N)` (3–4 page reads for millions of rows!).

### 2. Index Types You Must Know
- **Clustered Index (SQL Server / MySQL InnoDB Primary Key):** Physically sorts the table rows themselves in key order → **only 1 per table**, super fast for range scans.
- **Non-Clustered Index (Secondary B-Tree):** Separate sorted lookup structure storing `(indexed_key → Row Pointer / TID)` → you can have many per table, but every `INSERT/UPDATE/DELETE` must update them too (write overhead!).
- **Composite Index `(a, b, c)`:** Obeys the **Leftmost Prefix Rule** — put `=` columns first, range (`>`, `BETWEEN`) or `ORDER BY` last.
- **Partial / Filtered Index:** Indexes only the hot subset of rows (smaller size, faster writes!):
```sql
-- Only index active/unshipped orders (e.g., 2% of a 50M-row table!)
CREATE INDEX idx_orders_pending ON orders (created_at)
WHERE status = 'PENDING';
```
- **Columnstore Index (Analytics/OLAP):** Stores data column-by-column for high compression & fast `SUM`/`AVG` over billions of rows.

### 3. Table Partitioning & Partition Pruning
When a table grows to tens/hundreds of millions of rows, split one logical table into physical child partitions (typically by **Date Range**).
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

CREATE TABLE orders_2025 PARTITION OF orders_partitioned
    FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE orders_2026 PARTITION OF orders_partitioned
    FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
```
**Bonus Benefit:** Dropping old archival data is an instant `DROP TABLE orders_2024;` instead of a massive `DELETE` that causes vacuum bloat!$md$,
        'Senior',
        'To Revise',
        'sql-course,indexes,btree,clustered,partial-index,partitioning',
        180
    ),

    -- 10. Chapter 26: SQL Performance Optimization Cheat Sheet
    (
        'SQL & Databases',
        'cheatsheet',
        'Ch 26: SQL Performance Optimization — Top Production Rules',
        'Actionable Before vs After SQL optimizations from the course: SARGability, joins, aggregations, and indexing.',
        $md$### 1. Fetching Data
- **Select only needed columns** — avoid `SELECT *` (reduces network I/O and enables **Index-Only Scans**).
- **Avoid `DISTINCT` and `ORDER BY` unless truly needed** — both trigger expensive sort/hash steps.
- Use `LIMIT` / `TOP` while exploring huge tables.

### 2. Filtering (`WHERE`) — Stay SARGable!
- **Never wrap indexed columns in functions:**
```sql
-- SLOW (Seq Scan)
WHERE LOWER(email) = 'user@example.com'
WHERE EXTRACT(YEAR FROM order_date) = 2025

-- FAST (Index Seek)
WHERE email = 'user@example.com'                  -- or expression index on LOWER(email)
WHERE order_date >= '2025-01-01' AND order_date < '2026-01-01'
```
- **Avoid leading wildcards** (`LIKE '%abc'`) on B-Tree columns; prefer prefix `'abc%'` or GIN `tsvector`/`pg_trgm`.
- **Replace chained `OR` on the same column** with `IN (...)`.

### 3. Joins & Subqueries
- **Always index Foreign Key columns** used in `JOIN ... ON` predicates.
- **Filter BEFORE joining** (push `WHERE` predicates down so fewer rows enter the join).
- **Prefer `EXISTS` over `IN`** for large subqueries (short-circuits on first match and handles `NULL`s safely).
- **Use `UNION ALL` instead of `UNION`** whenever duplicates are impossible or acceptable.

### 4. Indexing Hygiene
- Don't over-index write-heavy tables (every extra index slows down `INSERT`/`UPDATE`/`DELETE`).
- Periodically drop unused/duplicate indexes (`pg_stat_user_indexes` where `idx_scan = 0`).
- Keep statistics fresh (`ANALYZE table_name;`) and always verify changes with `EXPLAIN (ANALYZE, BUFFERS)`!$md$,
        'Senior',
        'To Revise',
        'sql-course,performance,optimization,sargable,tuning,cheatsheet',
        190
    ),

    -- 11. Master One-Page SQL Cheat Sheet
    (
        'SQL & Databases',
        'cheatsheet',
        'SQL Ultimate Course — One-Page Master Quick-Reference',
        '5-minute pre-interview refresher covering clause order, joins, NULLs, CASE, window functions, and CTEs.',
        $md$### Clause Order
`SELECT [DISTINCT]` → `FROM` → `JOIN ... ON` → `WHERE` → `GROUP BY` → `HAVING` → `ORDER BY` → `LIMIT`

### Joins & Sets
- `INNER JOIN`: matches only · `LEFT JOIN`: all left + matches · `LEFT ANTI`: `LEFT JOIN ... WHERE r.id IS NULL`
- `UNION ALL`: stack all rows (fast) · `UNION`: stack + dedupe · `EXCEPT`: A minus B · `INTERSECT`: A ∩ B

### NULLs & Conditionals
- `COALESCE(a, b, 'fallback')` · `NULLIF(denom, 0)` · `IS NULL` / `IS NOT NULL`
- `CASE WHEN cond THEN val1 ELSE val2 END`

### Window Functions
- **Aggregate:** `SUM(x) OVER (PARTITION BY g ORDER BY dt ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`
- **Ranking:** `ROW_NUMBER()` (1,2,3,4) · `RANK()` (1,2,2,4) · `DENSE_RANK()` (1,2,2,3) · `NTILE(4)`
- **Value:** `LAG(x, 1)` (prev) · `LEAD(x, 1)` (next) · `FIRST_VALUE(x)` · `LAST_VALUE(x)` *(set frame to `UNBOUNDED FOLLOWING`!)*

### Modular & Advanced SQL
- **CTE:** `WITH step1 AS (...), step2 AS (...) SELECT ...`
- **Recursive CTE:** `WITH RECURSIVE t AS (anchor UNION ALL recursive) SELECT * FROM t;`
- **Safe Existence:** `WHERE EXISTS (SELECT 1 FROM child c WHERE c.parent_id = p.id)`$md$,
        'Core',
        'Reviewing',
        'sql-course,cheatsheet,quick-reference,interview-prep',
        200
    ),

    -- 12. Hands-On SQL Coding Interview Problems (Quiz Mode Ready!)
    (
        'SQL & Databases',
        'interview',
        'SQL Ultimate Course — Top 5 Hands-On Coding Interview Problems',
        'Practice the 5 highest-frequency SQL coding patterns: 2nd highest salary, deduping, MoM growth, running total & anti-join.',
        $md$### Problem 1: Find the Top 2 Highest-Paid Employees in Each Department
```sql
WITH ranked AS (
    SELECT department, employee_name, salary,
           DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS rnk
    FROM employees
)
SELECT department, employee_name, salary
FROM ranked
WHERE rnk <= 2;
```

### Problem 2: Find Customers Who Have Never Placed an Order
```sql
-- Option A: NOT EXISTS (immune to NULLs, short-circuits)
SELECT c.id, c.first_name
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);

-- Option B: LEFT ANTI JOIN
SELECT c.id, c.first_name
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id
WHERE o.customer_id IS NULL;
```

### Problem 3: Remove Duplicate Rows Keeping Only the Latest Entry per Email
```sql
WITH ranked AS (
    SELECT id,
           ROW_NUMBER() OVER (PARTITION BY LOWER(email) ORDER BY updated_at DESC, id DESC) AS rn
    FROM users
)
DELETE FROM users
WHERE id IN (SELECT id FROM ranked WHERE rn > 1);
```

### Problem 4: Calculate Month-over-Month (MoM) Revenue Growth %
```sql
WITH monthly AS (
    SELECT DATE_TRUNC('month', order_date)::date AS m, SUM(sales) AS rev
    FROM orders
    GROUP BY 1
)
SELECT m, rev,
       ROUND(100.0 * (rev - LAG(rev) OVER (ORDER BY m)) / NULLIF(LAG(rev) OVER (ORDER BY m), 0), 2) AS mom_pct
FROM monthly
ORDER BY m;
```

### Problem 5: Running Total & 3-Day Moving Average of Daily Sales
```sql
WITH daily AS (
    SELECT order_date, SUM(sales) AS day_sales
    FROM orders
    GROUP BY order_date
)
SELECT order_date,
       day_sales,
       SUM(day_sales) OVER (ORDER BY order_date ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
       ROUND(AVG(day_sales) OVER (ORDER BY order_date ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS moving_avg_3d
FROM daily
ORDER BY order_date;
```$md$,
        'Intermediate',
        'To Revise',
        'sql-course,interview-problems,window-functions,dedup,anti-join',
        210
    )
)
INSERT INTO study_note (topic, kind, title, summary, content, difficulty, status, tags, sort_order)
SELECT cn.topic, cn.kind, cn.title, cn.summary, cn.content, cn.difficulty, cn.status, cn.tags, cn.sort_order
FROM course_notes cn
WHERE NOT EXISTS (
    SELECT 1 FROM study_note existing
    WHERE existing.topic = cn.topic AND existing.title = cn.title
);
