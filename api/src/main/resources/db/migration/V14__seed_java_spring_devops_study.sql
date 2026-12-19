-- =========================================================================
-- SEEDED STUDY HUB CONTENT: JAVA & SPRING BOOT, MICROSERVICES & KAFKA, DOCKER & CI/CD
-- =========================================================================
INSERT INTO study_note (topic, kind, title, summary, content, difficulty, status, tags, sort_order) VALUES

-- -------------------------------------------------------------------------
-- JAVA & SPRING BOOT (5 entries)
-- -------------------------------------------------------------------------
(
    'Java & Spring Boot',
    'concept',
    'Java 21 Virtual Threads (Project Loom) & Concurrency Fundamentals',
    'How virtual threads scale blocking I/O to hundreds of thousands of requests and when carrier pinning happens.',
    E'### 1. Platform Threads vs Virtual Threads\n- **Platform Thread:** 1:1 wrapper around an OS kernel thread (~1–2 MB stack, expensive context switches; typical Tomcat pool = 200 threads).\n- **Virtual Thread (`Thread.ofVirtual()`):** Lightweight JVM-managed thread mounted onto a small ForkJoinPool of carrier threads. When a virtual thread hits blocking I/O (JDBC, HTTP client, `LockSupport.park`), the JVM **unmounts** its stack to the heap and frees the carrier thread for another request.\n- **Spring Boot 3.2+ / 4:** Enable via `spring.threads.virtual.enabled=true`.\n\n### 2. Pitfalls to Always Call Out\n- **Carrier Pinning (Java 21):** Entering a `synchronized` block around blocking I/O pins the virtual thread to its carrier OS thread! Fix: replace `synchronized` with `ReentrantLock` around I/O calls (fixed natively in Java 24 JEP 491, still crucial to know for Java 21).\n- **Do NOT pool virtual threads:** Create one per task (`Executors.newVirtualThreadPerTaskExecutor()`). Limit downstream concurrency (e.g., DB connections) with a `Semaphore` or HikariCP pool instead.\n- **CPU-bound tasks:** Virtual threads do NOT speed up CPU-heavy math — use bounded platform thread pools for CPU-bound work.',
    'Core',
    'Reviewing',
    'java21,virtual-threads,concurrency,loom',
    10
),
(
    'Java & Spring Boot',
    'concept',
    'JVM Memory Model, Garbage Collectors (G1 vs ZGC) & Immutability',
    'Heap regions, happens-before visibility rules, and picking the right GC for Spring Boot microservices.',
    E'### 1. JVM Runtime Memory Areas\n- **Heap:** Shared across threads — Young Gen (Eden + Survivor S0/S1) & Old Gen. Objects surviving several Minor GCs get promoted to Old Gen.\n- **Metaspace (Native Memory):** Class metadata, bytecode, and method definitions (replaced PermGen in Java 8; cap with `-XX:MaxMetaspaceSize`).\n- **Thread Stack:** Per-thread stack frames, local primitives, and object references.\n\n### 2. Garbage Collectors in Production\n- **G1 GC (Default since Java 9):** Region-based collector balancing throughput and predictable pauses (`-XX:MaxGCPauseMillis=200`). Great default for most REST APIs.\n- **Generational ZGC (`-XX:+UseZGC -XX:+ZGenerational` in Java 21):** Sub-millisecond pause times independent of heap size via colored pointers & load barriers — ideal for latency-sensitive APIs.\n\n### 3. Java Memory Model (JMM) & Visibility\n- **`volatile`:** Guarantees **visibility** across CPU caches and prevents instruction reordering (happens-before edge), but is NOT atomic for compound actions like `count++` (use `AtomicInteger` / `LongAdder`).\n- **Java Records (`record`):** Shallowly immutable data carriers with generated `equals`, `hashCode`, and `toString` — safest default for Spring DTOs.',
    'Core',
    'To Revise',
    'jvm,gc,g1gc,zgc,jmm,records',
    20
),
(
    'Java & Spring Boot',
    'cheatsheet',
    'Spring Boot Essentials: Bean Lifecycle, @Transactional & Security Filter Chain',
    'Quick-reference checklist for Spring DI, AOP proxies, HikariCP tuning, and OAuth2/OIDC security.',
    E'### 1. Bean Scopes & Lifecycle\n- Default scope is **Singleton** (one instance per `ApplicationContext` — keep controllers/services stateless!).\n- Order: Instantiate → Constructor Injection (always prefer over `@Autowired` field injection) → `@PostConstruct` → AOP Proxy wrap → Ready → `@PreDestroy`.\n\n### 2. Spring Security Filter Chain Flow\n1. Request enters `DelegatingFilterProxy` → `FilterChainProxy` → ordered `SecurityFilterChain` beans.\n2. `SecurityContextHolderFilter` loads session or `BearerTokenAuthenticationFilter` validates JWT (`JwtDecoder` + JWKS).\n3. `AuthorizationFilter` enforces `requestMatchers(...).hasRole(...)` or `.authenticated()`.\n4. `CsrfFilter` protects cookie-authenticated state-changing requests (`POST/PUT/DELETE`); stateless Bearer-JWT APIs disable CSRF safely.\n\n### 3. Production Tuning Checklist\n- Always set **explicit HTTP client & JDBC timeouts** (connect + socket + HikariCP `connection-timeout` & `maximum-pool-size`).\n- Enable graceful shutdown (`server.shutdown=graceful`) and expose `/actuator/health/readiness` & `/actuator/health/liveness` for Kubernetes/Render probes.\n- Use `JdbcClient` / `@Transactional(readOnly = true)` for crisp read queries without unnecessary Hibernate dirty-checking overhead.',
    'Core',
    'Reviewing',
    'spring-boot,security,actuator,hikaricp,cheatsheet',
    30
),
(
    'Java & Spring Boot',
    'interview',
    'Why does @Transactional silently fail on self-invocation or checked exceptions?',
    'Classic Spring Boot interview trap testing AOP proxy internals and transaction propagation.',
    E'### 1. Self-Invocation Trap (Spring AOP Proxy)\n- Spring implements `@Transactional` by wrapping your bean in a **dynamic proxy** (CGLIB subclass by default).\n- When Method A inside `OrderService` calls `this.methodB()`, the call goes straight to the raw target object **bypassing the proxy**, so `@Transactional` on `methodB()` is completely ignored!\n- **Fixes:** Move `methodB()` into a separate Spring bean (cleanest), or use programmatic `TransactionTemplate` for fine-grained transaction boundaries.\n\n### 2. Checked Exceptions Do NOT Roll Back by Default\n- Spring only rolls back automatically on **unchecked exceptions (`RuntimeException` and `Error`)**.\n- If your method throws a checked exception (e.g., `IOException`), Spring **commits** the transaction unless you declare `@Transactional(rollbackFor = Exception.class)`.\n\n### 3. Key Propagation Modes\n- `REQUIRED` (default): Join existing tx or start a new one.\n- `REQUIRES_NEW`: Suspend outer tx and open a brand-new DB connection/tx (useful for audit logs — watch out for HikariCP pool exhaustion under high load!).',
    'Intermediate',
    'Reviewing',
    'transactional,aop,proxy,spring-interview',
    40
),
(
    'Java & Spring Boot',
    'interview',
    'HashMap vs ConcurrentHashMap Internals & Java 8+ Treeification',
    'Bucket arrays, hash collisions, resizing, and lock-free reads vs CAS + synchronized bucket locks.',
    E'### 1. HashMap Internals (Java 8+)\n- Backed by `Node<K,V>[] table` (default capacity **16**, load factor **0.75** → resizes to 32 at 12 entries).\n- Bucket index = `(n - 1) & (h ^ (h >>> 16))` (bitmasking works because capacity `n` is always a power of 2).\n- **Treeification:** When a single bucket exceeds **8 nodes** (and table capacity ≥ **64**), the linked list converts into a **Red-Black Tree** — improving worst-case lookup from `O(n)` to `O(log n)`.\n- **Contract Rule:** Always override `equals()` AND `hashCode()` together, and use **immutable keys** (like `String`, `Long`, or `record`).\n\n### 2. ConcurrentHashMap (Java 8+)\n- **Reads (`get`) are completely lock-free** using `volatile` node fields.\n- **Writes (`put`):** Uses **CAS (Compare-And-Swap)** when inserting into an empty bucket, and **`synchronized` only on the head node of that single bucket** on collision (replaced Java 7 fixed 16-segment locking).\n- Disallows `null` keys and `null` values to avoid ambiguity in concurrent `get(k)` checks.',
    'Intermediate',
    'To Revise',
    'hashmap,concurrenthashmap,collections,java-interview',
    50
),

