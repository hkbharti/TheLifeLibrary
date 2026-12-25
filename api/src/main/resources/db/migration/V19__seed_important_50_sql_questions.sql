-- =========================================================================
-- ADVANCED SQL 50 — ALL 50 IMPORTANT SQL QUESTIONS (01 THROUGH 50)
-- Grouped cleanly into 10 themed Study Cards (5 questions each) tagged with
-- 'important-50' for 1-click filtering in Study Hub -> SQL & Databases.
-- =========================================================================

WITH important_50(topic, kind, title, summary, content, difficulty, status, tags, sort_order) AS (
    VALUES
    -- 1. Questions 01–05: Select, Filtering & Anti-Join Basics
    (
        'SQL & Databases',
        'interview',
        'Important 50 SQL (01–05): Select, Conditional Bonus, Multi-Product Filter & Highest Grade',
        'LC #1821, #183, #1873, #1398, #1112 — Filtering, Anti-Join, CASE, HAVING, and Window Tie-Breaking.',
        $md$### 1. Find Customers With Positive Revenue This Year (`#1821`)
**Idea:** Simple multi-condition `WHERE` filter on year and positive revenue.
```sql
SELECT customer_id
FROM customers
WHERE year = 2021 AND revenue > 0;
```

### 2. Customers Who Never Order (`#183`)
**Idea:** Classic **Left Anti-Join** (`LEFT JOIN ... WHERE right_key IS NULL`) or `NOT EXISTS` (avoids `NOT IN` NULL trap).
```sql
SELECT c.name AS Customers
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id
WHERE o.customer_id IS NULL;
```

### 3. Calculate Special Bonus (`#1873`)
**Idea:** `CASE WHEN` checking odd `employee_id` (`% 2 = 1`) and name not starting with `'M'`.
```sql
SELECT employee_id,
       CASE WHEN employee_id % 2 = 1 AND name NOT LIKE 'M%' THEN salary ELSE 0 END AS bonus
FROM employees
ORDER BY employee_id;
```

### 4. Customers Who Bought Products A and B but Not C (`#1398`)
**Idea:** **Conditional aggregation inside `HAVING`** — checks presence of A and B and absence of C in one scan.
```sql
SELECT c.customer_id, c.customer_name
FROM customers c
JOIN orders o ON c.customer_id = o.customer_id
GROUP BY c.customer_id, c.customer_name
HAVING SUM(CASE WHEN o.product_name = 'A' THEN 1 ELSE 0 END) > 0
   AND SUM(CASE WHEN o.product_name = 'B' THEN 1 ELSE 0 END) > 0
   AND SUM(CASE WHEN o.product_name = 'C' THEN 1 ELSE 0 END) = 0
ORDER BY c.customer_id;
```

### 5. Highest Grade For Each Student (`#1112`)
**Idea:** `ROW_NUMBER()` partitioned by `student_id`, breaking grade ties by smallest `course_id`.
```sql
WITH ranked AS (
    SELECT student_id, course_id, grade,
           ROW_NUMBER() OVER (PARTITION BY student_id ORDER BY grade DESC, course_id ASC) AS rn
    FROM enrollments
)
SELECT student_id, course_id, grade
FROM ranked
WHERE rn = 1
ORDER BY student_id;
```$md$,
        'Core',
        'To Revise',
        'important-50,advanced-sql-50,sql-basics,joins,window-functions',
        200
    ),

    -- 2. Questions 06–10: Basic & Conditional Joins
    (
        'SQL & Databases',
        'interview',
        'Important 50 SQL (06–10): Left Joins, Sellers With No Sales, Top Travellers & Expression Eval',
        'LC #175, #1607, #1407, #607, #1440 — LEFT JOIN with ON filters, COALESCE, NOT EXISTS & double-joins.',
        $md$### 6. Combine Two Tables (`#175`)
**Idea:** `LEFT JOIN` keeps every person even when they have no matching address row (`NULL`).
```sql
SELECT p.firstName, p.lastName, a.city, a.state
FROM person p
LEFT JOIN address a ON p.personId = a.personId;
```

### 7. Sellers With No Sales (`#1607`)
**Idea:** Put `sale_date` filter **inside `ON`** (not `WHERE`!) so sellers with zero 2020 sales remain with `NULL`.
```sql
SELECT s.seller_name
FROM seller s
LEFT JOIN orders o
  ON s.seller_id = o.seller_id
 AND o.sale_date >= DATE '2020-01-01' AND o.sale_date < DATE '2021-01-01'
WHERE o.order_id IS NULL
ORDER BY s.seller_name;
```

### 8. Top Travellers (`#1407`)
**Idea:** `LEFT JOIN` + `COALESCE(SUM(distance), 0)` + `GROUP BY u.id, u.name` (group by ID to avoid merging duplicate names!).
```sql
SELECT u.name, COALESCE(SUM(r.distance), 0) AS travelled_distance
FROM users u
LEFT JOIN rides r ON u.id = r.user_id
GROUP BY u.id, u.name
ORDER BY travelled_distance DESC, u.name ASC;
```

### 9. Sales Person (`#607`)
**Idea:** Exclude salespeople who have any order linked to company `'RED'` using `NOT EXISTS`.
```sql
SELECT s.name
FROM salesperson s
WHERE NOT EXISTS (
    SELECT 1
    FROM orders o
    JOIN company c ON o.com_id = c.com_id
    WHERE o.sales_id = s.sales_id AND c.name = 'RED'
);
```

### 10. Evaluate Boolean Expression (`#1440`)
**Idea:** Join `variables` **twice** (once for `left_operand`, once for `right_operand`) and evaluate with `CASE`.
```sql
SELECT e.left_operand, e.operator, e.right_operand,
       CASE
           WHEN e.operator = '>' AND v1.value > v2.value THEN 'true'
           WHEN e.operator = '<' AND v1.value < v2.value THEN 'true'
           WHEN e.operator = '=' AND v1.value = v2.value THEN 'true'
           ELSE 'false'
       END AS value
FROM expressions e
JOIN variables v1 ON e.left_operand  = v1.name
JOIN variables v2 ON e.right_operand = v2.name;
```$md$,
        'Core',
        'To Revise',
        'important-50,advanced-sql-50,joins,anti-join,coalesce',
        210
    ),

    -- 3. Questions 11–15: Core Aggregations & Grouping
    (
        'SQL & Databases',
        'interview',
        'Important 50 SQL (11–15): Tournament Points, Latest Login, First Play & Top Order Customer',
        'LC #1212, #1890, #511, #1571, #586 — UNION ALL scoring, MIN/MAX per group, volume math & top count.',
        $md$### 11. Team Scores in Football Tournament (`#1212`)
**Idea:** Unpivot each match into two perspective rows (host + guest) with `UNION ALL`, then `LEFT JOIN` to `teams`.
```sql
WITH pts AS (
    SELECT host_team AS team_id,
           CASE WHEN host_goals > guest_goals THEN 3 WHEN host_goals = guest_goals THEN 1 ELSE 0 END AS p
    FROM matches
    UNION ALL
    SELECT guest_team,
           CASE WHEN guest_goals > host_goals THEN 3 WHEN guest_goals = host_goals THEN 1 ELSE 0 END
    FROM matches
)
SELECT t.team_id, t.team_name, COALESCE(SUM(p.p), 0) AS num_points
FROM teams t
LEFT JOIN pts p ON t.team_id = p.team_id
GROUP BY t.team_id, t.team_name
ORDER BY num_points DESC, t.team_id ASC;
```

### 12. The Latest Login in 2020 (`#1890`)
**Idea:** Filter to year 2020 using SARGable range, then take `MAX(time_stamp)` per user.
```sql
SELECT user_id, MAX(time_stamp) AS last_stamp
FROM logins
WHERE time_stamp >= TIMESTAMP '2020-01-01' AND time_stamp < TIMESTAMP '2021-01-01'
GROUP BY user_id;
```

### 13. Game Play Analysis I (`#511`)
**Idea:** Earliest login date per player via `MIN(event_date)`.
```sql
SELECT player_id, MIN(event_date) AS first_login
FROM activity
GROUP BY player_id;
```

### 14. Warehouse Manager (`#1571`)
**Idea:** Join `warehouse` to `products` and sum `units * width * length * height`.
```sql
SELECT w.name AS warehouse_name,
       SUM(w.units * p.width * p.length * p.height) AS volume
FROM warehouse w
JOIN products p ON w.product_id = p.product_id
GROUP BY w.name;
```

### 15. Customer Placing the Largest Number of Orders (`#586`)
**Idea:** `GROUP BY customer_id`, order by `COUNT(*) DESC`, take `LIMIT 1`.
```sql
SELECT customer_id
FROM orders
GROUP BY customer_id
ORDER BY COUNT(*) DESC
LIMIT 1;
```$md$,
        'Core',
        'To Revise',
        'important-50,advanced-sql-50,aggregates,union,sql-basics',
        220
    ),

    -- 4. Questions 16–20: Conditional Aggregations & Pair Normalization
    (
        'SQL & Databases',
        'interview',
        'Important 50 SQL (16–20): Employee Time, Immediate Delivery, Apples vs Oranges & Undirected Calls',
        'LC #1741, #1173, #1445, #1699, #1587 — Percentage ratios, pivoting diffs, LEAST/GREATEST pair grouping.',
        $md$### 16. Find Total Time Spent by Each Employee (`#1741`)
**Idea:** Sum `(out_time - in_time)` grouped by `(event_day, emp_id)`.
```sql
SELECT event_day AS day, emp_id, SUM(out_time - in_time) AS total_time
FROM employees
GROUP BY event_day, emp_id;
```

### 17. Immediate Food Delivery I (`#1173`)
**Idea:** Percentage of rows where `order_date = customer_pref_delivery_date`.
```sql
SELECT ROUND(
    100.0 * SUM(CASE WHEN order_date = customer_pref_delivery_date THEN 1 ELSE 0 END) / COUNT(*),
    2
) AS immediate_percentage
FROM delivery;
```

### 18. Apples & Oranges (`#1445`)
**Idea:** Conditional sum: add `+sold_num` for apples and `-sold_num` for oranges per `sale_date`.
```sql
SELECT sale_date,
       SUM(CASE WHEN fruit = 'apples' THEN sold_num ELSE -sold_num END) AS diff
FROM sales
GROUP BY sale_date
ORDER BY sale_date;
```

### 19. Number of Calls Between Two Persons (`#1699`)
**Idea:** Normalize undirected pairs `(from_id, to_id)` using `LEAST()` and `GREATEST()` before `GROUP BY`!
```sql
SELECT LEAST(from_id, to_id)    AS person1,
       GREATEST(from_id, to_id) AS person2,
       COUNT(*)                 AS call_count,
       SUM(duration)            AS total_duration
FROM calls
GROUP BY LEAST(from_id, to_id), GREATEST(from_id, to_id);
```

### 20. Bank Account Summary II (`#1587`)
**Idea:** Join users & transactions, filter `HAVING SUM(amount) > 10000`.
```sql
SELECT u.name, SUM(t.amount) AS balance
FROM users u
JOIN transactions t ON u.account = t.account
GROUP BY u.account, u.name
HAVING SUM(t.amount) > 10000;
```$md$,
        'Core',
        'To Revise',
        'important-50,advanced-sql-50,aggregates,case,pivoting',
        230
    ),

    -- 5. Questions 21–25: Sorting, Grouping & Multi-Month HAVING
    (
        'SQL & Databases',
        'interview',
        'Important 50 SQL (21–25): Duplicate Emails, Cooperations, Order Frequency & Friendly Movies',
        'LC #182, #1050, #1511, #1693, #1495 — HAVING filters, multi-month spending checks & COUNT(DISTINCT).',
        $md$### 21. Duplicate Emails (`#182`)
**Idea:** Classic `GROUP BY email HAVING COUNT(*) > 1`.
```sql
SELECT email
FROM person
GROUP BY email
HAVING COUNT(*) > 1;
```

### 22. Actors and Directors Who Cooperated At Least Three Times (`#1050`)
**Idea:** Group by composite pair `(actor_id, director_id)` and filter `HAVING COUNT(*) >= 3`.
```sql
SELECT actor_id, director_id
FROM actordirector
GROUP BY actor_id, director_id
HAVING COUNT(*) >= 3;
```

### 23. Customer Order Frequency (`#1511`)
**Idea:** Conditional sums inside `HAVING` to verify >= $100 spent in **both** June 2020 and July 2020.
```sql
SELECT c.customer_id, c.name
FROM customers c
JOIN orders o  ON c.customer_id = o.customer_id
JOIN product p ON o.product_id  = p.product_id
WHERE o.order_date >= DATE '2020-06-01' AND o.order_date < DATE '2020-08-01'
GROUP BY c.customer_id, c.name
HAVING SUM(CASE WHEN EXTRACT(MONTH FROM o.order_date) = 6 THEN o.quantity * p.price ELSE 0 END) >= 100
   AND SUM(CASE WHEN EXTRACT(MONTH FROM o.order_date) = 7 THEN o.quantity * p.price ELSE 0 END) >= 100;
```

### 24. Daily Leads and Partners (`#1693`)
**Idea:** Multiple `COUNT(DISTINCT col)` aggregations grouped by `(date_id, make_name)`.
```sql
SELECT date_id, make_name,
       COUNT(DISTINCT lead_id)    AS unique_leads,
       COUNT(DISTINCT partner_id) AS unique_partners
FROM dailysales
GROUP BY date_id, make_name;
```

### 25. Friendly Movies Streamed Last Month (`#1495`)
**Idea:** `DISTINCT title` joining TVProgram and Content for kids-friendly movies in June 2020.
```sql
SELECT DISTINCT c.title
FROM tvprogram t
JOIN content c ON t.content_id = c.content_id
WHERE c.kids_content = 'Y'
  AND c.content_type = 'Movies'
  AND t.program_date >= TIMESTAMP '2020-06-01'
  AND t.program_date <  TIMESTAMP '2020-07-01';
```$md$,
        'Core',
        'To Revise',
        'important-50,advanced-sql-50,aggregates,sql-basics',
        240
    ),

    -- 6. Questions 26–30: Unpivoting, Self-Joins & Full Outer Anti-Join
    (
        'SQL & Databases',
        'interview',
        'Important 50 SQL (26–30): Safe Countries, Consecutive Seats, Unpivot, Shortest Distance & Missing Info',
        'LC #1501, #603, #1795, #613, #1965 — String prefix joins, consecutive neighbors, UNION ALL unpivot & FULL OUTER JOIN.',
        $md$### 26. Countries You Can Safely Invest In (`#1501`)
**Idea:** Join `person` to `country` via `LEFT(phone_number, 3)`, stack caller+callee durations, compare country `AVG` vs global `AVG`.
```sql
SELECT co.name AS country
FROM person p
JOIN country co ON LEFT(p.phone_number, 3) = co.country_code
JOIN calls ca   ON p.id IN (ca.caller_id, ca.callee_id)
GROUP BY co.name
HAVING AVG(ca.duration) > (SELECT AVG(duration) FROM calls);
```

### 27. Consecutive Available Seats (`#603`)
**Idea:** Check `free = 1` AND either `LAG(free)` or `LEAD(free)` equals `1` (cleaner than self-join!).
```sql
WITH neighbors AS (
    SELECT seat_id, free,
           LAG(free)  OVER (ORDER BY seat_id) AS prev_free,
           LEAD(free) OVER (ORDER BY seat_id) AS next_free
    FROM cinema
)
SELECT seat_id
FROM neighbors
WHERE free = 1 AND (prev_free = 1 OR next_free = 1)
ORDER BY seat_id;
```

### 28. Rearrange Products Table — Unpivot (`#1795`)
**Idea:** Classic **Columns-to-Rows Unpivot** using `UNION ALL` filtering out `NULL` prices.
```sql
SELECT product_id, 'store1' AS store, store1 AS price FROM products WHERE store1 IS NOT NULL
UNION ALL
SELECT product_id, 'store2' AS store, store2 AS price FROM products WHERE store2 IS NOT NULL
UNION ALL
SELECT product_id, 'store3' AS store, store3 AS price FROM products WHERE store3 IS NOT NULL;
```

### 29. Shortest Distance in a Line (`#613`)
**Idea:** Sort points and compare adjacent elements with `LAG(x)` in `O(N log N)` instead of `O(N^2)` self-join!
```sql
WITH diffs AS (
    SELECT x - LAG(x) OVER (ORDER BY x) AS dist FROM point
)
SELECT MIN(dist) AS shortest FROM diffs WHERE dist IS NOT NULL;
```

### 30. Employees With Missing Information (`#1965`)
**Idea:** **Full Anti-Join** finding IDs present in `employees` OR `salaries`, but not both.
```sql
SELECT COALESCE(e.employee_id, s.employee_id) AS employee_id
FROM employees e
FULL OUTER JOIN salaries s ON e.employee_id = s.employee_id
WHERE e.name IS NULL OR s.salary IS NULL
ORDER BY employee_id;
```$md$,
        'Intermediate',
        'To Revise',
        'important-50,advanced-sql-50,joins,pivoting,window-functions',
        250
    ),

    -- 7. Questions 31–35: Trees, Running Sums, Interval Overlaps & Grand Slams
    (
        'SQL & Databases',
        'interview',
        'Important 50 SQL (31–35): Page Recs, Tree Node, Cumulative Plays, Grand Slams & Overlapping Logins',
        'LC #1264, #608, #534, #1783, #1747 — Friendship graphs, Tree classification, Running SUM & Interval Overlap.',
        $md$### 31. Page Recommendations (`#1264`)
**Idea:** Find all friends of user `1` (bidirectional), collect their liked pages, exclude pages user `1` already likes.
```sql
WITH friends AS (
    SELECT user2_id AS fid FROM friendship WHERE user1_id = 1
    UNION
    SELECT user1_id AS fid FROM friendship WHERE user2_id = 1
)
SELECT DISTINCT l.page_id AS recommended_page
FROM likes l
JOIN friends f ON l.user_id = f.fid
WHERE l.page_id NOT IN (SELECT page_id FROM likes WHERE user_id = 1);
```

### 32. Tree Node (`#608`)
**Idea:** Root has `p_id IS NULL`; Inner appears as someone else's `p_id`; everyone else is Leaf.
```sql
SELECT id,
       CASE
           WHEN p_id IS NULL THEN 'Root'
           WHEN id IN (SELECT DISTINCT p_id FROM tree WHERE p_id IS NOT NULL) THEN 'Inner'
           ELSE 'Leaf'
       END AS type
FROM tree;
```

### 33. Game Play Analysis III (`#534`)
**Idea:** Cumulative running sum per player ordered by `event_date`.
```sql
SELECT player_id, event_date,
       SUM(games_played) OVER (PARTITION BY player_id ORDER BY event_date) AS games_played_so_far
FROM activity;
```

### 34. Grand Slam Titles (`#1783`)
**Idea:** Unpivot the 4 tournament winner columns with `UNION ALL`, count wins per player.
```sql
WITH wins AS (
    SELECT wimbledon AS pid FROM championships UNION ALL
    SELECT fr_open   FROM championships UNION ALL
    SELECT us_open   FROM championships UNION ALL
    SELECT au_open   FROM championships
)
SELECT p.player_id, p.player_name, COUNT(*) AS grand_slams_count
FROM players p
JOIN wins w ON p.player_id = w.pid
GROUP BY p.player_id, p.player_name;
```

### 35. Leetflex Banned Accounts (`#1747`)
**Idea:** **Interval Overlap pattern** — two intervals `[A, B]` and `[C, D]` overlap iff `A <= D AND C <= B` with different IP addresses!
```sql
SELECT DISTINCT a.account_id
FROM loginfo a
JOIN loginfo b
  ON a.account_id = b.account_id
 AND a.ip_address <> b.ip_address
 AND a.login <= b.logout
 AND b.login <= a.logout;
```$md$,
        'Intermediate',
        'To Revise',
        'important-50,advanced-sql-50,tree-node,window-functions,joins',
        260
    ),

    -- 8. Questions 36–40: Window Partition Stats & Top-1 Per Group
    (
        'SQL & Databases',
        'interview',
        'Important 50 SQL (36–40): Invalid Depts, Team Size, First Device, Dept Top Salary & Recent Product Orders',
        'LC #1350, #1303, #512, #184, #1549 — Anti-join, COUNT OVER, DENSE_RANK/RANK for ties per partition.',
        $md$### 36. Students With Invalid Departments (`#1350`)
**Idea:** Anti-join students whose `department_id` no longer exists in `departments`.
```sql
SELECT s.id, s.name
FROM students s
LEFT JOIN departments d ON s.department_id = d.id
WHERE d.id IS NULL;
```

### 37. Find the Team Size (`#1303`)
**Idea:** Window `COUNT(*) OVER (PARTITION BY team_id)` avoids a self-join completely!
```sql
SELECT employee_id, COUNT(*) OVER (PARTITION BY team_id) AS team_size
FROM employee;
```

### 38. Game Play Analysis II (`#512`)
**Idea:** First `device_id` logged in per player using `ROW_NUMBER() OVER (PARTITION BY player_id ORDER BY event_date)`.
```sql
WITH ranked AS (
    SELECT player_id, device_id,
           ROW_NUMBER() OVER (PARTITION BY player_id ORDER BY event_date ASC) AS rn
    FROM activity
)
SELECT player_id, device_id FROM ranked WHERE rn = 1;
```

### 39. Department Highest Salary (`#184`)
**Idea:** Use `DENSE_RANK()` (not `ROW_NUMBER()`) so **tied** highest earners in a department are all returned!
```sql
WITH ranked AS (
    SELECT d.name AS department, e.name AS employee, e.salary,
           DENSE_RANK() OVER (PARTITION BY e.departmentId ORDER BY e.salary DESC) AS rnk
    FROM employee e
    JOIN department d ON e.departmentId = d.id
)
SELECT department, employee, salary FROM ranked WHERE rnk = 1;
```

### 40. The Most Recent Orders for Each Product (`#1549`)
**Idea:** `RANK()` partitioned by `product_id` ordered by `order_date DESC` keeps all tied latest orders.
```sql
WITH ranked AS (
    SELECT p.product_name, p.product_id, o.order_id, o.order_date,
           RANK() OVER (PARTITION BY p.product_id ORDER BY o.order_date DESC) AS rnk
    FROM orders o
    JOIN products p ON o.product_id = p.product_id
)
SELECT product_name, product_id, order_id, order_date
FROM ranked
WHERE rnk = 1
ORDER BY product_name, product_id, order_id;
```$md$,
        'Intermediate',
        'To Revise',
        'important-50,advanced-sql-50,window-functions,dense-rank,anti-join',
        270
    ),

    -- 9. Questions 41–45: Top-K Windows, Continuous Ranges & Most Frequent Item
    (
        'SQL & Databases',
        'interview',
        'Important 50 SQL (41–45): Recent 3 Orders, Daily Max Tx, Senior Employees, Continuous Ranges & Top Product',
        'LC #1532, #1831, #1077, #1285, #1596 — Top-K per group, Gaps & Islands ranges, and Frequency Ranking.',
        $md$### 41. The Most Recent Three Orders (`#1532`)
**Idea:** `ROW_NUMBER()` per `customer_id` ordered by `order_date DESC`, keeping `rn <= 3`.
```sql
WITH ranked AS (
    SELECT c.name AS customer_name, c.customer_id, o.order_id, o.order_date,
           ROW_NUMBER() OVER (PARTITION BY c.customer_id ORDER BY o.order_date DESC) AS rn
    FROM customers c
    JOIN orders o ON c.customer_id = o.customer_id
)
SELECT customer_name, customer_id, order_id, order_date
FROM ranked
WHERE rn <= 3
ORDER BY customer_name, customer_id, order_date DESC;
```

### 42. Maximum Transaction Each Day (`#1831`)
**Idea:** `RANK()` partitioned by `day::date` ordered by `amount DESC` keeps ties for daily max.
```sql
WITH ranked AS (
    SELECT transaction_id,
           RANK() OVER (PARTITION BY day::date ORDER BY amount DESC) AS rnk
    FROM transactions
)
SELECT transaction_id FROM ranked WHERE rnk = 1 ORDER BY transaction_id;
```

### 43. Project Employees III (`#1077`)
**Idea:** Most experienced employee(s) per project via `DENSE_RANK() OVER (PARTITION BY project_id ORDER BY experience_years DESC)`.
```sql
WITH ranked AS (
    SELECT p.project_id, p.employee_id,
           DENSE_RANK() OVER (PARTITION BY p.project_id ORDER BY e.experience_years DESC) AS rnk
    FROM project p
    JOIN employee e ON p.employee_id = e.employee_id
)
SELECT project_id, employee_id FROM ranked WHERE rnk = 1;
```

### 44. Find the Start and End Number of Continuous Ranges (`#1285`)
**Idea:** Classic **Gaps & Islands** — consecutive `log_id` values have identical `log_id - ROW_NUMBER()`!
```sql
WITH islands AS (
    SELECT log_id, log_id - ROW_NUMBER() OVER (ORDER BY log_id) AS grp
    FROM logs
)
SELECT MIN(log_id) AS start_id, MAX(log_id) AS end_id
FROM islands
GROUP BY grp
ORDER BY start_id;
```

### 45. The Most Frequently Ordered Products for Each Customer (`#1596`)
**Idea:** First `GROUP BY (customer_id, product_id)` to get frequency, then `RANK()` per customer!
```sql
WITH freq AS (
    SELECT customer_id, product_id, COUNT(*) AS cnt,
           RANK() OVER (PARTITION BY customer_id ORDER BY COUNT(*) DESC) AS rnk
    FROM orders
    GROUP BY customer_id, product_id
)
SELECT f.customer_id, f.product_id, p.product_name
FROM freq f
JOIN products p ON f.product_id = p.product_id
WHERE f.rnk = 1;
```$md$,
        'Senior',
        'To Revise',
        'important-50,advanced-sql-50,window-functions,gaps-and-islands,top-n',
        280
    ),

    -- 10. Questions 46–50: Hard Window Functions, Recursive CTEs & Contiguous Dates
    (
        'SQL & Databases',
        'interview',
        'Important 50 SQL (46–50): Biggest Visit Window, Manager Hierarchy, Quiet Students, Missing Subtasks & Contiguous Dates',
        'LC #1709, #1270, #1412, #1767, #1225 — LEAD with default, Recursive CTEs, Min/Max exclusion & Hard Gaps & Islands.',
        $md$### 46. Biggest Window Between Visits (`#1709`)
**Idea:** `LEAD(visit_date, 1, DATE '2021-01-01')` cleanly supplies the default end date for each user's last visit!
```sql
WITH windows AS (
    SELECT user_id,
           LEAD(visit_date, 1, DATE '2021-01-01') OVER (PARTITION BY user_id ORDER BY visit_date) - visit_date AS gap
    FROM uservisits
)
SELECT user_id, MAX(gap) AS biggest_window
FROM windows
GROUP BY user_id
ORDER BY user_id;
```

### 47. All People Report to the Given Manager (`#1270`)
**Idea:** **Recursive CTE** starting from CEO (`employee_id = 1`), bounded by `depth <= 3` (handles any hierarchy depth!).
```sql
WITH RECURSIVE reports AS (
    SELECT employee_id, 1 AS depth
    FROM employees
    WHERE manager_id = 1 AND employee_id <> 1
    UNION ALL
    SELECT e.employee_id, r.depth + 1
    FROM employees e
    JOIN reports r ON e.manager_id = r.employee_id
    WHERE r.depth < 3
)
SELECT DISTINCT employee_id FROM reports;
```

### 48. Find the Quiet Students in All Exams (`#1412`)
**Idea:** Mark any student who hit `MIN(score)` or `MAX(score)` in *any* exam using window functions, then exclude them!
```sql
WITH exam_bounds AS (
    SELECT student_id, score,
           MIN(score) OVER (PARTITION BY exam_id) AS lo,
           MAX(score) OVER (PARTITION BY exam_id) AS hi
    FROM exam
)
SELECT s.student_id, s.student_name
FROM student s
JOIN exam_bounds b ON s.student_id = b.student_id
GROUP BY s.student_id, s.student_name
HAVING SUM(CASE WHEN b.score = b.lo OR b.score = b.hi THEN 1 ELSE 0 END) = 0
ORDER BY s.student_id;
```

### 49. Find the Subtasks That Did Not Execute (`#1767`)
**Idea:** Generate all `(task_id, 1..subtasks_count)` pairs with a **Recursive CTE** (or Postgres `generate_series`), then **Left Anti-Join** against `executed`!
```sql
WITH RECURSIVE all_subtasks AS (
    SELECT task_id, 1 AS subtask_id, subtasks_count FROM tasks
    UNION ALL
    SELECT task_id, subtask_id + 1, subtasks_count
    FROM all_subtasks
    WHERE subtask_id < subtasks_count
)
SELECT a.task_id, a.subtask_id
FROM all_subtasks a
LEFT JOIN executed e ON a.task_id = e.task_id AND a.subtask_id = e.subtask_id
WHERE e.subtask_id IS NULL;
```

### 50. Report Contiguous Dates (`#1225`)
**Idea:** Combine `failed` + `succeeded` for 2019, then apply **Date Gaps & Islands**: `dt - (ROW_NUMBER() OVER (PARTITION BY state ORDER BY dt) * INTERVAL '1 day')`!
```sql
WITH combined AS (
    SELECT fail_date AS dt, 'failed'    AS period_state FROM failed    WHERE fail_date BETWEEN DATE '2019-01-01' AND DATE '2019-12-31'
    UNION ALL
    SELECT success_date,    'succeeded'                 FROM succeeded WHERE success_date BETWEEN DATE '2019-01-01' AND DATE '2019-12-31'
),
islands AS (
    SELECT period_state, dt,
           dt - (ROW_NUMBER() OVER (PARTITION BY period_state ORDER BY dt) * INTERVAL '1 day') AS grp
    FROM combined
)
SELECT period_state, MIN(dt) AS start_date, MAX(dt) AS end_date
FROM islands
GROUP BY period_state, grp
ORDER BY start_date;
```$md$,
        'Senior',
        'To Revise',
        'important-50,advanced-sql-50,recursive-cte,gaps-and-islands,window-functions',
        290
    )
)
INSERT INTO study_note (topic, kind, title, summary, content, difficulty, status, tags, sort_order)
SELECT q.topic, q.kind, q.title, q.summary, q.content, q.difficulty, q.status, q.tags, q.sort_order
FROM important_50 q
WHERE NOT EXISTS (
    SELECT 1 FROM study_note existing
    WHERE existing.topic = q.topic AND existing.title = q.title
);
