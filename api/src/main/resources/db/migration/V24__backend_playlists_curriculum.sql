-- =========================================================================
-- V24: COMPLETE BACKEND ENGINEERING STUDY CURRICULUM (2 YOUTUBE PLAYLISTS)
-- Topic: 'Backend' with two dedicated playlist tabs:
--   • Tab 1 (tag: playlist-1): Backend from First Principles — Sriniously
--     https://www.youtube.com/playlist?list=PLui3EUkuMTPgZcV0QhQrOcwMPcBCcd_Q1
--   • Tab 2 (tag: playlist-2): Backend Engineering — Caleb Curry
--     https://www.youtube.com/playlist?list=PL_c9BZzLwBRIHUNeoywVJXViXGEsk6PDr
-- Written in a student-friendly, first-principles teaching style with ASCII
-- architecture diagrams, real code/SQL examples, trade-offs & interview Q&As.
-- =========================================================================

WITH backend_notes(topic, kind, title, summary, content, difficulty, status, tags, sort_order) AS (
    VALUES
    -- =====================================================================
    -- PLAYLIST 1: BACKEND FROM FIRST PRINCIPLES (SRINIOUSLY)
    -- =====================================================================
    (
        'Backend',
        'concept',
        '01. What Is a Backend & Learning From First Principles (Ep. 1–4)',
        'Mental model of why backends exist, what happens behind every button click, and why first-principles thinking outlasts framework trends.',
        $md$### 1. Why Do We Even Need a Backend?
Think of a restaurant:
- **Frontend (Browser / Mobile App)** = The dining room & menu. Customers see it, click buttons, and place orders—but you **never** let customers walk into the kitchen or open the cash register!
- **Backend (Server + Database)** = The kitchen + vault. It validates orders, enforces rules (do you have enough balance?), protects secrets, talks to external payment/email providers, and stores permanent truth in a database.

```text
+------------------+       HTTPS Request        +------------------------+       SQL / Wire      +------------------+
|  Client / UI     | -------------------------> |    Backend Server      | --------------------> |   PostgreSQL /   |
| (Browser/Mobile) | <------------------------- | Auth • Rules • Logic   | <-------------------- |   Redis / Queue  |
+------------------+    JSON / HTML Response    +------------------------+                       +------------------+
       Untrusted                                     Trusted Boundary                               Source of Truth
```

### 2. Core Responsibilities of Every Backend
1. **Security & Trust Boundary:** Never trust client input—anyone can inspect JS, spoof headers, or send raw `curl` requests.
2. **Persistence & Integrity:** Store shared state safely so 10,000 users see consistent data concurrently.
3. **Business Logic Orchestration:** Enforce invariants (e.g., an order cannot be refunded twice; inventory cannot go negative).
4. **Integration Hub:** Call payment gateways, email APIs, AI models, and background workers using private API keys.

### 3. Why Learn From First Principles (Not Just Framework Syntax)?
- Frameworks change (Express → NestJS → FastAPI → Spring Boot → Go Fiber), but **TCP/HTTP, routing, serialization, auth, transactions, caching, queues, and observability never change**.
- Once you understand *what problem a middleware or ORM solves underneath*, picking up a new language or framework takes days instead of months.$md$,
        'Core',
        'To Revise',
        'playlist-1,sriniously,fundamentals,architecture',
        10
    ),
    (
        'Backend',
        'concept',
        '02. Understanding HTTP From First Principles (Ep. 5)',
        'Anatomy of HTTP requests & responses, TCP/TLS handshakes, persistent connections, headers, and HTTP/1.1 vs HTTP/2 vs HTTP/3.',
        $md$### 1. What Happens Before Your First Byte of HTTP Arrives?
Before your Spring Boot controller ever runs, the network performs a layered handshake:
```text
1. DNS Lookup      : api.example.com  -->  203.0.113.42
2. TCP 3-Way       : SYN  -->  SYN-ACK  -->  ACK   (reliable byte stream)
3. TLS Handshake   : Verify server cert + agree symmetric encryption keys (HTTPS)
4. HTTP Request    : Plaintext (encrypted inside TLS) request sent over socket
```

### 2. Anatomy of an HTTP Message
```http
POST /api/v1/orders?currency=INR HTTP/1.1      <-- Request Line (Method + Target + Version)
Host: api.thelifelibrary.dev                   <-- Headers (Metadata: auth, format, caching)
Content-Type: application/json
Authorization: Bearer eyJhbGciOi...
Idempotency-Key: 9f1c-4a2b

{"bookId": 42, "quantity": 1}                  <-- Body (Payload bytes)
```
Response mirror:
```http
HTTP/1.1 201 Created                           <-- Status Line
Location: /api/v1/orders/7781                  <-- Where the new resource lives
Content-Type: application/json
Cache-Control: no-store

{"orderId": 7781, "status": "CONFIRMED"}
```

### 3. Evolution: HTTP/1.1 → HTTP/2 → HTTP/3
| Version | Transport | Key Upgrade | Bottleneck Solved |
|---|---|---|---|
| **HTTP/1.1** | TCP | `Keep-Alive` connection reuse | Stopped opening a new TCP socket per file, but still suffers **HTTP Head-of-Line (HoL) blocking** (1 request at a time per socket). |
| **HTTP/2** | TCP | Binary framing + **Multiplexing** + HPACK header compression | Multiple parallel streams over **one** TCP connection; still has *TCP-level* HoL blocking if 1 packet drops. |
| **HTTP/3** | QUIC (UDP) | Built-in TLS 1.3 + independent UDP streams | One lost packet only stalls *its own* stream—huge win on flaky mobile networks. |

### 4. Student Takeaway
HTTP is **stateless by design**—the server treats every request as a stranger unless the client proves who it is via a `Cookie` or `Authorization` header.$md$,
        'Core',
        'To Revise',
        'playlist-1,sriniously,http,networking',
        20
    ),
    (
        'Backend',
        'concept',
        '03. Backend Routing: How Requests Find Their Way Home (Ep. 6)',
        'How routers match (HTTP Method + Path) to handler functions using Radix Trees/Tries, path params, query params, and precedence rules.',
        $md$### 1. What Does a Router Actually Do?
When `GET /api/v1/books/42/chapters?limit=10` hits your server, the router inspects **two keys**—the **HTTP Method** (`GET`) and the **Path** (`/api/v1/books/42/chapters`)—and dispatches to the exact controller method.

### 2. Why Naive Regex Loops Are Slow — Enter the Radix Tree (Compressed Trie)
Imagine having 300 routes. Checking 300 regexes linearly is `O(R)` on every single request. Modern routers (Go Chi/Gin, Fastify, Spring PathPatternParser) compile routes into a **Radix Tree (Prefix Trie)** for `O(path length)` lookup:
```text
                     (GET root)
                         |
                      /api/v1/
                     /        \
                 books        projects
                 /   \            \
             /new   /:id        /:slug
                     |
                 /chapters
```

### 3. Path Params vs. Query Params vs. Wildcards
- **Static segment** (`/books/new`) — **highest priority** (matched before dynamic `:id` so `"new"` isn't parsed as a book ID!).
- **Path parameter** (`/books/:id`) — identifies a **specific resource** (required for routing).
- **Query parameter** (`?status=Completed&page=2`) — optional **filtering, sorting, pagination** (does not change which handler runs).
- **Wildcard / Catch-all** (`/static/**`) — lowest priority; serves nested files or fallback 404s.

### 4. Common Beginner Bugs
1. **Route Shadowing:** Defining `/books/:id` before `/books/featured` in naive linear routers causes `"featured"` to trigger a `400 NumberFormatException`!
2. **Method Mismatch Confusion:** Returning `404 Not Found` when the path exists for `GET` but the client sent `DELETE`—the correct HTTP status is **`405 Method Not Allowed`** (with an `Allow: GET` header).$md$,
        'Core',
        'To Revise',
        'playlist-1,sriniously,routing,architecture',
        30
    ),
    (
        'Backend',
        'concept',
        '04. Serialization & Deserialization Deep Dive (Ep. 7)',
        'Converting in-memory objects to/from wire bytes (JSON, Protobuf, MessagePack), DTO boundaries, and classic precision/date pitfalls.',
        $md$### 1. Why Do We Serialize?
A Java `Book` object lives in JVM heap memory as pointers and binary fields—you cannot push RAM pointers over a fiber-optic cable!
- **Serialization (Marshalling):** In-memory object → byte stream / text (`Book` → `'{"id":1,"title":"DDIA"}'`).
- **Deserialization (Unmarshalling):** Incoming wire bytes → strongly typed in-memory object (`Request Body` → `CreateBookRequest`).

```text
Java Record (Heap)  --[Jackson Serialize]-->  UTF-8 JSON Bytes  --[TCP]-->  Browser JS Object
```

### 2. Choosing a Wire Format
| Format | Human Readable? | Payload Size | Speed | Best For |
|---|---|---|---|---|
| **JSON** | Yes | Medium | Fast | Public REST APIs, Browser/Mobile clients |
| **Protobuf (gRPC)** | No (Binary) | Tiny (3–10x smaller) | Blazing | High-throughput internal microservice-to-microservice calls |
| **MessagePack / CBOR** | No (Binary) | Small | Very Fast | Redis cache payloads, WebSockets, IoT |
| **XML** | Verbose | Large | Slower | Legacy banking / SOAP / SAML integrations |

### 3. Production Pitfalls Every Backend Engineer Must Know
1. **Never Serialize Database Entities Directly!** Exposing JPA/DB entities leaks internal columns (`passwordHash`, `isAdmin`) and causes infinite recursion on bidirectional relationships. **Always map to explicit DTOs (`Java record`).**
2. **Money & Precision Loss:** Never serialize money as IEEE-754 `double`/`float` (`0.1 + 0.2 = 0.30000000000000004`). Store **integer minor units (paise/cents)** or `BigDecimal` serialized as a string (`"199.95"`).
3. **64-bit Integer Truncation in JS:** JavaScript `Number` loses precision above `2^53 - 1` (`9007199254740991`). Serialize Snowflake IDs / `long` keys as strings if they exceed 53 bits.
4. **Timezone-Safe Dates:** Always transmit timestamps in **ISO-8601 UTC** (`2026-12-27T09:30:00Z`) and convert to local timezone only at display time.$md$,
        'Core',
        'To Revise',
        'playlist-1,sriniously,serialization,json,protobuf',
        40
    ),
    (
        'Backend',
        'concept',
        '05. Authentication & Authorization From First Principles (Ep. 8)',
        'AuthN vs AuthZ, password hashing (Argon2/bcrypt), Stateful Sessions vs Stateless JWTs, OAuth2/OIDC, and RBAC vs ABAC.',
        $md$### 1. AuthN vs. AuthZ (Never Mix These Up!)
- **Authentication (AuthN — "Who are you?"):** Proving identity via password, passkey, OAuth2/OIDC, or API key. Failure = **`401 Unauthorized`**.
- **Authorization (AuthZ — "What are you allowed to do?"):** Checking permissions/roles/ownership on a resource. Failure = **`403 Forbidden`**.

### 2. Password Storage Rules (Non-Negotiable!)
- **NEVER** store plaintext passwords or fast hashes (`MD5`, `SHA-256`)—a single GPU hashes billions of SHA-256 guesses per second!
- **ALWAYS** use a slow, salted, memory-hard KDF: **Argon2id** (gold standard) or **bcrypt**. Each user gets a unique random salt so identical passwords produce completely different hashes (defeating rainbow tables).

### 3. Stateful Sessions (Cookies) vs. Stateless JWTs
```text
STATEFUL SESSION (HttpOnly Cookie)             STATELESS JWT (Bearer Token)
──────────────────────────────────             ────────────────────────────
1. Login -> Server creates session in Redis    1. Login -> Server signs Header.Payload.Sig
2. Browser stores sessionId in HttpOnly cookie 2. Client sends Authorization: Bearer <jwt>
3. Instant revocation (delete from Redis!)     3. Zero DB lookup to verify signature
4. Needs CSRF protection (SameSite=Lax + CSRF) 4. Hard to revoke early (keep short TTL: 15m
                                                  + Rotate Refresh Tokens!)
```
- **Pro Tip (BFF Pattern — used in TheLifeLibrary!):** Never store JWTs in `localStorage` (vulnerable to XSS). Keep tokens server-side behind an **`HttpOnly`, `Secure`, `SameSite=Lax`** first-party session cookie!

### 4. Authorization Models
- **RBAC (Role-Based):** Permissions assigned to roles (`ADMIN`, `EDITOR`, `VIEWER`). Simple and clean for 90% of apps.
- **ABAC (Attribute-Based):** Dynamic rules evaluating user + resource + environment (e.g., *"Allow if `user.dept == doc.dept` AND `doc.status != 'ARCHIVED'`"*).
- **IDOR Prevention (Critical!):** Always check resource ownership in SQL (`WHERE id = :noteId AND owner_id = :currentUserId`) so changing `/orders/101` to `/orders/102` never leaks another user's data.$md$,
        'Intermediate',
        'To Revise',
        'playlist-1,sriniously,auth,security,jwt,oidc',
        50
    ),
    (
        'Backend',
        'concept',
        '06. Validation & Transformation Pipelines (Ep. 9)',
        'Protecting your domain from garbage input: syntactic vs semantic validation, sanitization, normalization, and failing fast at the boundary.',
        $md$### 1. The Golden Rule: Treat Every External Input as Hostile
Frontend form validation is strictly for **User Experience**—it provides **zero security**. Any user can bypass HTML `required` attributes with `curl` or DevTools.

### 2. Two Distinct Layers of Validation
```text
Incoming JSON
   │
   ▼  [1. Structural / Syntactic Validation — at Controller / DTO edge]
   │     • Is email non-blank and valid format?
   │     • Is pagesRead an integer between 1 and 2000?
   │     • Fail fast -> 400 Bad Request (RFC 7807 ProblemDetail)
   ▼  [2. Normalization & Transformation]
   │     • Trim whitespace, lowercase email/slug, strip unsafe control chars
   │     • Convert raw DTO into immutable Domain Command
   ▼  [3. Business / Semantic Validation — inside Service Layer]
         • Does this bookId actually exist in DB? (404 Not Found)
         • Is this slug already taken? (409 Conflict)
         • Does user have enough account balance? (422 Unprocessable Entity)
```

### 3. Java / Spring Boot Example
```java
public record CreateOrderRequest(
    @NotNull Long productId,
    @Min(1) @Max(50) int quantity,
    @NotBlank @Pattern(regexp = "^[A-Z]{3}$") String currency
) {
    // Compact constructor normalization!
    public CreateOrderRequest {
        currency = currency != null ? currency.trim().toUpperCase(Locale.ROOT) : "INR";
    }
}
```
- **Fail Fast & Return Field-Level Errors:** Tell callers *which* field failed and *why*, without leaking internal stack traces or SQL table names.$md$,
        'Core',
        'To Revise',
        'playlist-1,sriniously,validation,dto,clean-code',
        60
    ),
    (
        'Backend',
        'concept',
        '07. Layered Architecture: Middlewares, Request Context, Controllers, Services & Repositories (Ep. 10)',
        'How clean backend code separates HTTP transport, cross-cutting middleware, business rules, and SQL persistence.',
        $md$### 1. The Complete Request Lifecycle (Onion / Pipeline Model)
```text
HTTP Request
  └──> [Middleware 1: X-Request-Id + MDC Logging]
         └──> [Middleware 2: Rate Limiter (Token Bucket)]
                └──> [Middleware 3: AuthN / CSRF / CORS]
                       └──> [Controller: Parse HTTP, Validate DTO, Return Status]
                              └──> [Service: Pure Business Logic & @Transactional]
                                     └──> [Repository: SQL / PostgreSQL Queries]
```

### 2. Responsibility of Every Layer (Don't Mix Them!)
| Layer | Owns | MUST NOT Do |
|---|---|---|
| **Middleware / Filter** | Cross-cutting concerns: request IDs, logging, CORS, compression, rate limiting, auth | Contain feature-specific business rules |
| **Request Context (MDC / ThreadLocal / Go `context.Context`)** | Request-scoped metadata: `requestId`, `currentUser`, timeout/deadline cancellation | Leak across threads in thread pools (always clear in `finally`!) |
| **Controller / Handler** | HTTP mapping, input validation, calling service, formatting HTTP status & headers | Run raw SQL queries or complex business workflows |
| **Service (BLL)** | Domain invariants, `@Transactional` boundaries, coordinating multiple repos & events | Depend on `HttpServletRequest` or HTTP status codes |
| **Repository / DAO** | Parameterized SQL / JDBC / ORM persistence & query optimization | Enforce UI rules or send emails |

### 3. Why This Separation Pays Off
- You can unit-test **Service** logic in 5 milliseconds without booting HTTP servers.
- You can swap REST for gRPC or a Kafka consumer and reuse the **exact same Service layer**.$md$,
        'Core',
        'To Revise',
        'playlist-1,sriniously,layered-architecture,middleware,spring-boot',
        70
    ),
    (
        'Backend',
        'concept',
        '08. Complete REST API Design Principles (Ep. 11)',
        'Resource modeling, idempotent retries, filtering/sorting, API versioning, and consistent RFC 7807 error responses.',
        $md$### 1. Think in Nouns (Resources), Not Verbs (Actions)
- **Bad:** `POST /deleteUser`, `GET /fetchAllCompletedBooks`
- **Good:** `DELETE /api/v1/users/42`, `GET /api/v1/books?status=Completed`
- When an action isn't pure CRUD (like resetting a habit or canceling an order), model it cleanly as a state transition sub-resource: `POST /api/v1/orders/42/cancel`.

### 2. Idempotency for Safe Network Retries
- Mobile & cloud networks drop responses mid-flight!
- `GET`, `PUT`, and `DELETE` are naturally idempotent; `POST` is **not**.
- For payment/order `POST`s, require an **`Idempotency-Key: <uuid>`** header stored with a `UNIQUE` constraint in PostgreSQL so retried clicks return the cached original result instead of charging twice.

### 3. Standardize Error Contracts (RFC 7807 `ProblemDetail`)
Never return `"Something went wrong"` in one endpoint and `{"err": 12}` in another. Return consistent `application/problem+json`:
```json
{
  "type": "https://thelifelibrary.dev/errors/http-409",
  "title": "Conflict",
  "status": 409,
  "detail": "Note was modified by another session. Reload to merge changes.",
  "instance": "/api/owner/notes/17",
  "requestId": "req-7c2b91a04f1e"
}
```
### 4. Versioning Strategy
- **URI Versioning (`/api/v1/...`)** is simplest, cache-friendly, and industry standard. Only bump to `/v2` on **breaking changes** (removing/renaming fields or changing types); adding optional fields is backwards-compatible!$md$,
        'Core',
        'To Revise',
        'playlist-1,sriniously,rest-api,idempotency,rfc7807',
        80
    ),
    (
        'Backend',
        'concept',
        '09. Mastering Databases with PostgreSQL (Ep. 12)',
        'How PostgreSQL stores pages on disk, B-Tree vs GIN indexes, ACID + MVCC concurrency, connection pooling (HikariCP), and EXPLAIN ANALYZE.',
        $md$### 1. How PostgreSQL Stores & Finds Data
PostgreSQL stores every table as **8 KB Heap Pages** on disk. Without an index, `SELECT * FROM users WHERE email = 'a@b.com'` performs a **Sequential Scan** (`O(N)` disk pages).
- **B-Tree Index (Default):** Balanced sorted tree (`O(log N)` — 100M rows searched in ~4 page reads!). Ideal for `=`, `<`, `>`, `BETWEEN`, `ORDER BY`.
- **Composite Index Leftmost Prefix Rule:** An index on `(book_id, session_date)` speeds up queries filtering by `book_id` OR `(book_id, session_date)`, but **NOT** `session_date` alone!
- **GIN Index:** Inverted index for arrays, `JSONB`, and `tsvector` full-text search.

### 2. ACID Transactions & MVCC (Why Readers Never Block Writers!)
- **Atomicity:** All statements commit or all roll back.
- **Consistency:** Constraints (`CHECK`, `UNIQUE`, `FOREIGN KEY`) always hold.
- **Isolation:** PostgreSQL uses **MVCC (Multi-Version Concurrency Control)**—every row keeps hidden `xmin`/`xmax` transaction IDs so `SELECT` readers read a consistent snapshot without blocking `UPDATE` writers!
- **Durability:** Every commit writes sequentially to the **WAL (Write-Ahead Log)** on disk before returning `OK`, surviving power crashes.

### 3. Connection Pooling (Why You Need HikariCP!)
Every PostgreSQL connection forks an OS backend process (~5–10 MB RAM). Opening 5,000 direct connections crashes the DB!
```text
[1000 HTTP Threads] --> [HikariCP Pool (10–20 reusable connections)] --> [PostgreSQL]
```
- **Rule of Thumb:** Pool size ≈ `(2 × CPU cores) + effective_spindle_count` (typically 10–20 per service, NOT 200!).
- Always inspect slow queries with `EXPLAIN (ANALYZE, BUFFERS)` to catch `Seq Scan` and N+1 loops.$md$,
        'Intermediate',
        'To Revise',
        'playlist-1,sriniously,postgresql,indexes,mvcc,hikaricp',
        90
    ),
    (
        'Backend',
        'concept',
        '10. Caching: The Secret Behind Low-Latency Systems (Ep. 13)',
        'Memory vs disk speeds, Cache-Aside vs Write-Through vs Write-Behind, TTL with jitter, and defeating Cache Stampede/Penetration/Avalanche.',
        $md$### 1. Why Caching Changes Everything
- RAM lookup (Redis / in-process): **~0.1 – 1 ms**
- Indexed SSD PostgreSQL query: **~2 – 15 ms**
- Complex aggregation / external API call: **~100 – 800 ms**

### 2. Core Caching Patterns
```text
CACHE-ASIDE (Lazy Loading — Most Common!)
1. App checks Redis for key "book:ddia"
2. HIT  -> Return in <1ms!
3. MISS -> Query PostgreSQL -> Store in Redis with TTL -> Return
4. On UPDATE -> Update DB, then DELETE (invalidate) cache key!
```
- **Write-Through:** App writes to Cache + DB synchronously (always consistent, slightly higher write latency).
- **Write-Behind (Write-Back):** App writes only to Cache and flushes asynchronously to DB in batches (ultra-fast writes, risk of data loss if cache crashes).

### 3. The 3 Famous Cache Failure Modes (& Fixes!)
1. **Cache Stampede (Thundering Herd):** A hot key expires and 5,000 simultaneous requests hammer PostgreSQL at once.
   - *Fix:* **Mutex / Singleflight lock** (only 1 request recomputes while others wait) or **probabilistic early refresh**.
2. **Cache Avalanche:** 100,000 keys were warmed at midnight with identical `TTL = 3600s` and all expire simultaneously!
   - *Fix:* Add **random TTL jitter** (`3600 + random(0..300)s`).
3. **Cache Penetration:** Attackers query nonexistent IDs (`id = -99999`) repeatedly, bypassing the cache every time.
   - *Fix:* Cache short-TTL **negative/null markers** (`30s`) or front with a **Bloom Filter**.

### 4. Golden Warning
*"There are only two hard things in Computer Science: cache invalidation and naming things."* Always prefer **deleting** the cache key after DB commit rather than trying to mutate cached values under races.$md$,
        'Intermediate',
        'To Revise',
        'playlist-1,sriniously,caching,redis,performance',
        100
    ),
    (
        'Backend',
        'concept',
        '11. Task Queues & Background Jobs (Ep. 14)',
        'Decoupling slow work from HTTP request threads using queues, retries with exponential backoff, Dead-Letter Queues, and idempotent workers.',
        $md$### 1. Never Block an HTTP Request With Slow Work!
Suppose a user signs up and your API needs to: (1) save user to Postgres (5ms), (2) generate a PDF invoice (2.5s), (3) send a welcome email via SMTP (1.2s), and (4) resize avatar (800ms).
If you do all four synchronously, the user stares at a spinner for **4.5 seconds**—and if SMTP times out, signup fails!

```text
[Client] --POST /signup--> [API Server] --INSERT--> [PostgreSQL]
                                |
                    (returns 201 in 15ms!)
                                |
                                +---> [Task Queue (Redis/RabbitMQ/SQS/Kafka)]
                                              |
                        +---------------------+---------------------+
                        v                     v                     v
                 [Email Worker]        [PDF Worker]         [Image Worker]
```

### 2. The 4 Pillars of Reliable Background Workers
1. **At-Least-Once Delivery + Idempotent Consumers:** A worker can crash *after* sending an email but *before* acknowledging (`ACK`) the message. Design workers so processing the same job twice is harmless (track `job_id` in a processed table).
2. **Retries with Exponential Backoff + Jitter:** Never retry immediately in a tight loop (that DDoSes a struggling downstream API!). Retry after `1s → 2s → 4s → 8s (+ jitter)`.
3. **Dead-Letter Queue (DLQ):** After N failed attempts (poison pill message), move the job to a **DLQ** so it stops blocking healthy jobs and triggers an alert for engineers to inspect and replay.
4. **Transactional Outbox Pattern:** Never do `db.save(order)` then `queue.publish(order)` without an outbox—if the process crashes in between, the event is lost forever! Insert into an `outbox` table inside the **same DB transaction** and relay asynchronously.$md$,
        'Intermediate',
        'To Revise',
        'playlist-1,sriniously,queues,async,workers,outbox',
        110
    ),
    (
        'Backend',
        'concept',
        '12. Full-Text Search & Elasticsearch Internals (Ep. 15)',
        'Why SQL LIKE %term% fails at scale, how Inverted Indexes & Analyzers work, BM25 relevance scoring, and Elasticsearch vs PostgreSQL FTS.',
        $md$### 1. Why `WHERE body LIKE '%spring%'` Destroys Performance
A leading wildcard (`%term%`) **cannot use a B-Tree index**—PostgreSQL must read every row on disk (`Seq Scan`). Worse, `LIKE` has zero notion of stemming (`running` won't match `run`), stopwords (`the`, `is`), or relevance ranking!

### 2. How Search Engines Work: The Inverted Index
Instead of scanning documents to find words, an **Inverted Index** maps every normalized token directly to the list of documents containing it (just like the index at the back of a textbook!):
```text
Raw Text: "Running Spring Boot microservices quickly!"
   │
   ▼  [Text Analysis Pipeline]
   │   1. Tokenize  -> ["Running", "Spring", "Boot", "microservices", "quickly"]
   │   2. Lowercase -> ["running", "spring", "boot", "microservices", "quickly"]
   │   3. Stemming  -> ["run", "spring", "boot", "microservic", "quick"]
   ▼
Inverted Index:
  "spring"      -> [Doc 1 (pos 2), Doc 7 (pos 1), Doc 19 (pos 4)]
  "microservic" -> [Doc 1 (pos 4), Doc 12 (pos 8)]
```

### 3. Relevance Ranking: TF-IDF & BM25
- **Term Frequency (TF):** Word appears more often in this doc → higher score (with diminishing returns in BM25!).
- **Inverse Document Frequency (IDF):** Rare words (`"HikariCP"`) score much higher than common words (`"code"`).
- **Field Length Normalization:** A match in a 5-word `title` beats a match buried in a 3,000-word `body`.

### 4. PostgreSQL GIN FTS vs. Elasticsearch — When to Pick Which?
- **PostgreSQL GIN (`tsvector` + `ts_rank`):** Pick first for <1M docs! Zero extra infrastructure, ACID consistency with RBAC filters, sub-5ms queries (exactly how TheLifeLibrary works!).
- **Elasticsearch / OpenSearch:** Pick when you need multi-million-doc sharding, typo-tolerant fuzzy search, faceted e-commerce filters, or log analytics at massive scale.$md$,
        'Intermediate',
        'To Revise',
        'playlist-1,sriniously,search,elasticsearch,inverted-index,bm25',
        120
    ),
    (
        'Backend',
        'concept',
        '13. Production Readiness: Observability, Graceful Shutdown, Security & Scaling',
        'The 3 pillars of observability (Logs, Metrics, Traces), SIGTERM graceful shutdown, OWASP Top 10 defenses, and horizontal scaling.',
        $md$### 1. The 3 Pillars of Observability
1. **Structured Logs (JSON + `X-Request-Id`):** Every log line carries `requestId`, `userId`, `latencyMs`, and `status` so you can trace one user request across 50 log lines in seconds.
2. **Metrics (RED Method):** Track **R**ate (req/sec), **E**rrors (5xx %), and **D**uration (**p50, p95, p99 latency**—never rely only on averages!).
3. **Distributed Traces (OpenTelemetry):** Follow a single request across Gateway → API → DB → Queue to pinpoint exact millisecond bottlenecks.

### 2. Graceful Shutdown (Zero Dropped Requests During Deploys!)
When Kubernetes/Render deploys a new container, it sends **`SIGTERM`** before killing with `SIGKILL` (after ~30s):
```text
SIGTERM received
  1. Mark /actuator/health readiness = DOWN (Load Balancer stops sending new traffic)
  2. Finish all in-flight HTTP requests & DB transactions cleanly
  3. Drain background worker queues & close HikariCP DB pool
  4. Exit 0 cleanly!
```
In Spring Boot: `server.shutdown=graceful` + `spring.lifecycle.timeout-per-shutdown-phase=20s`.

### 3. Essential Backend Security Checklist
- **SQL Injection:** Always use parameterized queries (`JdbcClient` `:param` / `PreparedStatement`), NEVER string concatenation.
- **CORS:** Explicitly allowlist trusted frontend origins—never `*` with `credentials: true`.
- **Rate Limiting:** Protect login & public endpoints with Token Bucket / Sliding Window limits (`429 Too Many Requests`).
- **Secrets:** Load via environment variables / secret managers—never commit `.env` or API keys to Git.

### 4. Vertical vs. Horizontal Scaling
- **Scale Up (Vertical):** Bigger CPU/RAM—simple until hardware ceiling & single point of failure.
- **Scale Out (Horizontal):** Keep app servers **stateless** (sessions in Redis, files in S3/Object Storage, data in PostgreSQL + Read Replicas) behind a Load Balancer so you can add/remove instances effortlessly.$md$,
        'Senior',
        'To Revise',
        'playlist-1,sriniously,observability,graceful-shutdown,security,scaling',
        130
    ),
    (
        'Backend',
        'cheatsheet',
        '14. Playlist 1 Master Cheat Sheet — Backend From First Principles',
        'One-page rapid revision sheet summarizing Sriniously''s entire Backend From First Principles mental model.',
        $md$### Complete Request-to-Response Backend Stack
```text
[Client] -> DNS -> TCP/TLS -> HTTP/2 -> Load Balancer -> Middleware (RequestId, RateLimit, AuthN)
         -> Radix Router -> DTO Validation -> Controller -> @Transactional Service
         -> Cache-Aside (Redis) / PostgreSQL (B-Tree, GIN, MVCC) / Outbox -> Task Queue (DLQ)
```
### Quick Decision Rules
- **Auth failure:** `401 Unauthorized` (not logged in) vs `403 Forbidden` (logged in, not allowed).
- **Password hash:** `Argon2id` or `bcrypt` (never MD5/SHA-256).
- **Slow work (email/PDF/video):** Push to a Task Queue via Transactional Outbox; return `202 Accepted`.
- **Cache invalidation:** Update DB first, then `DEL` cache key; add random TTL jitter to stop avalanches.
- **Search:** Start with PostgreSQL GIN `tsvector`; graduate to Elasticsearch at multi-million scale or fuzzy/faceted search.
- **Deployments:** Always enable `server.shutdown=graceful` so `SIGTERM` finishes active requests.$md$,
        'Core',
        'To Revise',
        'playlist-1,sriniously,cheatsheet',
        140
    ),
    (
        'Backend',
        'interview',
        '15. Interview Q&A: What Happens Step-by-Step When a Request Hits Your Backend?',
        'Classic backend interview question tying together DNS, TLS, Middleware, Routing, Validation, Caching, DB Transactions, and Observability.',
        $md$**Strong Structured Answer (Walk Layer by Layer):**
1. **Network & TLS:** DNS resolves the domain; TCP + TLS 1.3 handshake establishes an encrypted channel (HTTP/2 multiplexes streams).
2. **Edge / Middleware Pipeline:** Reverse proxy forwards the request; `RequestCorrelationFilter` attaches `X-Request-Id` to MDC; `RateLimitFilter` checks the Token Bucket (`429` if exhausted); Spring Security verifies the `HttpOnly` session cookie + CSRF token or JWT (`401`/`403` on failure).
3. **Routing & Deserialization:** The router matches `(Method, Path)` in `O(path length)` and Jackson deserializes the JSON body into an immutable request DTO, running structural validation (`400` RFC 7807 on failure).
4. **Service & Persistence:** Inside `@Transactional`, the service checks Cache-Aside (Redis) for reads or executes parameterized SQL against PostgreSQL via HikariCP using row locks (`FOR UPDATE`) or optimistic locking (`version`) for writes, offloading slow side effects to a task queue.
5. **Response & Telemetry:** Service returns a clean response DTO serialized to Gzip JSON with `X-Request-Id`, proper HTTP status (`200`/`201`/`204`), and structured latency logs.$md$,
        'Senior',
        'To Revise',
        'playlist-1,sriniously,interview,architecture',
        150
    ),

    -- =====================================================================
    -- PLAYLIST 2: BACKEND ENGINEERING (CALEB CURRY)
    -- =====================================================================
    (
        'Backend',
        'concept',
        '01. API Design & Backend Architecture Foundations (Vid. 1)',
        'Designing clean client-facing APIs, separating public contracts from internal schemas, and structuring backend services cleanly.',
        $md$### 1. What Is an API Really?
An **API (Application Programming Interface)** is a **contract** between two programs. Just like a wall electrical outlet hides the entire power plant behind 3 standardized pins, your API hides PostgreSQL tables, caching, and business workflows behind predictable URLs and JSON payloads.

```text
Mobile App ──┐
Web Frontend ├───>  [ Stable Public API Contract (/api/v1/...) ]  ───>  Internal Refactoring Allowed!
3rd-Party  ──┘                                                          (DB splits, caches, new services)
```

### 2. Core Principles of Great API Design (Caleb Curry)
1. **Design for the Consumer, Not Your Database Tables:** Don't mirror raw foreign-key join tables 1:1 if the frontend needs a clean aggregated DTO.
2. **Consistency Beats Cleverness:** Pick one naming convention (`camelCase` in JSON, `kebab-case` in URLs, plural nouns `/users`, `/posts`) and apply it uniformly across every endpoint.
3. **Explicit Contracts & Predictability:** Never return `200 OK` with `{"error": "User not found"}`! Use real HTTP status codes so clients, gateways, and monitoring tools understand failures automatically.
4. **Backward Compatibility:** Once external clients depend on your API, treat field removals or type changes as breaking—only add optional fields or version up (`/v2`).$md$,
        'Core',
        'To Revise',
        'playlist-2,caleb-curry,api-design,architecture',
        210
    ),
    (
        'Backend',
        'concept',
        '02. HTTP Status Codes & OpenAPI / Swagger Documentation (Vid. 2)',
        'Mastering 2xx/3xx/4xx/5xx semantics and documenting/generating APIs with OpenAPI 3.1 (Swagger) specs.',
        $md$### 1. Status Code Families (The 5 Buckets)
- **`1xx` Informational:** Protocol upgrades (e.g., `101 Switching Protocols` for WebSockets).
- **`2xx` Success:**
  - `200 OK` (read/update), `201 Created` (+ `Location` header), `202 Accepted` (async job queued), `204 No Content` (delete).
- **`3xx` Redirection / Cache:** `301` Permanent, `302/307` Temporary, **`304 Not Modified`** (paired with `ETag` to save bandwidth!).
- **`4xx` Client Error (Caller's Fault — Don't Blindly Retry!):**
  - `400 Bad Request` (malformed syntax), `401 Unauthorized` (unauthenticated), `403 Forbidden` (no permission), `404 Not Found`, `409 Conflict` (duplicate slug / stale optimistic lock), `422 Unprocessable Entity` (semantic rule failed), `429 Too Many Requests` (+ `Retry-After`).
- **`5xx` Server Error (Our Fault — Alert On-Call!):**
  - `500 Internal Server Error`, `502 Bad Gateway`, `503 Service Unavailable`, `504 Gateway Timeout`.

### 2. OpenAPI 3.1 (Swagger) — Living API Documentation
An OpenAPI YAML/JSON spec describes every path, method, request schema, auth scheme, and response code in machine-readable form:
```yaml
openapi: 3.1.0
info:
  title: Books API
  version: 1.0.0
paths:
  /api/v1/books/{id}:
    get:
      summary: Fetch a book by ID
      responses:
        '200': { description: Book found }
        '404': { description: Book not found (RFC 7807) }
```
- **Why Teams Love OpenAPI:** Interactive Swagger UI testing, automatic TypeScript/Java client SDK generation, and CI contract testing so backend changes never silently break the frontend!$md$,
        'Core',
        'To Revise',
        'playlist-2,caleb-curry,status-codes,openapi,swagger',
        220
    ),
    (
        'Backend',
        'concept',
        '03. Building Full CRUD REST APIs: FastAPI, ElysiaJS & Spring Boot Mental Model (Vid. 3 & 8)',
        'Comparing modern typed backend frameworks (Python FastAPI, Bun ElysiaJS, Java Spring Boot) — identical CRUD patterns underneath.',
        $md$### 1. Every Modern Backend Framework Shares the Exact Same 5 Building Blocks
Whether you write **FastAPI (Python)**, **ElysiaJS (TypeScript/Bun)**, or **Spring Boot (Java 21)**, every CRUD endpoint follows the exact same anatomy:

| Concept | FastAPI (Python) | ElysiaJS (Bun/TS) | Spring Boot (Java 21) |
|---|---|---|---|
| **Route Binding** | `@app.post("/items")` | `.post("/items", handler)` | `@PostMapping("/items")` |
| **Type Validation** | Pydantic `BaseModel` | TypeBox `t.Object({...})` | Java `record` + `@Valid` |
| **Dependency Injection** | `Depends(get_db)` | `.derive(...)` / plugins | Constructor DI (`@Service`) |
| **Auto OpenAPI Docs** | Built-in `/docs` | `@elysiajs/swagger` | `springdoc-openapi` |
| **Concurrency Model** | `async/await` (ASGI) | Event Loop (Bun) | Virtual Threads (Java 21) |

### 2. Clean Full CRUD Mapping
```text
CREATE  ->  POST   /api/v1/books        ->  201 Created  + created DTO
READ    ->  GET    /api/v1/books        ->  200 OK       + paginated list
READ 1  ->  GET    /api/v1/books/{id}   ->  200 OK       (or 404 Not Found)
UPDATE  ->  PUT    /api/v1/books/{id}   ->  200 OK       (full replace) / PATCH (partial)
DELETE  ->  DELETE /api/v1/books/{id}   ->  204 No Content
```
### 3. Student Takeaway
Notice why learning **patterns** beats memorizing syntax: if you master typed schemas, clean status codes, dependency injection, and database transactions in Spring Boot, reading FastAPI or ElysiaJS feels completely natural!$md$,
        'Core',
        'To Revise',
        'playlist-2,caleb-curry,crud,fastapi,elysia,spring-boot',
        230
    ),
    (
        'Backend',
        'concept',
        '04. API Pagination Deep Dive: Offset/Limit vs. Cursor Pagination (Vid. 4–6)',
        'Why OFFSET breaks on deep pages and live feeds, how Keyset/Cursor pagination achieves O(log N) infinite scroll, and opaque Base64 cursors.',
        $md$### 1. Why Pagination Is Mandatory
Never return `SELECT * FROM orders` unbounded—returning 500,000 rows blows up DB I/O, JVM heap, network bandwidth, and browser RAM!

### 2. Offset & Limit Pagination (`?limit=20&offset=40`)
```sql
SELECT id, title, created_at
FROM posts
ORDER BY created_at DESC, id DESC
LIMIT 20 OFFSET 100000;
```
- **Pros:** Easy to implement; supports jumping directly to `"Page 7"`.
- **2 Fatal Flaws at Scale:**
  1. **`O(OFFSET + LIMIT)` Performance Cliff:** PostgreSQL must still scan and discard the first 100,000 rows before returning 20!
  2. **Page Drift (Duplicate/Skipped Items):** If a new post is inserted while the user moves from Page 1 to Page 2, the last item of Page 1 shifts down and appears **twice** on Page 2!

### 3. Cursor (Keyset) Pagination — The Gold Standard for Infinite Scroll
Instead of counting skipped rows, remember the **last seen `(created_at, id)`** tuple and ask the B-Tree index to jump straight past it!
```sql
-- Index: CREATE INDEX posts_feed_idx ON posts (created_at DESC, id DESC);
SELECT id, title, created_at
FROM posts
WHERE (created_at, id) < (:cursorCreatedAt, :cursorId)
ORDER BY created_at DESC, id DESC
LIMIT 21;  -- Fetch limit + 1 to know if hasNextPage = true!
```
```text
API Response:
{
  "items": [ ...20 items... ],
  "nextCursor": "eyJjcmVhdGVkQXQiOiIyMDI2LTEyLTI3VDA5OjAwWiIsImlkIjo4NDJ9",  <-- Base64 opaque cursor
  "hasMore": true
}
```
- **Pros:** Constant **`O(log N)`** index seek even on page 50,000 + **zero duplicate/skipped items** under live inserts!
- **Trade-off:** Cannot jump directly to arbitrary `"Page 14"` (only Next/Prev).$md$,
        'Intermediate',
        'To Revise',
        'playlist-2,caleb-curry,pagination,cursor,offset,sql',
        240
    ),
    (
        'Backend',
        'concept',
        '05. User & API Authentication Patterns (Vid. 7)',
        'Comparing human User Auth (Sessions/OAuth2/OIDC) vs machine-to-machine API Auth (API Keys, Scoped Tokens, mTLS) and Refresh Token rotation.',
        $md$### 1. Two Very Different Callers: Humans vs. Machines
```text
HUMAN USER AUTH (Browser / Mobile)            MACHINE-TO-MACHINE API AUTH (Server -> Server)
──────────────────────────────────            ──────────────────────────────────────────────
• Username/Password + MFA / Passkeys          • Prefixed API Keys (sk_live_9f8a...) hashed in DB
• OAuth2 / OIDC (Auth0, Google, GitHub)       • OAuth2 Client Credentials Grant (short-lived JWT)
• HttpOnly Session Cookie or Access+Refresh   • mTLS (Mutual TLS client certificates) in banking
```

### 2. Access Token + Refresh Token Rotation Flow
1. User logs in → Server issues a **short-lived Access Token (15 mins)** and a **long-lived Refresh Token (7–30 days, HttpOnly cookie)**.
2. API verifies Access Token quickly on every call.
3. When Access Token expires, client calls `POST /auth/refresh` → Server verifies Refresh Token in DB, **invalidates the old Refresh Token**, and issues a brand-new pair (**Rotation**).
4. **Reuse Detection:** If a stolen old Refresh Token is ever replayed, the server detects reuse and revokes the entire token family immediately!

### 3. API Key Best Practices
- **Show once at creation**, store only `SHA-256(apiKey)` in PostgreSQL (never plaintext!), attach **least-privilege scopes** (`read:books`, not `*`), and support **key rotation with overlap windows**.$md$,
        'Core',
        'To Revise',
        'playlist-2,caleb-curry,authentication,api-keys,oauth2',
        250
    ),
    (
        'Backend',
        'concept',
        '06. System Design for Production Apps (Vid. 9)',
        'End-to-end production architecture blueprint from single-server MVP to resilient, multi-region cloud systems.',
        $md$### 1. How a Production App Evolves (Don't Over-Engineer Day 1!)
```text
Stage 1 (MVP):       [Client] -> [1 App Server] -> [1 PostgreSQL DB]

Stage 2 (Growth):    [Client] -> [CDN (Static/Images)]
                                      |
                                 [Load Balancer]
                                 /             \
                         [App Server 1]   [App Server 2]  (Stateless!)
                                 \             /
                           [Redis Cache]  [PostgreSQL Primary] ---> [Read Replicas]
                                               |
                                       [Message Queue] -> [Async Workers]
```

### 2. Key Production Building Blocks & Why Each Exists
- **CDN (Cloudflare / CloudFront):** Caches images, JS/CSS, and public pages at edge PoPs 20ms from users.
- **Load Balancer (Nginx / ALB):** Terminates TLS, health-checks instances, routes traffic across healthy nodes.
- **Read Replicas:** Offload heavy `SELECT` traffic (analytics, feeds, search) from the Primary write DB—beware **replication lag** (read-your-own-writes must hit Primary briefly!).
- **Object Storage (S3 / R2):** Never store user PDFs/videos as DB BLOBs or local container files (containers are ephemeral!). Store objects in S3 and save only the URL/key in PostgreSQL.
- **Automated Backups + Health Checks:** Unrehearsed backups aren't backups; test `pg_dump`/`pg_restore` regularly!$md$,
        'Intermediate',
        'To Revise',
        'playlist-2,caleb-curry,system-design,production,scaling',
        260
    ),
    (
        'Backend',
        'concept',
        '07. Case Study: GTA 6 / High-Scale Multiplayer Backend Design (Vid. 10)',
        'Applying backend engineering to massive multiplayer games: UDP vs TCP, regional game servers, matchmaking, leaderboards, and inventory ACID.',
        $md$### 1. Why a Game Like GTA 6 Needs TWO Completely Different Backends!
A massive multiplayer world splits into **Real-Time Simulation (Low Latency)** and **Persistent Meta-Services (Strong Consistency)**:
```text
                         [Player Client]
                         /             \
   Real-Time (60Hz UDP) /               \ REST / gRPC (HTTPS)
                       v                 v
        [Regional Game Server]     [Platform Backend Services]
        • Physics & positions      • Auth & Matchmaking (Redis/Queue)
        • Spatial partitioning     • Player Inventory & Currency (ACID SQL!)
        • Anti-cheat validation    • Social / Friends / Telemetry (NoSQL/Kafka)
```

### 2. Core Engineering Trade-offs Illustrated by This Case Study
1. **UDP vs. TCP for Movement:** TCP stalls the whole stream to retransmit a dropped packet from 200ms ago—useless in a fast car chase! Games use **UDP** (sending latest position snapshots + client-side prediction & server reconciliation).
2. **Server Authority (Anti-Cheat):** Never trust the client saying `"I just earned $10,000,000"`—the server validates movement speed, hit detection, and currency ledger mutations.
3. **Sharding / Spatial Partitioning:** Split the map and player lobbies into regional instances (e.g., 32–64 players per shard in `ap-south`, `us-east`, `eu-west`) so broadcast traffic stays `O(K)` instead of `O(N^2)`.
4. **Polyglot Persistence:**
   - **PostgreSQL / Spanner (ACID):** In-game cash, purchases, inventory ownership (zero double-spending!).
   - **Redis Sorted Sets (`ZADD`/`ZREVRANGE`):** Real-time leaderboards (`O(log N)`).
   - **Kafka + ClickHouse / Cassandra:** Billions of telemetry & match replay events.$md$,
        'Senior',
        'To Revise',
        'playlist-2,caleb-curry,system-design,case-study,multiplayer',
        270
    ),
    (
        'Backend',
        'concept',
        '08. Relational Database Design Full Course (Vid. 11)',
        'Entities, primary/foreign keys, 1:1 / 1:N / M:N junction tables, Normalization (1NF, 2NF, 3NF), and when to denormalize.',
        $md$### 1. Modeling Relationships Cleanly
- **1 : 1 (One-to-One):** `users` ↔ `user_profiles` (FK with `UNIQUE` constraint). Use to split rarely accessed or sensitive columns.
- **1 : N (One-to-Many):** `book_item` (1) → `book_chapter` (N). **Always put the Foreign Key (`book_id`) on the "Many" side!**
- **M : N (Many-to-Many):** `students` ↔ `courses` — NEVER store comma-separated IDs! Create a **Junction / Join Table**:
```sql
CREATE TABLE enrollments (
    student_id bigint REFERENCES students(id) ON DELETE CASCADE,
    course_id  bigint REFERENCES courses(id)  ON DELETE CASCADE,
    enrolled_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (student_id, course_id)
);
```

### 2. Normalization Made Simple ("The Key, The Whole Key, and Nothing But The Key")
- **1NF (Atomic Values):** No repeating groups or comma-separated lists inside one cell; every row has a Primary Key.
- **2NF (No Partial Dependencies):** In tables with a composite PK `(student_id, course_id)`, non-key columns must depend on the **whole** key (don't store `course_name` in `enrollments`—it only depends on `course_id`!).
- **3NF (No Transitive Dependencies):** Non-key columns must not depend on other non-key columns (don't store `zip_code` AND `city` together if `zip_code -> city`).

### 3. When Should You Intentionally Denormalize?
Normalize to **3NF by default** to eliminate update/insert/delete anomalies. Only denormalize (e.g., caching `comment_count` or freezing `unit_price` on `order_items` at checkout time) when **historical snapshotting** or **measured read bottlenecks** demand it.$md$,
        'Core',
        'To Revise',
        'playlist-2,caleb-curry,database-design,normalization,erd',
        280
    ),
    (
        'Backend',
        'concept',
        '09. SQL & PostgreSQL Practical Mastery (Vid. 12 & 14)',
        'SQL execution order, JOIN types, GROUP BY/HAVING, Window Functions, CTEs, Constraints, and PostgreSQL transactions.',
        $md$### 1. Logical SQL Execution Order (Not the Order You Write It!)
Understanding this explains why you can't use a `SELECT` alias inside `WHERE`:
```text
1. FROM / JOIN    -> Build working row set
2. WHERE          -> Filter individual rows BEFORE grouping
3. GROUP BY       -> Collapse rows into buckets
4. HAVING         -> Filter groups AFTER aggregation
5. SELECT         -> Compute expressions & window functions
6. DISTINCT       -> Remove duplicate output rows
7. ORDER BY       -> Sort final result
8. LIMIT / OFFSET -> Slice output window
```

### 2. Essential PostgreSQL Features Every Backend Dev Uses Daily
- **`INNER JOIN` vs `LEFT JOIN`:** `INNER` keeps only matches; `LEFT` preserves all left rows with `NULL`s on the right (use `WHERE right.id IS NULL` for anti-joins!).
- **CTEs (`WITH ... AS`)**: Make complex multi-step queries readable and modular.
- **Window Functions (`ROW_NUMBER()`, `RANK()`, `SUM() OVER (...)`)**: Compute rankings and running totals **without collapsing rows** like `GROUP BY` does.
- **Upserts (`INSERT ... ON CONFLICT (slug) DO UPDATE SET ...`)**: Atomic idempotent writes without race-prone `SELECT`-then-`INSERT` logic!
- **Constraints as Last Line of Defense:** `NOT NULL`, `UNIQUE`, `CHECK (pages_read > 0)`, and `REFERENCES ... ON DELETE CASCADE` protect data integrity even if a bug slips into app code.$md$,
        'Core',
        'To Revise',
        'playlist-2,caleb-curry,sql,postgresql,joins',
        290
    ),
    (
        'Backend',
        'concept',
        '10. NoSQL & Wide-Column Databases with Apache Cassandra (Vid. 13)',
        'Query-first NoSQL modeling, Partition Keys vs Clustering Columns, masterless Consistent Hashing Ring, LSM-Tree writes, and Tunable Consistency.',
        $md$### 1. SQL vs. Cassandra Mindset Flip
- **Relational (PostgreSQL):** Model your **entities** first (normalized 3NF), then write flexible `JOIN` queries later.
- **Cassandra (Wide-Column NoSQL):** Model your **queries** first! There are **no JOINs**—you create one denormalized table per query access pattern.

### 2. Partition Key vs. Clustering Column
```sql
CREATE TABLE sensor_readings (
    sensor_id   text,
    recorded_at timestamp,
    temperature double,
    PRIMARY KEY ((sensor_id), recorded_at)
) WITH CLUSTERING ORDER BY (recorded_at DESC);
```
- **Partition Key (`sensor_id`):** Hashed onto the **Consistent Hashing Ring** to decide *which physical node* owns the data.
- **Clustering Column (`recorded_at`):** Controls how rows are **physically sorted on disk** inside that partition—making time-range scans blazingly fast!

### 3. Why Cassandra Handles Millions of Writes/Sec
1. **Masterless Peer-to-Peer Ring:** Every node is equal (no single primary bottleneck!). Any node can coordinate a request.
2. **LSM-Tree Storage Engine:** Writes append sequentially to a Commit Log + in-memory Memtable (zero random disk seeks!), flushing later to immutable SSTables.
3. **Tunable Consistency (`R + W > N`):** With Replication Factor `N = 3`:
   - `QUORUM` read (`R=2`) + `QUORUM` write (`W=2`) → `2 + 2 > 3` = **Strong Consistency**.
   - `ONE` read + `ONE` write → Ultra-low latency **Eventual Consistency** (available even if 2 replicas go down!).$md$,
        'Senior',
        'To Revise',
        'playlist-2,caleb-curry,nosql,cassandra,distributed-systems',
        300
    ),
    (
        'Backend',
        'concept',
        '11. Advanced SQL: JSONB, UUIDs, Indexes & Full-Text Search (Vid. 15)',
        'When to use PostgreSQL JSONB + GIN, UUIDv4 vs UUIDv7 index fragmentation, covering indexes, and native tsvector full-text search.',
        $md$### 1. PostgreSQL `JSONB` (Best of SQL + Document DB!)
- Prefer **`JSONB`** (binary parsed, supports GIN indexing) over `JSON` (raw text re-parsed on every query).
- Use `JSONB` for truly semi-structured attributes (dynamic webhook payloads, user preferences, book metadata)—keep core relational/foreign-key columns strongly typed!
```sql
CREATE INDEX events_payload_gin ON events USING GIN (payload);
SELECT * FROM events WHERE payload @> '{"plan": "pro"}';  -- Uses GIN index!
```

### 2. `BIGINT` Identity vs. `UUIDv4` vs. `UUIDv7`
- **`BIGINT GENERATED ALWAYS AS IDENTITY`:** 8 bytes, sequential inserts, zero B-Tree page splits—fastest internal PK! (Exposing raw IDs reveals record counts/enumeration risk.)
- **`UUIDv4` (Random, 16 bytes):** Safe to expose publicly and merge across distributed services, **BUT** random inserts scatter across the B-Tree causing frequent **page splits & cache misses**.
- **`UUIDv7` (Time-Ordered, 16 bytes — Modern Best Practice!):** Embeds a millisecond Unix timestamp in the high bits + randomness in the low bits—globally unique **AND** sequential in B-Tree indexes!

### 3. Partial & Covering Indexes + Full-Text Search
- **Partial Index:** `CREATE INDEX open_orders_idx ON orders (created_at) WHERE status = 'PENDING';` (tiny index covering only the 1% active rows!).
- **Covering Index (`INCLUDE`):** `CREATE INDEX idx ON users (email) INCLUDE (name);` enables ultra-fast **Index-Only Scans** without touching the heap table.
- **Native FTS:** `to_tsvector('english', title || ' ' || body) @@ websearch_to_tsquery('english', :q)` backed by a GIN index gives ranked search directly in PostgreSQL.$md$,
        'Senior',
        'To Revise',
        'playlist-2,caleb-curry,advanced-sql,jsonb,uuid,fts',
        310
    ),
    (
        'Backend',
        'cheatsheet',
        '12. Playlist 2 Master Cheat Sheet — Caleb Curry Backend Engineering',
        'Rapid revision guide covering API design, pagination, database modeling, Cassandra, and advanced PostgreSQL.',
        $md$### Quick Engineering Selection Matrix
| Problem | Best Practice | Avoid |
|---|---|---|
| **Infinite scroll / live feed** | Cursor/Keyset pagination `(created_at, id) < (?, ?)` | Deep `OFFSET 100000` |
| **Many-to-many data** | Explicit Junction Table with composite PK | Comma-separated IDs in a text column |
| **Distributed unique IDs** | `UUIDv7` (time-ordered) or `BIGINT` + public slug | Random `UUIDv4` as high-write clustered PK |
| **Semi-structured metadata** | PostgreSQL `JSONB` + GIN index | Dumping entire schema into one JSON blob |
| **Massive write-heavy telemetry** | Apache Cassandra (LSM-Tree, `R+W>N` quorum) | Single unsharded relational primary |
| **API contracts & docs** | OpenAPI 3.1 + RFC 7807 `ProblemDetail` + proper 2xx/4xx/5xx | Returning `200 OK` with `{"error": ...}` |
| **Human vs Machine Auth** | OIDC + `HttpOnly` cookie / Refresh rotation; Hashed scoped API keys | Plaintext API keys or `localStorage` JWTs |$md$,
        'Core',
        'To Revise',
        'playlist-2,caleb-curry,cheatsheet',
        320
    ),
    (
        'Backend',
        'interview',
        '13. Interview Q&A: Offset vs. Cursor Pagination & When to Pick PostgreSQL vs. Cassandra?',
        'Two high-frequency backend architecture interview questions straight from Caleb Curry''s Backend Engineering series.',
        $md$**Part A — Offset vs. Cursor Pagination:**
- **Offset (`LIMIT 20 OFFSET 100000`)** forces the database to scan and throw away 100,000 rows (`O(N)`) and causes **duplicate or skipped rows** whenever new items are inserted at the top while paginating.
- **Cursor (Keyset) Pagination** encodes the last item's sort key (e.g., Base64 `(created_at, id)`) and queries `WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 21`. Because it seeks directly into the composite B-Tree index, page 10,000 is just as fast (`O(log N)`) as page 1 with zero drift. Trade-off: you give up arbitrary `"jump to page 15"` links.

**Part B — PostgreSQL vs. Apache Cassandra:**
- Pick **PostgreSQL** for strong ACID guarantees, complex ad-hoc joins, financial/inventory transactions, `JSONB`, and up to millions of rows—it handles 95% of applications cleanly.
- Pick **Apache Cassandra** when you have **massive write-heavy workloads** (IoT telemetry, chat history, time-series logs), predictable query patterns (no joins), and need **multi-region masterless high availability** with tunable quorum consistency (`R + W > N`).$md$,
        'Senior',
        'To Revise',
        'playlist-2,caleb-curry,interview,pagination,cassandra',
        330
    )
)
INSERT INTO study_note (topic, kind, title, summary, content, difficulty, status, tags, sort_order)
SELECT topic, kind, title, summary, content, difficulty, status, tags, sort_order
FROM backend_notes b
WHERE NOT EXISTS (
    SELECT 1 FROM study_note s WHERE s.topic = b.topic AND s.title = b.title
);