-- -------------------------------------------------------------------------
-- MICROSERVICES & KAFKA (4 entries)
-- -------------------------------------------------------------------------
(
    'Microservices & Kafka',
    'concept',
    'Kafka Architecture: Topics, Partitions, Consumer Groups & Rebalancing',
    'How Kafka achieves horizontal throughput, strict per-key ordering, and zero-copy disk performance.',
    E'### 1. Core Building Blocks\n- **Topic & Partitions:** A topic is split into immutable, append-only commit logs called **partitions**. Ordering is guaranteed **only within a single partition**, never across partitions.\n- **Partition Key:** Producers hash the message key (`hash(orderId) % numPartitions`) so all events for the same entity land in the same partition in order.\n- **Consumer Group:** Each partition is consumed by **at most one consumer** inside a group at a time. Max active parallelism = **number of partitions** (extra consumers sit idle).\n\n### 2. Durability & Replication\n- Every partition has 1 **Leader** and `N-1` **Followers**; replicas caught up with the leader form the **ISR (In-Sync Replicas)**.\n- **Safest production combo:** `acks=all` + `min.insync.replicas=2` (with `replication.factor=3`) + `enable.idempotence=true`.\n\n### 3. Why Kafka Is So Fast\n- Sequential disk I/O (append-only segments) + OS **Page Cache** + Linux `sendfile()` **zero-copy** transfer directly from kernel page cache to NIC socket buffer.',
    'Core',
    'Reviewing',
    'kafka,partitions,consumer-groups,distributed-systems',
    10
),
(
    'Microservices & Kafka',
    'concept',
    'Delivery Semantics & The Transactional Outbox Pattern',
    'Eliminating dual-write bugs between PostgreSQL and Kafka without distributed 2PC locks.',
    E'### 1. The Dual-Write Problem\n- Imagine saving an Order in PostgreSQL and then calling `kafkaTemplate.send(...)`:\n  - If the app crashes *after* DB commit but *before* Kafka ack → **lost event**.\n  - If Kafka publishes *before* DB rollback → **ghost event**.\n\n### 2. Transactional Outbox Pattern (Gold Standard Fix)\n1. In **one local ACID PostgreSQL transaction**, insert into `orders` AND insert the event row into an `outbox_event` table.\n2. A background **Relay / Debezium CDC** tails `outbox_event` (or Postgres WAL), publishes to Kafka, and marks the event sent.\n3. Consumers deduplicate by `event_id` → **Effectively-Once Processing**!\n\n### 3. Delivery Guarantees\n- **At-Most-Once:** Commit offset *before* processing (fast, can lose messages on crash).\n- **At-Least-Once (Standard):** Process message → commit offset *after* success. Safe when consumers are **idempotent**.\n- **Exactly-Once (EOS):** Kafka idempotent producer + transactions (`isolation.level=read_committed`) — covers Kafka→Kafka streams; for external DBs, still pair with idempotent upserts.',
    'Senior',
    'To Revise',
    'kafka,outbox-pattern,debezium,idempotency,microservices',
    20
),
(
    'Microservices & Kafka',
    'cheatsheet',
    'Microservices Resilience: Circuit Breaker, Saga, Retries & Tracing',
    'Battle-tested patterns to stop cascading failures across distributed backend services.',
    E'### 1. Resilience Patterns (Resilience4j)\n- **Timeouts First:** Never call a downstream service without connect + read timeouts.\n- **Retry with Exponential Backoff + Jitter:** Only retry **transient errors** (`502/503/504`, network timeouts) on **idempotent** operations; jitter prevents thundering-herd retry storms.\n- **Circuit Breaker:** `CLOSED` → trips to `OPEN` when failure rate exceeds threshold (fast-fails immediately to protect struggling dependency) → probes in `HALF_OPEN` after cooldown.\n- **Bulkhead:** Isolate thread pools / semaphores per downstream service so one slow API cannot exhaust all Tomcat threads.\n\n### 2. Distributed Transactions — Saga Pattern\n- **Choreography:** Services emit domain events; peers react (loose coupling, harder to trace at 5+ steps).\n- **Orchestration:** Central coordinator commands each step and triggers **compensating transactions** on failure (clearer visibility and retries).\n\n### 3. Observability Pillars\n- **Logs** (structured JSON with `traceId`), **Metrics** (RED: Rate, Errors, Duration via Prometheus/Micrometer), **Distributed Traces** (OpenTelemetry W3C `traceparent` header across HTTP & Kafka headers).',
    'Intermediate',
    'Reviewing',
    'resilience4j,circuit-breaker,saga,opentelemetry,cheatsheet',
    30
),
(
    'Microservices & Kafka',
    'interview',
    'How do you handle consumer lag, duplicate messages, and poison pills (DLQ) in Kafka?',
    'Practical production debugging answer expected in mid-to-senior Java backend interviews.',
    E'### 1. Handling Duplicate Messages (Idempotent Consumers)\n- Network retries or consumer rebalances mean at-least-once consumers WILL occasionally see the same `event_id` twice.\n- **Fix:** Store processed `event_id` in a PostgreSQL table with a `UNIQUE` constraint inside the same `@Transactional` boundary as the business write (`INSERT ... ON CONFLICT DO NOTHING`), or use Redis `SETNX` with TTL for lightweight dedup.\n\n### 2. Poison Pills & Dead Letter Topics (DLQ)\n- A malformed JSON payload or unrecoverable business error should NEVER block a partition forever in an infinite retry loop!\n- **Fix:** Configure non-blocking retry topics (e.g., Spring Kafka `@RetryableTopic` with 3 backoff attempts) → route exhausted failures to `<topic>.DLT` with original headers, stack trace, and offset → alert on DLQ depth and replay after fixing the bug.\n\n### 3. Debugging Rising Consumer Lag\n- Check: slow downstream DB/HTTP calls, GC pauses causing `max.poll.interval.ms` timeouts (triggers endless rebalance storms!), skewed partition keys (hot partition), or partition count bottleneck.',
    'Intermediate',
    'To Revise',
    'kafka,dlq,consumer-lag,idempotency,interview',
    40
),

