CREATE TABLE journal_entry (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    entry_date date NOT NULL DEFAULT CURRENT_DATE,
    title text NOT NULL,
    mood text NOT NULL DEFAULT 'Steady',
    category text NOT NULL DEFAULT 'Daily Log',
    highlights text NOT NULL DEFAULT '',
    body text NOT NULL,
    next_focus text NOT NULL DEFAULT '',
    tags text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX journal_entry_date_idx ON journal_entry (entry_date DESC, id DESC);

CREATE TABLE study_note (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    topic text NOT NULL,
    kind text NOT NULL DEFAULT 'concept' CHECK (kind IN ('concept', 'interview', 'cheatsheet')),
    title text NOT NULL,
    summary text NOT NULL DEFAULT '',
    content text NOT NULL,
    difficulty text NOT NULL DEFAULT 'Core' CHECK (difficulty IN ('Core', 'Intermediate', 'Senior')),
    status text NOT NULL DEFAULT 'To Revise' CHECK (status IN ('To Revise', 'Reviewing', 'Mastered')),
    tags text NOT NULL DEFAULT '',
    sort_order integer NOT NULL DEFAULT 100,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX study_note_topic_idx ON study_note (topic, kind, sort_order ASC, id DESC);

-- Starter Journal Entry (Owner-only private)
INSERT INTO journal_entry (entry_date, title, mood, category, highlights, body, next_focus, tags)
VALUES (
    CURRENT_DATE,
    'Kickoff: Daily Engineering & Life Journal',
    'Deep Focus',
    'Daily Log',
    'Launched private Journal and Topic-Wise Study Hub inside TheLifeLibrary',
    E'Use this space for fast, honest daily reflections — engineering wins, debugging lessons, interview prep notes, and personal check-ins.\n\n- **What I learned today:** Keeping study topics and daily logs in one PostgreSQL-backed workspace removes context switching.\n- **Energy check:** Clear focus when breaking work into 30–45 minute blocks.',
    'Review System Design caching trade-offs and solve 2 medium graph problems.',
    'kickoff,reflection,engineering'
);

-- =========================================================================
-- SEEDED STUDY HUB CONTENT: SYSTEM DESIGN
-- =========================================================================
INSERT INTO study_note (topic, kind, title, summary, content, difficulty, status, tags, sort_order) VALUES
(
    'System Design',
    'concept',
    'Scalability Pillars: Load Balancing, Caching, Replication & Sharding',
    'Core building blocks to scale from 100 RPS to 100k+ RPS cleanly.',
    E'### 1. Load Balancing (L4 vs L7)\n- **L4 (TCP/UDP):** Routes by IP/port without inspecting HTTP payloads — ultra-fast, lower memory.\n- **L7 (HTTP/HTTPS):** Inspects paths, headers, and cookies — enables `/api/*` routing, TLS termination, and sticky sessions.\n- **Algorithms:** Round Robin, Weighted Round Robin, Least Connections (best when request durations vary), Consistent Hashing (best for cache affinity).\n\n### 2. Caching Strategies\n- **Cache-Aside (Lazy Loading):** App checks Redis → on miss, reads DB and populates cache. Resilient to cache failure, slight cold-miss latency.\n- **Write-Through:** App writes to cache and DB synchronously. Strong read consistency, higher write latency.\n- **Write-Back (Write-Behind):** App writes to cache; async worker flushes to DB. Very fast writes, risk of data loss on crash.\n- **Pitfalls to always mention:** Cache Stampede (fix with single-flight mutex / jittered TTL), Cache Penetration (fix with Bloom Filter or caching empty sentinel), Hot Key (fix with local in-process L1 cache or key salting).\n\n### 3. Database Scaling\n- **Read Replicas:** Scales read-heavy workloads; handle replication lag via read-your-own-writes routing to primary for the author.\n- **Horizontal Sharding:** Partition by `user_id` or `tenant_id` using **Consistent Hashing with Virtual Nodes** to minimize key movement when adding shards.',
    'Core',
    'Reviewing',
    'scalability,caching,load-balancer,sharding',
    10
),
(
    'System Design',
    'concept',
    'CAP Theorem, PACELC & Consistency Models',
    'How distributed systems trade consistency, availability, and latency under network partitions.',
    E'- **CAP Theorem:** Under a **Network Partition (P)**, a distributed store must choose between **Consistency (C)** (reject writes/reads to avoid stale data, e.g. Raft/etcd/PostgreSQL sync) or **Availability (A)** (serve possibly stale data, e.g. Dynamo/Cassandra).\n- **PACELC (More Realistic):** Even when there is *no* partition (E), you still trade **Latency (L)** vs **Consistency (C)** because synchronous cross-AZ replication adds RTT.\n- **Consistency Spectrum:**\n  - **Strong / Linearizable:** Every read sees the latest completed write (payments, inventory locks).\n  - **Causal / Read-Your-Own-Writes:** You always see your own edits immediately (social posts, profile updates).\n  - **Eventual:** Replicas converge asynchronously (view counts, feeds, analytics).',
    'Core',
    'To Revise',
    'cap,pacelc,consistency,distributed-systems',
    20
),
(
    'System Design',
    'cheatsheet',
    'Back-of-the-Envelope Latency & Capacity Cheat Sheet',
    'Key latency numbers and QPS/storage formulas to quote fluently in interviews.',
    E'### Latency Numbers Every Engineer Should Know\n- L1 cache reference: **~1 ns**\n- Main memory (RAM) reference: **~100 ns**\n- Redis / local network round-trip: **~0.5 ms**\n- SSD random read: **~0.1 ms**\n- Same-region DB query (indexed): **1–5 ms**\n- Cross-region network RTT (US ↔ India): **150–250 ms**\n\n### Quick Capacity Formulas\n- **Seconds per day:** `86,400 ≈ 10^5` (makes mental math instant!)\n- **Average QPS:** `(DAU × requests_per_user) / 10^5`\n- **Peak QPS:** `2× to 3× Average QPS`\n- **Storage over 5 years:** `daily_writes × avg_row_bytes × 365 × 5`\n\n### Rule-of-Thumb Single-Node Throughput\n- Single PostgreSQL instance: **~2k–5k write QPS**, **10k–30k indexed read QPS**\n- Single Redis node: **~80k–100k ops/sec**\n- Single Kafka broker: **~100k+ messages/sec** (sequential disk I/O)',
    'Core',
    'Reviewing',
    'estimation,latency,qps,capacity',
    30
),
(
    'System Design',
    'interview',
    'Design a Distributed Rate Limiter (e.g., 100 req/min per API key)',
    'Compare Token Bucket, Sliding Window Log/Counter, Redis Lua atomicity, and failure modes.',
    E'### Recommended Approach\n1. **Placement:** API Gateway / Edge filter (before hitting business microservices) to shed abusive traffic early.\n2. **Algorithm Choice:**\n   - **Token Bucket:** Best default — allows short bursts while enforcing steady average rate (`O(1)` memory per key).\n   - **Sliding Window Counter:** Smooths boundary burst issues of Fixed Window using weighted overlap of current + previous minute.\n3. **Distributed State (Redis + Lua):**\n   - Run check-and-decrement inside a **single Redis Lua script** (atomic, eliminates read-modify-write race conditions across multiple gateway instances).\n4. **HTTP Response Contract:**\n   - Return `429 Too Many Requests` with headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `Retry-After`.\n5. **Failure Mode & Trade-offs:**\n   - Decide **fail-open** (allow traffic if Redis is down so checkout stays up) vs **fail-closed** (block on auth/login endpoints to prevent brute-force).\n   - For ultra-high QPS, combine local in-memory batching (syncing token batches to Redis every 50–100ms).',
    'Intermediate',
    'Reviewing',
    'rate-limiter,redis,lua,gateway',
    40
),
(
    'System Design',
    'interview',
    'How do you handle Hot Partitions / the Celebrity Problem?',
    'Prevent a single viral user or shard from melting one cache/DB node.',
    E'### Why It Happens\nWhen sharding by `user_id` or `post_id`, one celebrity with 50M followers sends disproportionate traffic to a single shard or Redis key.\n\n### Production Mitigations\n1. **Hybrid Fan-Out (Feeds):**\n   - Normal users: **Fan-out on write** (pre-compute follower timelines).\n   - Celebrities (>100k followers): **Fan-out on read** (merge celebrity posts at read time instead of writing 50M rows).\n2. **Key Salting / Read Replicas for Hot Keys:**\n   - Append a random suffix `0..K-1` (`hot_post:123#0` .. `hot_post:123#9`) to spread reads across `K` Redis shards, or serve hot keys from **local L1 in-process cache** (Caffeine) with a short 2–5s TTL.\n3. **Request Coalescing (Single-Flight):**\n   - Collapse 1,000 simultaneous cache misses for the same key into **1 DB query** and share the result with all waiting callers.',
    'Senior',
    'To Revise',
    'hot-key,sharding,fan-out,caching',
    50
),

-- =========================================================================
-- SEEDED STUDY HUB CONTENT: REST API
-- =========================================================================
(
    'REST API',
    'concept',
    'REST Design Principles, Idempotency & Resource Modeling',
    'Clean URI nouns, HTTP method semantics, safe retries, and Idempotency-Key patterns.',
    E'### 1. Resource-Oriented URLs\n- Use **plural nouns**, never verbs: `GET /api/v1/orders/42`, `POST /api/v1/orders`, `DELETE /api/v1/orders/42`.\n- Model sub-resources cleanly: `POST /api/v1/books/{id}/sessions`.\n- Keep query params for filtering, sorting, and pagination: `GET /api/v1/notes?topic=SQL&limit=20&cursor=eyJpZCI6MTB9`.\n\n### 2. Safety & Idempotency Matrix\n- **Safe (no side effects):** `GET`, `HEAD`, `OPTIONS`.\n- **Idempotent (calling N times = calling once):** `GET`, `PUT`, `DELETE`.\n- **Non-idempotent by default:** `POST` (each retry can create a duplicate resource unless guarded by an **`Idempotency-Key`** header).\n\n### 3. Consistent Error Format (RFC 7807 Problem Details)\n```json\n{\n  "type": "https://api.example.com/errors/validation",\n  "title": "Invalid request payload",\n  "status": 400,\n  "errors": [{ "field": "quantum", "message": "Must be a positive integer" }]\n}\n```',
    'Core',
    'Reviewing',
    'rest,idempotency,http,api-design',
    10
),
(
    'REST API',
    'concept',
    'Pagination (Cursor vs Offset), Versioning & Caching Headers',
    'Why keyset/cursor pagination beats OFFSET at scale and how ETag cuts bandwidth.',
    E'### Pagination\n- **Offset (`?page=50&size=20`):** Simple, supports random page jumps, **but** degrades linearly (`O(offset)`) as Postgres scans & discards rows and produces duplicate/skipped items when new rows are inserted.\n- **Cursor / Keyset (`WHERE (created_at, id) < (:ts, :id) LIMIT 20`):** Constant **`O(1)`** indexed seek at any depth and stable under concurrent inserts. Standard for feeds and infinite scroll.\n\n### Versioning Strategies\n- **URI Path (`/api/v1/...`):** Most explicit, cache-friendly, easiest to route at API Gateway (preferred in Spring Boot services).\n- **Header / Content Negotiation (`Accept: application/vnd.app.v2+json`):** Pure REST, harder to test in browsers.\n\n### Conditional Requests & Optimistic Concurrency\n- Return `ETag: "v3"` on `GET`; clients send `If-None-Match: "v3"` → server returns `304 Not Modified` (saves payload bandwidth).\n- On writes, send `If-Match` or `expectedVersion` → server returns **`409 Conflict`** or **`412 Precondition Failed`** if stale.',
    'Intermediate',
    'To Revise',
    'pagination,cursor,etag,versioning',
    20
),
(
    'REST API',
    'cheatsheet',
    'HTTP Status Codes & Method Cheat Sheet',
    'Quick lookup of exact HTTP status codes interviewers expect you to return.',
    E'### 2xx — Success\n- **`200 OK`**: Standard GET/PUT response with body.\n- **`201 Created`**: POST created a new resource (include `Location` header).\n- **`202 Accepted`**: Accepted for async background processing (e.g., report generation).\n- **`204 No Content`**: Success with empty body (typical for `DELETE`).\n\n### 4xx — Client Errors\n- **`400 Bad Request`**: Malformed JSON or failed field validation.\n- **`401 Unauthorized`**: Missing or expired authentication (not logged in / invalid JWT).\n- **`403 Forbidden`**: Authenticated, **but lacks permission** (e.g., visitor calling `/api/owner/**`).\n- **`404 Not Found`**: Resource does not exist (or hidden private draft).\n- **`409 Conflict`**: Duplicate unique slug or optimistic-locking version mismatch.\n- **`429 Too Many Requests`**: Rate limit exceeded (`Retry-After`).\n\n### 5xx — Server Errors\n- **`500 Internal Server Error`**: Unhandled server exception.\n- **`502 Bad Gateway` / `503 Service Unavailable`**: Upstream API crashed, overloaded, or waking up.\n- **`504 Gateway Timeout`**: Upstream took too long to respond.',
    'Core',
    'Mastered',
    'http-status,cheatsheet,rest',
    30
),
(
    'REST API',
    'interview',
    'PUT vs PATCH vs POST — and how do you prevent duplicate payments on retries?',
    'Classic backend Spring Boot interview question on idempotency and retry safety.',
    E'### PUT vs PATCH vs POST\n- **`POST`**: Creates a new subordinate resource (server assigns ID); **not idempotent**.\n- **`PUT`**: Replaces the entire target resource at a known URI; **idempotent**.\n- **`PATCH`**: Partially updates specific fields of a resource.\n\n### Preventing Duplicate Charges on Retried `POST /payments`\n1. Client generates a UUID **`Idempotency-Key`** per checkout attempt and sends it in the HTTP header.\n2. Backend stores `(idempotency_key, user_id, request_hash, response_status, response_body)` with a **UNIQUE constraint** in PostgreSQL (or Redis + DB).\n3. Inside a DB transaction:\n   - If key is new → insert `IN_PROGRESS` lock row, execute charge, persist final response, return `201`.\n   - If key already exists with same payload hash → return the **saved original response** without charging again.\n   - If key exists with a *different* payload hash → return **`422` / `409`**.\n4. Expire old keys after 24–72 hours via TTL/cleanup job.',
    'Intermediate',
    'Reviewing',
    'idempotency-key,payments,put-vs-patch,retries',
    40
),
(
    'REST API',
    'interview',
    'REST vs GraphQL vs gRPC — when should you pick each?',
    'Architectural trade-offs for public APIs, mobile clients, and internal microservices.',
    E'- **REST (HTTP + JSON):**\n  - **Best for:** Public APIs, CRUD web apps, browser/CDN HTTP caching, broad tooling support.\n  - **Trade-off:** Can over-fetch or require multiple round trips for deeply nested mobile views.\n- **GraphQL:**\n  - **Best for:** Complex client-driven UIs (mobile + web needing different field subsets from one graph).\n  - **Trade-off:** Harder HTTP caching, N+1 resolver risk (needs DataLoader), query-depth/cost protection required.\n- **gRPC (HTTP/2 + Protobuf):**\n  - **Best for:** Low-latency internal **service-to-service** communication, strict typed contracts, bidirectional streaming.\n  - **Trade-off:** Binary payloads aren''t human-readable; browsers need gRPC-Web proxy.',
    'Intermediate',
    'To Revise',
    'rest,graphql,grpc,architecture',
    50
),

-- =========================================================================
-- SEEDED STUDY HUB CONTENT: SQL & DATABASES
-- =========================================================================
(
    'SQL & Databases',
    'concept',
    'Indexing Internals: B-Tree, Composite Leftmost Prefix & Covering Indexes',
    'How PostgreSQL B-Tree indexes work and why column order decides whether an index is used.',
    E'### 1. B-Tree Index Basics\n- Default index in PostgreSQL/MySQL (`O(log N)` lookup, supports `=`, `<`, `<=`, `>`, `>=`, `BETWEEN`, `ORDER BY`, and prefix `LIKE ''abc%''`).\n- **GIN Index:** Best for full-text search (`tsvector`), JSONB containment (`@>`), and array lookups.\n\n### 2. Composite Index — Leftmost Prefix Rule\nFor `CREATE INDEX idx_orders ON orders (user_id, status, created_at)`: \n- Uses index: `WHERE user_id = 1`, `WHERE user_id = 1 AND status = ''PAID''`, `WHERE user_id = 1 AND status = ''PAID'' ORDER BY created_at DESC`.\n- **Does NOT efficiently use index:** `WHERE status = ''PAID''` alone (skips leftmost column!).\n- **Golden Rule:** Put **equality (`=`) columns first**, **range (`>`, `BETWEEN`) or `ORDER BY` columns last**.\n\n### 3. Covering Index (`INCLUDE`)\n- `CREATE INDEX idx_cover ON orders (user_id) INCLUDE (total_amount);` lets Postgres perform an **Index-Only Scan** without touching the heap table!',
    'Core',
    'Reviewing',
    'indexing,btree,postgresql,performance',
    10
),
(
    'SQL & Databases',
    'concept',
    'ACID, Isolation Levels, MVCC & Read Anomalies',
    'Dirty reads, non-repeatable reads, phantom reads, and how PostgreSQL MVCC handles them.',
    E'### Read Anomalies\n- **Dirty Read:** Reading uncommitted changes from another transaction (impossible in PostgreSQL!).\n- **Non-Repeatable Read:** Reading the same row twice inside one transaction and getting different values because another tx committed an `UPDATE`.\n- **Phantom Read:** Re-running a range query returns newly inserted rows matching the `WHERE` clause.\n\n### Isolation Levels in PostgreSQL\n1. **Read Committed (Default):** Each statement sees data committed *before that statement began*. Fast, prevents dirty reads; can experience non-repeatable reads.\n2. **Repeatable Read (Snapshot Isolation via MVCC):** Entire transaction sees a consistent snapshot from transaction start. Prevents non-repeatable & phantom reads in Postgres; aborts with serialization error on concurrent write-write conflict.\n3. **Serializable (SSI):** Guarantees transactions behave as if run sequentially; highest safety, requires retry loop on `40001` serialization failure.',
    'Core',
    'To Revise',
    'acid,isolation,mvcc,transactions',
    20
),
(
    'SQL & Databases',
    'cheatsheet',
    'Essential SQL Patterns: Window Functions, CTEs & EXPLAIN ANALYZE',
    'Must-know SQL queries that appear in almost every backend coding round.',
    E'### Top-N Per Group with Window Functions\n```sql\nWITH ranked AS (\n  SELECT department, employee_name, salary,\n         DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS rnk\n  FROM employees\n)\nSELECT department, employee_name, salary\nFROM ranked\nWHERE rnk <= 3;\n```\n- `ROW_NUMBER()`: `1, 2, 3, 4` (unique even on ties)\n- `RANK()`: `1, 2, 2, 4` (skips after ties)\n- `DENSE_RANK()`: `1, 2, 2, 3` (no gaps — best for "Nth highest salary"!)\n- `LAG(val) / LEAD(val) OVER (ORDER BY dt)`: Compare with previous/next row (streaks, day-over-day delta).\n\n### Reading `EXPLAIN (ANALYZE, BUFFERS)`\n- Watch for **Seq Scan** on large tables, **high actual rows vs estimated rows** (run `ANALYZE`), **Sort Method: external merge Disk** (increase `work_mem` or add index), and **Nested Loop** multiplying outer × inner scans.',
    'Core',
    'Reviewing',
    'window-functions,cte,explain-analyze,sql',
    30
),
(
    'SQL & Databases',
    'interview',
    'Why might a SQL query still be slow even when an index exists?',
    'Practical query-tuning checklist for PostgreSQL & Oracle/MySQL production debugging.',
    E'### Top 6 Reasons an Index Is Ignored or Still Slow\n1. **Function on indexed column (non-SARGable):** `WHERE LOWER(email) = ''a@b.com''` disables a plain index on `email` — fix with an expression index `CREATE INDEX ON users (LOWER(email))`.\n2. **Leading wildcard:** `LIKE ''%java%''` cannot use B-Tree — use PostgreSQL `pg_trgm` GIN index or `tsvector` full-text search.\n3. **Implicit type cast:** Comparing a `varchar` column to an integer causes a full scan.\n4. **Low selectivity:** Indexing a boolean column (`is_active`) where 80% of rows match — planner rightly chooses Seq Scan because random heap fetches are slower.\n5. **Leftmost prefix violated** on a composite index.\n6. **Stale table statistics or table bloat** — run `ANALYZE` / check autovacuum.',
    'Intermediate',
    'Reviewing',
    'query-tuning,indexes,explain,debugging',
    40
),
(
    'SQL & Databases',
    'interview',
    'Optimistic vs Pessimistic Locking & Fixing the N+1 Query Problem',
    'How to prevent lost updates in Spring Boot + PostgreSQL and eliminate N+1 bottlenecks.',
    E'### 1. Optimistic vs Pessimistic Locking\n- **Optimistic Locking (`version` column):** Read row (`version = 3`), update with `WHERE id = :id AND version = 3 SET version = 4`. If 0 rows updated → return `409 Conflict`. **Best when contention is low** (e.g., Vault note editing across browser tabs).\n- **Pessimistic Locking (`SELECT ... FOR UPDATE` inside `@Transactional`):** Locks the row until commit so concurrent writers queue safely. **Best when contention is high or correctness is strict** (e.g., inventory deduction, atomic book reading session updates).\n\n### 2. N+1 Query Problem\n- **Symptom:** 1 query loads 50 books, then a loop fires 50 separate queries to fetch each book''s chapters (51 round trips!).\n- **Fix:** Batch fetch with `WHERE book_id = ANY(:ids)` (or `JOIN FETCH` / `@EntityGraph` in JPA) to drop 51 queries down to **1–2 queries**.',
    'Intermediate',
    'Mastered',
    'locking,for-update,n-plus-1,concurrency',
    50
);