-- -------------------------------------------------------------------------
-- DOCKER & CI/CD (4 entries)
-- -------------------------------------------------------------------------
(
    'Docker & CI/CD',
    'concept',
    'Production Dockerfiles: Multi-Stage Builds, Layer Caching & Non-Root Security',
    'How to shrink Java & Next.js container images, speed up CI builds, and harden runtime containers.',
    E'### 1. Multi-Stage Builds\n- **Stage 1 (Builder):** Full Maven/JDK or Node toolchain compiles source and runs build steps.\n- **Stage 2 (Runtime):** Minimal `eclipse-temurin:21-jre-alpine` or `node:22-alpine` (Next.js `output: standalone`) containing ONLY the compiled artifact — strips compilers, build caches, and source secrets.\n\n### 2. Layer Caching Order (Fast CI)\n- Docker caches each instruction until a layer''s inputs change.\n- Always copy dependency manifests (`pom.xml` / `package-lock.json`) and resolve dependencies **BEFORE** `COPY src/` — code-only edits reuse cached dependency layers in seconds!\n\n### 3. Container Hardening Essentials\n- Run as a dedicated **non-root `USER`** (`appuser` / `nextjs`) so container escape blast radius is minimal.\n- Never bake secrets (`DB_PASSWORD`, OIDC secrets, API keys) into `ENV` or `ARG` — inject strictly at runtime via Render/Kubernetes environment secrets.\n- Add explicit `HEALTHCHECK` or readiness endpoints and a clean `.dockerignore` (`.git`, `node_modules`, `target`, `.env`).',
    'Core',
    'Reviewing',
    'docker,multistage,security,containers',
    10
),
(
    'Docker & CI/CD',
    'cheatsheet',
    'CI/CD Release Pipeline Cheat Sheet: GitHub Actions, Jenkins, GHCR & Smoke Tests',
    'End-to-end immutable artifact release workflow modeled directly on TheLifeLibrary.',
    E'### Golden Rule: Build Once, Test the Exact Artifact, Deploy Everywhere\n1. **Unit & Integration Tests:** Run `mvn test` (EmbeddedPostgres + Flyway) and `npm run typecheck` + `npm run build`.\n2. **Build Docker Images:** Build API and Web images tagged with the commit SHA (`ghcr.io/user/app:sha-<commit>`).\n3. **Pre-Publish Container Smoke Test:** Boot real containers (`postgres` + `api` + `web`) on a temporary Docker network and verify `/actuator/health`, public pages return `200`, and protected `/api/owner/*` routes strictly return `401` anonymously.\n4. **Publish Immutable Images:** Push verified SHA + `latest` tags to GitHub Container Registry (GHCR).\n5. **Trigger Deploy + Post-Deploy Health Check:** Call Render Deploy Hooks (or rolling Kubernetes update) and verify `/actuator/health` reports `UP`.\n\n### Essential Docker Commands\n```bash\ndocker compose up -d --build          # Start full stack locally\ndocker logs -f --tail=100 hub-api     # Stream service logs\ndocker stats                          # Live CPU / memory per container\ndocker system prune -af --volumes     # Reclaim unused disk space\n```',
    'Core',
    'Mastered',
    'cicd,github-actions,jenkins,ghcr,smoke-test,cheatsheet',
    20
),
(
    'Docker & CI/CD',
    'interview',
    'How do you ship zero-downtime releases with backward-compatible Flyway DB migrations?',
    'Expand-and-contract database migration strategy so old and new app replicas coexist safely.',
    E'### Why Naive Migrations Break Zero-Downtime Deploys\n- During a rolling deploy, **Version N (old)** and **Version N+1 (new)** containers run simultaneously against the **same PostgreSQL schema**.\n- If `V15` immediately runs `ALTER TABLE users RENAME COLUMN name TO full_name` or `DROP COLUMN`, every running Version N instance crashes immediately!\n\n### Expand-and-Contract (3-Step Safe Pattern)\n1. **Expand (Migration 1 + Release 1):** Add the new nullable column (`ADD COLUMN full_name text`) and update app code to **dual-write** both `name` and `full_name` while reading `COALESCE(full_name, name)`.\n2. **Backfill (Migration 2):** Backfill old rows in small batches so you don''t hold long table locks; add `NOT NULL` constraint using `NOT VALID` + `VALIDATE CONSTRAINT` in Postgres to avoid blocking reads/writes.\n3. **Contract (Release 2 + Migration 3):** Switch reads solely to `full_name`, deploy, and only in a *subsequent* release drop the old `name` column.\n\n### Bonus Postgres Tip\n- Always build indexes on large live tables with `CREATE INDEX CONCURRENTLY` so writes aren''t blocked!',
    'Senior',
    'To Revise',
    'flyway,zero-downtime,migrations,postgresql,devops-interview',
    30
),
(
    'Docker & CI/CD',
    'interview',
    'Docker Debugging: CMD vs ENTRYPOINT, Signal Handling (PID 1) & Container Networking',
    'Common container runtime gotchas tested in backend and DevOps interviews.',
    E'### 1. `CMD` vs `ENTRYPOINT` (and Exec Form vs Shell Form)\n- **`ENTRYPOINT`** sets the main executable (harder to override); **`CMD`** provides default arguments appended to `ENTRYPOINT`.\n- **Always use JSON exec form (`ENTRYPOINT ["java", "-jar", "app.jar"]`)**, NOT shell form (`ENTRYPOINT java -jar app.jar`). Shell form wraps the process in `/bin/sh -c`, which fails to forward `SIGTERM` to the JVM — causing graceful shutdown to be ignored until Docker hard-kills with `SIGKILL` after 10s!\n\n### 2. Container Networking Gotchas\n- Inside a Docker container, `localhost` refers to **the container itself**, not the host machine or sibling containers.\n- Services on the same user-defined Docker bridge network resolve each other by **service name** (e.g., `http://api:8080`, `jdbc:postgresql://postgres:5432/hub`) via Docker''s embedded DNS.\n\n### 3. Java Heap Inside Containers\n- Modern Java 21 automatically respects cgroup memory limits via `-XX:+UseContainerSupport`; set `-XX:MaxRAMPercentage=75.0` so the JVM leaves ~25% headroom for Metaspace, thread stacks, and OS buffers (prevents Linux OOMKiller exit code **137**!).',
    'Intermediate',
    'Reviewing',
    'docker,entrypoint,sigterm,oomkilled,networking,interview',
    40
);
