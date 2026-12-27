-- =========================================================================
-- V25: COMPLETE MICROSERVICES, APACHE KAFKA, DEVOPS (DOCKER & KUBERNETES)
--      AND CI/CD (GITHUB ACTIONS, JENKINS & GITLAB) PROFESSOR-GRADE CURRICULUM
-- Organized cleanly into dedicated sub-tabs inside Study Hub:
--   • Topic 'Microservices & Kafka' -> Tab 1 (tag: tab-microservices) | Tab 2 (tag: tab-kafka)
--   • Topic 'Docker & CI/CD'        -> Tab 1 (tag: tab-devops)        | Tab 2 (tag: tab-cicd)
-- =========================================================================

-- Replace early V14 starter rows for these two topics without touching user-authored notes
DELETE FROM study_note
WHERE (topic = 'Microservices & Kafka' AND title IN (
    'Kafka Architecture: Topics, Partitions, Consumer Groups & Rebalancing',
    'Delivery Semantics & The Transactional Outbox Pattern',
    'Microservices Resilience: Circuit Breaker, Saga, Retries & Tracing',
    'How do you handle consumer lag, duplicate messages, and poison pills (DLQ) in Kafka?'
)) OR (topic = 'Docker & CI/CD' AND title IN (
    'Production Dockerfiles: Multi-Stage Builds, Layer Caching & Non-Root Security',
    'CI/CD Release Pipeline Cheat Sheet: GitHub Actions, Jenkins, GHCR & Smoke Tests',
    'How do you ship zero-downtime releases with backward-compatible Flyway DB migrations?',
    'Docker Debugging: CMD vs ENTRYPOINT, Signal Handling (PID 1) & Container Networking'
));

WITH curriculum_notes(topic, kind, title, summary, content, difficulty, status, tags, sort_order) AS (
    VALUES
    -- =====================================================================
    -- 1. MICROSERVICES (TOPIC: 'Microservices & Kafka', TAG: 'tab-microservices')
    -- =====================================================================
    (
        'Microservices & Kafka',
        'concept',
        '01. Monolith vs. Modular Monolith vs. Microservices & Decomposition',
        'Why teams evolve from monoliths to microservices, Domain-Driven Design bounded contexts, Database-per-Service, and the Strangler Fig migration pattern.',
        $md$### 1. The Architectural Spectrum (Start Simple, Evolve Deliberately)
Before splitting a codebase into 20 network services, understand the three stages of backend architecture:
```text
MONOLITH (1 deployable, 1 DB)      MODULAR MONOLITH (1 deployable, isolated modules)
+---------------------------+      +----------------------------------------------+
|  [Auth] [Orders] [Billing]|      | [Auth Mod]  [Orders Mod]  [Billing Mod]      |
|     Shared Tables & Code  |      |   Strict package interfaces + schema split   |
+-------------+-------------+      +----------------------+-----------------------+
              v                                           v
         [Single DB]                                 [Single DB]

MICROSERVICES (Independent deployables + Independent Databases!)
+---------------+    HTTP/gRPC/Kafka    +---------------+    HTTP/gRPC/Kafka    +---------------+
| Order Service | --------------------> |Payment Service| --------------------> |Notify Service |
+-------+-------+                       +-------+-------+                       +-------+-------+
        v                                       v                                       v
   [Orders DB]                            [Payments DB]                           [Notify DB]
```

### 2. Core Principles of True Microservices
1. **Single Business Capability (DDD Bounded Context):** Decompose by **business domain** (*Order*, *Inventory*, *Billing*, *Patient*), NEVER by technical layer (never build a "Database Service" or "Controller Service").
2. **Database-per-Service (Non-Negotiable):** Each service exclusively owns its schema. Other services **never** query its tables directly—they must call its API or subscribe to its domain events. Sharing one DB creates a **Distributed Monolith** (all the latency of microservices with all the coupling of a monolith!).
3. **Independent Deployability & Scaling:** If the Search Service gets 10x traffic during a sale, scale only Search from 2 pods to 20 pods without scaling Billing.

### 3. Migrating Safely: The Strangler Fig Pattern
Never do a "Big Bang Rewrite" (90% fail!). Instead, place an **API Gateway / Reverse Proxy** in front of the legacy monolith and extract **one domain slice at a time**—routing `/api/v1/payments/**` to the new Payment Service while legacy paths keep serving safely until the old monolith is fully retired.

### 4. When NOT to Use Microservices
- Small team (<6 engineers), early startup still discovering product-market fit, or low operational maturity (no CI/CD, no centralized logging, no distributed tracing). Build a **Modular Monolith** first!$md$,
        'Core',
        'To Revise',
        'tab-microservices,architecture,ddd,decomposition,strangler-fig',
        10
    ),
    (
        'Microservices & Kafka',
        'concept',
        '02. Service Discovery & Client-Side Load Balancing',
        'Why hardcoded IP addresses break in elastic cloud environments, how Service Registries (Eureka) work with heartbeats, and Client-Side vs Server-Side load balancing.',
        $md$### 1. The Dynamic IP Problem
In containers and auto-scaling clusters, service instances start, crash, and scale up every minute—each getting a brand-new ephemeral IP (`10.0.4.19:8080`). Hardcoding `http://10.0.4.19:8080` in `OrderService` breaks the moment a container restarts!

### 2. How Service Registry & Discovery Works (Eureka / Consul)
```text
                         +-------------------------------+
                         |  Service Registry (Eureka)    |
                         |  payment-svc -> [10.0.1.5,    |
                         |                  10.0.1.9]    |
                         +-------^---------------^-------+
          1. Register +          |               | 2. Poll registry cache
             Heartbeat (30s)     |               |    every 30s
                     +-----------+---+       +---+-----------+
                     |Payment Service|       | Order Service |
                     |  (2 instances)| <==== | @LoadBalanced |
                     +---------------+       +---------------+
                                     3. Direct HTTP call (Round-Robin)
```
1. **Registration:** On startup, each instance registers its logical name (`PAYMENT-SERVICE`), IP, port, and `/actuator/health` URL.
2. **Heartbeats & Eviction:** Instances send heartbeats every 30s. If 3 consecutive heartbeats are missed (90s), the registry evicts the unhealthy instance.
3. **Self-Preservation Mode (Eureka):** If >15% of instances suddenly stop heartbeating, Eureka assumes a **network partition** (not mass crashes) and stops evicting instances to prevent wiping out the entire routing table.

### 3. Client-Side vs. Server-Side Load Balancing
- **Client-Side (Spring Cloud LoadBalancer + Eureka):** Caller caches the registry locally and picks an instance (Round-Robin / Random) before making the HTTP call. One fewer network hop, and survives brief registry outages using local cache.
- **Server-Side (Kubernetes Service / AWS ALB):** Caller simply hits a stable DNS name (`http://payment-service`), and `kube-proxy` or the Load Balancer distributes traffic across healthy pods—zero registry library needed inside Java code! (Preferred in Kubernetes environments.)$md$,
        'Core',
        'To Revise',
        'tab-microservices,service-discovery,eureka,load-balancing',
        20
    ),
    (
        'Microservices & Kafka',
        'concept',
        '03. API Gateway Pattern & Edge Architecture',
        'Single entry point for routing, JWT authentication, rate limiting, CORS, circuit breaking, and the Backend-for-Frontend (BFF) pattern.',
        $md$### 1. Why Clients Should Never Talk Directly to 15 Microservices
Without an API Gateway, every web/mobile client would need to know 15 service hostnames, implement authentication and rate-limiting in 15 places, handle CORS 15 times, and make 6 chatty round trips to load one screen.

```text
Web / Mobile Client
        │  HTTPS (Single Domain: api.example.com)
        ▼
+-------------------------------------------------------------------+
|               API GATEWAY (Spring Cloud Gateway / Kong)           |
|  [TLS Termination] -> [JWT Auth] -> [Rate Limit] -> [Route Match] |
+------------+-----------------------+-----------------------+------+
             │ /api/orders/**        │ /api/patients/**      │ /api/billing/**
             ▼                       ▼                       ▼
     [Order Service]         [Patient Service]       [Billing Service]
```

### 2. Core Responsibilities of an API Gateway
1. **Path/Header-Based Routing:** Maps external URLs to internal service names (`lb://ORDER-SERVICE`) and rewrites prefixes.
2. **Cross-Cutting Security:** Validates OAuth2/OIDC JWT signatures once at the edge, then forwards verified identity headers (`X-User-Id`, `X-Roles`) to trusted internal services.
3. **Edge Rate Limiting & Throttling:** Uses Redis-backed Token Bucket filters (`RequestRateLimiter`) to drop abusive traffic before it reaches backend services.
4. **Protocol Translation & Aggregation:** Exposes clean REST/JSON externally while calling internal services over binary **gRPC**.
5. **Non-Blocking I/O:** Spring Cloud Gateway runs on **Netty (Project Reactor)** so a single gateway node handles tens of thousands of concurrent proxied connections with minimal threads.

### 3. Anti-Pattern Warning: The "Fat Gateway"
**Never put domain business logic inside the API Gateway!** If the gateway starts orchestrating complex workflows, it becomes a single point of failure and a deployment bottleneck. When web and mobile clients need radically different payload shapes, introduce dedicated **BFF (Backend-for-Frontend)** gateways (`web-bff`, `mobile-bff`).$md$,
        'Core',
        'To Revise',
        'tab-microservices,api-gateway,spring-cloud-gateway,bff',
        30
    ),
    (
        'Microservices & Kafka',
        'concept',
        '04. Synchronous Inter-Service Communication: RestClient, OpenFeign & gRPC',
        'Comparing REST HTTP clients (RestClient/OpenFeign) against binary gRPC + Protocol Buffers for high-throughput internal microservice calls.',
        $md$### 1. Synchronous Communication Options in Spring Boot
1. **Spring `RestClient` (Modern Spring Boot 3.2+ / 4 Default):** Fluent, synchronous HTTP client that pairs cleanly with Java 21 Virtual Threads—replaces legacy `RestTemplate`.
2. **OpenFeign / `@HttpExchange` Declarative Interfaces:** Define a clean Java interface; Spring generates the HTTP client proxy automatically!
```java
@HttpExchange("/api/v1/inventory")
public interface InventoryClient {
    @GetExchange("/{sku}")
    InventoryResponse checkStock(@PathVariable String sku);
}
```
3. **gRPC + Protocol Buffers (HTTP/2 Binary RPC):** Define a strongly typed `.proto` contract; generates ultra-fast client & server stubs across Java, Go, Python, and Node.

### 2. REST (JSON) vs. gRPC (Protobuf) Comparison
| Dimension | REST + JSON (HTTP/1.1 or 2) | gRPC + Protobuf (HTTP/2) |
|---|---|---|
| **Payload Format** | Human-readable UTF-8 text | Compact binary (3–10x smaller) |
| **Contract Strictness** | Optional (OpenAPI YAML) | Mandatory `.proto` schema (compile-time safety!) |
| **Streaming** | Request/Response only | Unary, Server, Client & Bi-Directional Streaming |
| **Browser Support** | Native everywhere | Needs gRPC-Web proxy |
| **Best Use Case** | Public external APIs & Web/Mobile | Low-latency internal service-to-service (e.g., Billing ↔ Patient Service) |

### 3. Golden Production Rules for Synchronous Calls
- **NEVER make a synchronous call without explicit Connect + Read Timeouts** (e.g., `connect=1s, read=3s`). An infinite hang on 1 downstream service exhausts all threads upstream!
- **Avoid Deep Synchronous Chains (`A -> B -> C -> D`):** If each service has 99% availability, a 5-service synchronous chain drops to `0.99^5 = 95.1%` availability and sums every service's p99 latency! Prefer **asynchronous events (Kafka)** for non-blocking side effects.$md$,
        'Intermediate',
        'To Revise',
        'tab-microservices,grpc,protobuf,restclient,openfeign',
        40
    ),
    (
        'Microservices & Kafka',
        'concept',
        '05. Centralized Configuration Management & Environment Parity',
        'Separating configuration from code (12-Factor App), Git-backed Spring Cloud Config Server, dynamic refresh, and secret management.',
        $md$### 1. Why Config Must Live Outside Your JAR / Docker Image
Imagine 15 microservices running across `dev`, `qa`, `staging`, and `prod`. If DB URLs, timeouts, or feature flags are baked inside `application.yml` inside each JAR, changing one timeout requires rebuilding and redeploying 15 images!

```text
[Git Config Repo]  <-- pull versioned YAML --  [Spring Cloud Config Server]
  ├── order-service-dev.yml                           │  HTTP GET /order-service/prod
  ├── order-service-prod.yml                          ▼
  └── application-common.yml         [Order Svc] [Payment Svc] [Patient Svc]
```

### 2. Key Mechanisms
- **Versioned Audit Trail:** Because Config Server reads from Git, every configuration change has a commit author, diff, PR review, and instant `git revert` rollback.
- **Dynamic Refresh (`@RefreshScope`):** Triggering `POST /actuator/refresh` (or broadcasting via **Spring Cloud Bus + Kafka**) reloads updated config beans without restarting containers.
- **Kubernetes Native Alternative:** Mount non-secret settings via **`ConfigMap`** and sensitive credentials via **`Secret`** (backed by Vault / AWS Secrets Manager / Sealed Secrets) injected as environment variables.

### 3. Strict Secret Hygiene Rules
1. **Never commit plaintext passwords or API keys to Git**—not even in a private config repo!
2. Use **12-Factor App** environment injection at runtime so the exact same immutable Docker image runs unmodified across `dev`, `staging`, and `prod`.$md$,
        'Core',
        'To Revise',
        'tab-microservices,config-server,12-factor,secrets',
        50
    ),
    (
        'Microservices & Kafka',
        'concept',
        '06. Resilience & Fault Tolerance Patterns (Resilience4j)',
        'Preventing cascading outages across distributed services with Timeouts, Circuit Breakers, Retries with Jitter, Bulkheads, and Rate Limiters.',
        $md$### 1. Why One Slow Service Can Take Down Your Entire Platform
Suppose `PaymentService` slows from 50ms to 30 seconds due to a DB lock. `OrderService` threads wait 30s on every call → Tomcat's 200 threads fill up → `OrderService` stops responding to *all* endpoints (even `/health` and `/catalog`) → the API Gateway backs up → **complete cascading outage**!

### 2. The Circuit Breaker State Machine (Resilience4j)
```text
                    Failure rate > 50% (over sliding window)
          +--------------------------------------------------------+
          │                                                        ▼
     +---------+     Wait duration expires (e.g., 30s)       +----------+
     | CLOSED  | <------------------------------------------ |   OPEN   |
     | (Normal)|                                             |(FailFast)|
     +---------+                                             +----------+
          ▲                                                        │
          │ Probe calls succeed               Probe call fails     │
          +---------------------- [HALF_OPEN] <--------------------+
```
- **CLOSED:** Requests flow normally while Resilience4j tracks failure rate & slow-call rate over a sliding window.
- **OPEN:** Immediately rejects calls in `<1ms` with a **Fallback** (cached response or queued retry)—giving the struggling downstream service breathing room to recover!
- **HALF_OPEN:** Allows a small probe batch (e.g., 3 requests) to test recovery before closing the circuit again.

### 3. The 4 Companion Patterns (Apply in Correct Order!)
1. **Timeouts (`TimeLimiter`):** Always bound wait time first.
2. **Bulkhead:** Isolate each downstream dependency into its own semaphore/thread pool (like watertight compartments in a ship!) so a slow `EmailService` can never starve `OrderService`.
3. **Retry with Exponential Backoff + Jitter:** Only retry **transient failures** (`502/503/504`, socket timeouts) on **idempotent** operations. Add random jitter (`base * 2^attempt + rand()`) so 10,000 clients don't retry at the exact same millisecond (**Thundering Herd**).
4. **Rate Limiter:** Cap outbound/inbound RPS to protect downstream SLAs.$md$,
        'Intermediate',
        'To Revise',
        'tab-microservices,resilience4j,circuit-breaker,bulkhead,retry',
        60
    ),
    (
        'Microservices & Kafka',
        'concept',
        '07. Distributed Transactions: Saga Pattern (Choreography vs. Orchestration)',
        'Why 2-Phase Commit (2PC) does not scale across microservices and how Sagas maintain cross-service consistency using compensating transactions.',
        $md$### 1. Why Classic ACID Transactions Break Across Microservices
In a monolith, updating `orders`, `inventory`, and `payments` happens inside one `@Transactional` PostgreSQL commit. In microservices, those are **three separate databases on three different servers**!
- **Why Not 2-Phase Commit (2PC / XA)?** 2PC locks rows across all databases while waiting for every participant to vote `PREPARE` → `COMMIT`. If one service stalls or the coordinator crashes, locks stay held across the entire fleet—killing throughput and availability!

### 2. The Saga Pattern: Local ACID Transactions + Compensating Actions
A Saga breaks one business workflow into a sequence of **local ACID transactions**. If Step 3 fails, the Saga executes **compensating transactions** to semantically undo Steps 2 and 1:
```text
Happy Path:
  [1. Order: PENDING] -> [2. Inventory: RESERVE] -> [3. Payment: CHARGE] -> [4. Order: CONFIRMED]

Failure Path (Payment Declined!):
  [3. Payment: FAILED] -> [Compensate 2: RELEASE stock] -> [Compensate 1: Order CANCELLED]
```

### 3. Choreography vs. Orchestration
| Dimension | Choreography (Event-Driven) | Orchestration (Central Coordinator) |
|---|---|---|
| **How It Works** | Each service emits Kafka events (`OrderCreated`, `StockReserved`); peers react | One Saga Orchestrator (e.g., `OrderSaga` or Temporal) commands each step explicitly |
| **Coupling** | Very loose; no central controller | Orchestrator knows workflow steps |
| **Observability** | Hard to debug & trace beyond 3–4 steps (cyclic risk) | Crystal-clear state machine in one place |
| **Best For** | Simple 2–3 step flows | Complex 4+ step financial/e-commerce/healthcare workflows |

### 4. Critical Saga Subtlety: Lack of Isolation (ACD, No I!)
Because Step 1 commits before Step 3 finishes, another request can see an intermediate `PENDING` state. Mitigate with **Semantic Locks** (`status = 'PENDING_PAYMENT'`) and **Idempotent Compensations** (compensating twice must be safe!).$md$,
        'Senior',
        'To Revise',
        'tab-microservices,saga,distributed-transactions,choreography,orchestration',
        70
    ),
    (
        'Microservices & Kafka',
        'concept',
        '08. Event-Driven Microservices & CQRS Architecture',
        'Decoupling services via immutable domain events, separating Read and Write models with CQRS, and embracing Eventual Consistency.',
        $md$### 1. Command vs. Event (Crucial Distinction!)
- **Command (`ChargePayment`):** Imperative, directed at **one specific receiver**, expects a result, and can be rejected.
- **Event (`OrderPlaced`):** Past-tense immutable **fact** that already happened—broadcast to a Kafka topic; the producer neither knows nor cares whether 1 or 10 services subscribe (Analytics, Email, Inventory, Fraud)!

### 2. CQRS (Command Query Responsibility Segregation)
In microservices, displaying an `"Order History Dashboard"` might need fields from `OrderService`, `ProductService`, and `ShippingService`. Doing live HTTP joins across 3 services on every page load is slow and fragile!
```text
WRITE SIDE (Commands — Normalized ACID)          READ SIDE (Queries — Denormalized Fast View)
+---------------+     Kafka Event                +------------------+
| Order Service | ---(OrderPlaced)-------------> | Projection Worker|
+-------+-------+                                +--------+---------+
        v                                                 v
 [Orders PG DB]                                  [OrderReadView DB / Elasticsearch]
                                                          ^
                                                          │ Single <5ms query!
                                                    [Web Dashboard]
```
- **Trade-off:** You gain blazingly fast reads and decoupled scaling, in exchange for **Eventual Consistency** (typically 50–300ms lag between write and read view update). Handle UX cleanly with optimistic UI updates or `"Processing..."` states.$md$,
        'Senior',
        'To Revise',
        'tab-microservices,event-driven,cqrs,eventual-consistency',
        80
    ),
    (
        'Microservices & Kafka',
        'concept',
        '09. Distributed Tracing, Metrics & Observability (OpenTelemetry & Micrometer)',
        'Correlating logs across 10 microservices with W3C Trace Context, collecting RED metrics with Prometheus/Grafana, and diagnosing p99 latency spikes.',
        $md$### 1. Why Plain Logs Fail in Microservices
When a checkout fails across 6 services, grepping logs on 12 containers manually is impossible unless every hop shares a single **`traceId`**!

### 2. How Distributed Tracing Works (W3C `traceparent`)
```text
[Gateway]       traceId=abc123, spanId=01  (total: 180ms)
   ├──HTTP──> [OrderSvc]   traceId=abc123, parent=01, spanId=02 (120ms)
   │             └──SQL──> [Postgres]      spanId=03 (12ms)
   └──Kafka─> [BillingSvc] traceId=abc123, parent=02, spanId=04 (55ms)
```
- **Spring Boot 3+ / 4 Observability Stack:** Add `micrometer-tracing-bridge-otel` + `opentelemetry-exporter-otlp`. Spring automatically propagates `traceparent` across `RestClient`, Gateway, and Kafka headers, and injects `[traceId, spanId]` into every SLF4J log line!
- **Metrics (Prometheus + Grafana):** Expose `/actuator/prometheus` and monitor the **RED Metrics** per endpoint:
  - **R**ate (requests/sec)
  - **E**rrors (5xx / 4xx rate)
  - **D**uration (**p50, p95, p99** — averages hide slow tail outages!)
- **Production Tip:** Use **Head/Tail Sampling** (e.g., sample 10% of healthy requests, 100% of errors and slow >500ms traces) so tracing storage costs don't explode.$md$,
        'Intermediate',
        'To Revise',
        'tab-microservices,observability,opentelemetry,micrometer,prometheus',
        90
    ),
    (
        'Microservices & Kafka',
        'concept',
        '10. Microservices Security: Edge Auth, JWT Propagation & Zero-Trust (mTLS)',
        'Securing both external north-south traffic (OAuth2/OIDC) and internal east-west service calls (mTLS, Service Tokens, Least Privilege).',
        $md$### 1. North-South (Client → Gateway) vs. East-West (Service → Service)
```text
External Client --[HTTPS + OIDC/JWT]--> [API Gateway] --[mTLS + Scoped JWT]--> [Order Svc]
                                                                                     │
                                                                    [mTLS + Service Token]
                                                                                     ▼
                                                                             [Billing Svc]
```
1. **Token Relay (User Context Propagation):** Gateway verifies the external OIDC token (via Auth0/Keycloak JWKS public keys) and relays the verified JWT (or signed internal token) downstream so `OrderService` still enforces fine-grained ownership checks (`user.sub == order.ownerId`).
2. **Zero-Trust East-West (mTLS):** Never assume the internal VPC network is safe! **Mutual TLS** verifies certificates on *both* client and server sides (automated cleanly by a Service Mesh like Istio/Linkerd) so a compromised pod cannot impersonate `BillingService`.
3. **Least-Privilege DB & Topic ACLs:** `NotificationService` gets read-only Kafka consume ACL on `orders.events` and zero access to `Payments DB`.$md$,
        'Senior',
        'To Revise',
        'tab-microservices,security,oidc,mtls,zero-trust',
        100
    ),
    (
        'Microservices & Kafka',
        'cheatsheet',
        '11. Microservices Master Architecture Cheat Sheet',
        'Rapid revision matrix mapping every distributed-systems problem to its standard Spring Boot / Cloud pattern.',
        $md$### Problem → Pattern Quick Reference
| Distributed Problem | Standard Solution |
|---|---|
| Dynamic container IPs | Service Discovery (Eureka / Kubernetes DNS) |
| Single entry point, CORS, Auth, Rate Limit | API Gateway (Spring Cloud Gateway) |
| High-throughput internal RPC | gRPC + Protocol Buffers (HTTP/2) |
| Cascading failures from slow dependency | Timeouts + Resilience4j Circuit Breaker + Bulkhead |
| Cross-service transaction without 2PC locks | Saga Pattern (Orchestration for 4+ steps, Choreography for 2–3) |
| Dual-write bug (DB + Kafka) | Transactional Outbox Pattern + Debezium CDC |
| Slow cross-service read joins | CQRS materialized read views updated via events |
| Debugging requests across 8 services | OpenTelemetry `traceId` + Structured JSON logs + Grafana |
| Migrating a legacy monolith safely | Strangler Fig Pattern behind an API Gateway |$md$,
        'Core',
        'To Revise',
        'tab-microservices,cheatsheet,patterns',
        110
    ),
    (
        'Microservices & Kafka',
        'interview',
        '12. Microservices Interview Q&A: Avoiding Distributed Monoliths & Handling Partial Failures',
        'Top senior interview questions on microservice boundaries, cascading failures, and Saga consistency.',
        $md$**Q1: How do you spot a "Distributed Monolith" and prevent it?**
- **Symptoms:** Multiple services share one database schema, require synchronized lockstep deployments (upgrading Service A breaks Service B), or perform deep synchronous call chains (`A -> B -> C -> D`) to fulfill every request.
- **Prevention:** Enforce Database-per-Service, design backward-compatible versioned contracts (OpenAPI / Protobuf), communicate state changes asynchronously via domain events, and keep each service independently deployable.

**Q2: Payment succeeds, but OrderService crashes before marking the order PAID—how do you recover?**
- Use **Idempotent Event Handlers + Saga Reconciliation**: `PaymentService` persists the payment AND inserts a `PaymentSucceeded` event into its **Transactional Outbox** in one ACID commit. Kafka delivers `PaymentSucceeded` at-least-once; when `OrderService` restarts, it consumes the event, updates `status = PAID` idempotently (`WHERE status = 'PENDING'`), and commits its Kafka offset—guaranteeing zero lost payments without distributed 2PC locks.$md$,
        'Senior',
        'To Revise',
        'tab-microservices,interview,saga,distributed-monolith',
        120
    ),

    -- =====================================================================
    -- 2. APACHE KAFKA (TOPIC: 'Microservices & Kafka', TAG: 'tab-kafka')
    -- =====================================================================
    (
        'Microservices & Kafka',
        'concept',
        '01. Apache Kafka Core Architecture: Brokers, Topics, Partitions & KRaft',
        'How Kafka models data as distributed, immutable append-only commit logs partitioned across brokers, and how KRaft replaced ZooKeeper.',
        $md$### 1. Mental Model: Kafka Is a Distributed Append-Only Log (NOT a Traditional Queue!)
In RabbitMQ, once a consumer reads a message, it is **deleted**. In **Apache Kafka**, messages are written to an immutable, ordered log on disk and retained for a configured window (e.g., 7 days)—so **multiple independent consumer groups** (Billing, Analytics, Search, Fraud) can all read the exact same stream at their own pace and even **replay** from offset `0`!

```text
Topic: "orders.created"  (3 Partitions across 3 Brokers)
  Partition 0: [0] [1] [2] [3] [4] --> (append only, strictly ordered!)
  Partition 1: [0] [1] [2]         --> (independent offset sequence)
  Partition 2: [0] [1] [2] [3]     --> (independent offset sequence)
```

### 2. Core Building Blocks
- **Event / Record:** Key + Value + Timestamp + Headers (e.g., `traceparent`, `eventId`).
- **Topic:** Logical stream name (like a database table).
- **Partition:** Physical shard of a topic. **Ordering is guaranteed strictly WITHIN a single partition**, never across partitions.
- **Offset:** Monotonically increasing 64-bit integer (`0, 1, 2...`) uniquely identifying a record inside its partition.
- **Broker & Cluster:** A Kafka server storing partition replicas; clusters run 3+ brokers for fault tolerance.
- **KRaft Mode (Kafka 3.3+ / 4.0 Default):** Replaced legacy Apache ZooKeeper with an internal **Raft consensus quorum** inside Kafka controllers—faster metadata failover, millions of partitions supported, and one fewer distributed system to operate!$md$,
        'Core',
        'To Revise',
        'tab-kafka,architecture,partitions,kraft,brokers',
        210
    ),
    (
        'Microservices & Kafka',
        'concept',
        '02. Kafka Producers Internals: Partitioning, Batching, Acks & Idempotence',
        'How producers route keys to partitions, boost throughput with linger.ms/batch.size/compression, and guarantee zero duplicates on network retries.',
        $md$### 1. Inside a Kafka Producer Send Pipeline
```text
ProducerRecord(topic, key, value)
  -> [Serializer (JSON/Avro)]
  -> [Partitioner: murmur2(key) % numPartitions  (or Sticky Partitioner if key==null)]
  -> [RecordAccumulator (Per-Partition Memory Batches)]
  -> [Sender I/O Thread: Compress (lz4/zstd) + Send to Partition Leader Broker]
```

### 2. Choosing the Right Partition Key
- **With Key (`key = orderId` or `userId`):** All events for the same entity hash to the **same partition** → strict causal ordering (`OrderCreated` always arrives before `OrderCancelled`).
- **Watch Out for Hot Partitions!** Never use a low-cardinality key like `country="IN"` or `status="PAID"`—90% of traffic will hit 1 single partition while others sit idle!

### 3. Producer Reliability (`acks`) & Idempotence
| Setting | Behavior | Risk / Use Case |
|---|---|---|
| `acks=0` | Fire-and-forget (no broker wait) | Highest throughput, high data loss (non-critical click telemetry) |
| `acks=1` | Wait for **Leader** write only | Can lose data if Leader dies before followers replicate |
| `acks=all` (`-1`) | Wait for **Leader + ALL In-Sync Replicas (ISR)** | **Production default** for financial/order data |

- **Idempotent Producer (`enable.idempotence=true` — default since Kafka 3.0):** Assigns every producer a **Producer ID (PID)** and monotonic **Sequence Number** per partition. If a broker ACK times out and the producer retries, the broker recognizes the duplicate sequence number and discards it cleanly—**zero producer duplicates**!
- **Throughput Tuning:** Set `linger.ms=5–20`, `batch.size=32KB–64KB`, and `compression.type=lz4` (or `zstd`) for 3–5x throughput gains.$md$,
        'Intermediate',
        'To Revise',
        'tab-kafka,producers,acks,idempotence,partitioning',
        220
    ),
    (
        'Microservices & Kafka',
        'concept',
        '03. Consumers, Consumer Groups, Offset Commits & Rebalancing',
        'How Kafka scales consumption horizontally via Consumer Groups, tracks offsets in __consumer_offsets, and avoids Stop-the-World rebalance storms.',
        $md$### 1. The Golden Rule of Consumer Groups
Inside a single **Consumer Group**, **every partition is assigned to AT MOST ONE consumer instance at a time**:
```text
Topic "orders" (4 Partitions: P0, P1, P2, P3)
├── Consumer Group "billing-svc" (2 instances):
│     Consumer A <- [P0, P1]
│     Consumer B <- [P2, P3]
└── Consumer Group "analytics-svc" (1 instance):
      Consumer X <- [P0, P1, P2, P3]   (reads independently at its own offset!)
```
- **Scaling Ceiling:** Adding a 5th consumer to a 4-partition topic leaves the 5th consumer **completely idle**! Plan initial partition counts carefully (e.g., 6, 12, or 24 partitions).

### 2. Offset Tracking (`__consumer_offsets`)
- Disable `enable.auto.commit=true` in critical Spring Boot services! Auto-commit commits on a timer even if processing fails halfway → **silent data loss**.
- Use **Manual Commit (`AckMode.MANUAL_IMMEDIATE` or `RECORD`)**: process record → write to DB → commit offset!

### 3. Rebalancing & Avoiding Rebalance Storms
Whenever a consumer joins, crashes, or takes longer than `max.poll.interval.ms` (default 5 mins) between `poll()` calls, Kafka triggers a **Rebalance**:
- **Eager Rebalance (Legacy):** Revokes *all* partitions across *all* consumers ("Stop-the-World" pause!).
- **Cooperative Sticky Assignor (Modern Production Standard):** Incrementally revokes *only* the partitions that actually need to move—zero global pause!
- **Static Group Membership (`group.instance.id`):** Prevents unnecessary rebalances during quick rolling container restarts (< `session.timeout.ms`).$md$,
        'Intermediate',
        'To Revise',
        'tab-kafka,consumers,consumer-groups,rebalancing,offsets',
        230
    ),
    (
        'Microservices & Kafka',
        'concept',
        '04. Replication, ISR, High Watermark & Durability Trade-Offs',
        'How Kafka survives broker failures with Leader/Follower replication, In-Sync Replicas (ISR), min.insync.replicas, and High Watermark visibility.',
        $md$### 1. Leader & Follower Replication (`replication.factor = 3`)
```text
Partition 0 across 3 Brokers:
  Broker 1 [LEADER]   : [0][1][2][3][4]  <-- High Watermark = 3 (committed!)
  Broker 2 [FOLLOWER] : [0][1][2][3]     <-- In-Sync Replica (ISR)
  Broker 3 [FOLLOWER] : [0][1][2][3]     <-- In-Sync Replica (ISR)
```
- Producers write **only to the Partition Leader**; followers continuously pull batches from the Leader.
- **ISR (In-Sync Replicas):** The subset of replicas caught up within `replica.lag.time.max.ms` (default 30s).
- **High Watermark (HW):** The highest offset replicated to **every replica in the ISR**. Consumers are **never allowed to read past the High Watermark**, preventing them from reading uncommitted data that could disappear on a Leader crash!

### 2. The Production Durability Trinity (Memorize This!)
To guarantee **zero acknowledged data loss** even when 1 broker dies permanently:
1. **`replication.factor = 3`** (tolerates 1 planned maintenance + 1 unexpected failure)
2. **`min.insync.replicas = 2`** (if 2 brokers die leaving only 1 ISR, Leader rejects `acks=all` writes with `NotEnoughReplicasException` rather than risking silent data loss!)
3. **`acks = all`** + **`unclean.leader.election.enable = false`** (never elect an out-of-sync follower as Leader, choosing consistency over silently dropping committed messages).$md$,
        'Senior',
        'To Revise',
        'tab-kafka,replication,isr,high-watermark,durability',
        240
    ),
    (
        'Microservices & Kafka',
        'concept',
        '05. Kafka Storage Internals: Why Kafka Hits Millions of Events/Sec',
        'Log segments, sparse offset/time indexes, OS Page Cache, Linux sendfile() zero-copy transfer, and Log Compaction.',
        $md$### 1. How Can a Disk-Backed System Be Faster Than RAM Queues?
1. **Sequential Disk I/O:** Appending to the end of a file on modern SSD/HDD is orders of magnitude faster than random disk seeks—often matching sequential memory bandwidth!
2. **OS Page Cache (No Huge JVM Heap!):** Kafka intentionally gives the JVM only ~6 GB heap and lets the **Linux Kernel Page Cache** cache hot log segments directly in native RAM—avoiding massive Java GC pauses and keeping cache warm even across broker restarts.
3. **Zero-Copy Transfer (`sendfile()`):**
```text
Traditional Read/Send (4 copies, 4 context switches):
  Disk -> Kernel Buffer -> JVM User Space -> Kernel Socket Buffer -> NIC

Kafka Zero-Copy via Linux sendfile() (2 copies, ZERO JVM user-space copy!):
  Disk -> Kernel Page Cache =====================DMA=====================> NIC
```

### 2. Retention Policies: Delete vs. Log Compaction
- **Time/Size Retention (`cleanup.policy=delete`):** Splits each partition into segments (e.g., 1 GB) and deletes whole expired segments in `O(1)` (default 7 days).
- **Log Compaction (`cleanup.policy=compact`):** Retains **at least the latest value for every unique key** forever (and deletes keys with a `null` **tombstone** payload)—perfect for rebuilding a cache or `KTable` state from scratch!$md$,
        'Senior',
        'To Revise',
        'tab-kafka,internals,zero-copy,page-cache,compaction',
        250
    ),
    (
        'Microservices & Kafka',
        'concept',
        '06. Spring Boot + Spring Kafka & Schema Registry in Production',
        'Configuring KafkaTemplate, @KafkaListener concurrency, manual acknowledgments, JSON vs Avro/Protobuf with Schema Registry.',
        $md$### 1. Clean Spring Boot Producer & Consumer Pattern
```java
// Producer: key = orderId guarantees strict per-order event ordering!
kafkaTemplate.send("orders.events", order.id().toString(), event)
    .whenComplete((res, ex) -> {
        if (ex != null) log.error("Publish failed for order={}", order.id(), ex);
        else log.info("Published to partition={} offset={}",
            res.getRecordMetadata().partition(), res.getRecordMetadata().offset());
    });

// Consumer: concurrency matches partition count, manual ack ensures at-least-once safety
@KafkaListener(topics = "orders.events", groupId = "billing-service", concurrency = "3")
public void onOrderEvent(OrderEvent event, Acknowledgment ack) {
    billingService.processIdempotently(event);
    ack.acknowledge(); // Commit offset ONLY after DB transaction commits!
}
```

### 2. Why Schema Registry (Avro / Protobuf) Matters at Scale
With plain JSON, if Producer Team A renames `amount` → `totalAmount`, 5 downstream consumers crash silently in production at 3 AM!
- **Schema Registry** validates every schema against **Backward / Forward / Full Compatibility** rules before publishing, sends only a 4-byte Schema ID + compact binary payload over Kafka, and rejects breaking schema changes in CI before they ever hit production.$md$,
        'Core',
        'To Revise',
        'tab-kafka,spring-kafka,schema-registry,avro',
        260
    ),
    (
        'Microservices & Kafka',
        'concept',
        '07. Kafka Streams: Real-Time Stream Processing with KStream & KTable',
        'Building stateful real-time aggregations, joins, and windowed analytics directly in Spring Boot using Kafka Streams and RocksDB.',
        $md$### 1. What Is Kafka Streams?
Unlike Apache Spark or Flink (which require deploying and managing a separate compute cluster), **Kafka Streams is just a lightweight Java library** embedded directly inside your Spring Boot microservice—scaling automatically via standard Kafka Consumer Groups!

### 2. `KStream` vs. `KTable` vs. `GlobalKTable` (Stream-Table Duality)
```text
KStream (Event Log — Every record is an INSERT):
  ("alice", +100), ("alice", +50), ("bob", +20)  --> Full history of transactions

KTable (Changelog / Current State — Every record is an UPSERT by key):
  "alice" -> 150,  "bob" -> 20                   --> Latest snapshot per key
```
- **`KStream`:** Unbounded stream of immutable facts (clicks, payments, sensor pings).
- **`KTable`:** Partitioned materialized state table (user profile, latest account balance), backed locally by embedded **RocksDB** + a fault-tolerant Kafka **changelog topic**.
- **`GlobalKTable`:** Fully replicated to *every* app instance—ideal for small reference tables (currency rates, country codes) to join without co-partitioning!

### 3. Time Windowing for Real-Time Analytics
- **Tumbling Window:** Fixed, non-overlapping buckets (e.g., *orders per 5-minute interval*).
- **Hopping Window:** Fixed size with overlap (e.g., *5-min window advancing every 1 min*).
- **Session Window:** Dynamic inactivity-gap windows (e.g., *group user clicks until 15 min idle*).$md$,
        'Intermediate',
        'To Revise',
        'tab-kafka,kafka-streams,kstream,ktable,rocksdb',
        270
    ),
    (
        'Microservices & Kafka',
        'concept',
        '08. Error Handling, Non-Blocking Retries, Dead Letter Topics (DLT) & Consumer Lag',
        'Keeping partitions flowing smoothly when poison pills hit using @RetryableTopic, Dead Letter Topics, and consumer lag diagnostics.',
        $md$### 1. Never Block a Healthy Partition on One Poison Pill!
If offset `501` contains corrupted JSON and your consumer retries it indefinitely in-place, offsets `502..100,000` freeze behind it—causing **consumer lag to skyrocket**!

### 2. Non-Blocking Retry Topics + Dead Letter Topic (Spring Kafka `@RetryableTopic`)
```text
orders.events  --(fail)-->  orders.events-retry-0 (1s)
               --(fail)-->  orders.events-retry-1 (5s)
               --(fail)-->  orders.events-retry-2 (30s)
               --(fail)-->  orders.events-dlt     (Alert + Inspect + Replay!)
```
```java
@RetryableTopic(
    attempts = "4",
    backoff = @Backoff(delay = 1000, multiplier = 3.0),
    dltTopicSuffix = "-dlt",
    exclude = { DeserializationException.class, IllegalArgumentException.class }
)
@KafkaListener(topics = "orders.events", groupId = "billing-svc")
public void handle(OrderEvent event) { ... }
```
- **Fast-fail non-retryable bugs** (malformed JSON / validation errors) straight to DLT; retry only transient errors (DB deadlock, 503 downstream timeout).

### 3. Diagnosing Rising Consumer Lag (Checklist)
1. **Slow Downstream I/O:** Batch DB writes (`jdbcTemplate.batchUpdate`) or add caching.
2. **Partition Bottleneck:** Increase partition count & scale consumer instances up to `N = partitions`.
3. **GC / Poll Timeout Rebalance Loop:** Lower `max.poll.records` (e.g., from 500 → 100) so every poll batch finishes well within `max.poll.interval.ms`.
4. **Hot Key Skew:** Add salt or refine partition key distribution.$md$,
        'Intermediate',
        'To Revise',
        'tab-kafka,dlq,dlt,retryable-topic,consumer-lag',
        280
    ),
    (
        'Microservices & Kafka',
        'concept',
        '09. Delivery Semantics (At-Least-Once, EOS) & Transactional Outbox + CDC',
        'Solving the dual-write problem between PostgreSQL and Kafka cleanly with Transactional Outbox, Debezium CDC, and idempotent consumers.',
        $md$### 1. The 3 Delivery Guarantees
- **At-Most-Once:** Commit offset *before* processing. Fast, zero duplicates, **can lose messages on crash**.
- **At-Least-Once (Industry Workhorse):** Process → save to DB → commit offset. Zero lost messages, **rare duplicates on crash/rebalance** → pair with **Idempotent Consumers** (`processed_events(event_id PRIMARY KEY)`).
- **Exactly-Once Semantics (EOS):** Uses Kafka transactions (`transactional.id` + `isolation.level=read_committed`) so consume-transform-produce pipelines across Kafka topics execute atomically.

### 2. Defeating the Dual-Write Bug: Transactional Outbox + Debezium CDC
Never write to PostgreSQL and call `kafkaTemplate.send()` as two separate steps—a crash between them causes either a **lost event** or a **ghost event**!
```text
@Transactional (ONE atomic PostgreSQL commit!):
  1. INSERT INTO orders (...)
  2. INSERT INTO outbox_events (id, aggregate_id, payload)
         │
         ▼  (PostgreSQL Write-Ahead Log — WAL)
   [Debezium CDC Connector]  --->  [Kafka Topic: orders.events]  --->  [Idempotent Consumer]
```
- Because Debezium tails PostgreSQL's WAL asynchronously, there is zero polling overhead on the DB and 100% guarantee that every committed order emits its event!$md$,
        'Senior',
        'To Revise',
        'tab-kafka,outbox-pattern,debezium,cdc,eos',
        290
    ),
    (
        'Microservices & Kafka',
        'cheatsheet',
        '10. Apache Kafka Production Master Cheat Sheet',
        'Essential Kafka configs, producer/consumer tuning defaults, and architectural rules on one page.',
        $md$### Production-Safe Kafka Configuration Checklist
- **Broker / Topic:** `replication.factor=3`, `min.insync.replicas=2`, `unclean.leader.election.enable=false`, KRaft mode enabled.
- **Producer:** `acks=all`, `enable.idempotence=true`, `compression.type=lz4`, `linger.ms=10`, `delivery.timeout.ms=120000`.
- **Consumer:** `enable.auto.commit=false`, `AckMode.MANUAL_IMMEDIATE`, `partition.assignment.strategy=CooperativeStickyAssignor`, `max.poll.records=100` (for slow DB handlers).
- **Error Handling:** `@RetryableTopic` with exponential backoff + `-dlt` Dead Letter Topic + lag alerting.
- **Schema Governance:** Avro/Protobuf + Schema Registry with `BACKWARD` compatibility.
- **Database Integration:** Transactional Outbox + Debezium CDC + `UNIQUE(event_id)` consumer deduplication.$md$,
        'Core',
        'To Revise',
        'tab-kafka,cheatsheet,configuration',
        300
    ),
    (
        'Microservices & Kafka',
        'interview',
        '11. Apache Kafka Interview Q&A: Ordering, Scaling Partitions & Rebalance Storms',
        'High-frequency senior backend interview questions on Kafka internals and real-world failure modes.',
        $md$**Q1: If you increase a topic's partition count from 6 to 12, what breaks?**
- Key-based ordering! Because `murmur2(key) % 6 != murmur2(key) % 12`, new events for `order-42` will land on a **different partition** than earlier unread events for `order-42`, breaking strict ordering during the transition. Always over-provision partitions moderately up front (e.g., 12 or 24) or drain/migrate cleanly.

**Q2: A consumer group keeps rebalancing every 5 minutes and throughput collapses—why?**
- Almost always a **`max.poll.interval.ms` violation**: one poll batch (default 500 records) takes >5 minutes to process because of a slow downstream DB/API, so the Group Coordinator assumes the consumer is dead, evicts it, triggers a rebalance, and the reassigned consumer hits the exact same slow batch in an endless loop!
- **Fix:** Reduce `max.poll.records` (e.g., to 50), optimize/batch downstream writes, offload poison pills to DLT, and use `CooperativeStickyAssignor`.

**Q3: When should you choose RabbitMQ over Kafka?**
- Choose **RabbitMQ** for classic work queues with complex routing (topic/header exchanges), per-message TTL/priority queues, and immediate deletion after ACK. Choose **Kafka** for high-throughput event streaming, multi-consumer fan-out, event replay/auditing, and real-time stream processing.$md$,
        'Senior',
        'To Revise',
        'tab-kafka,interview,rebalancing,ordering',
        310
    ),

    -- =====================================================================
    -- 3. DEVOPS: DOCKER & KUBERNETES (TOPIC: 'Docker & CI/CD', TAG: 'tab-devops')
    -- =====================================================================
    (
        'Docker & CI/CD',
        'concept',
        '01. DevOps Culture, Lifecycle, Immutable Infrastructure & DORA Metrics',
        'What DevOps truly means beyond tools: CALMS principles, Infrastructure as Code, Pets vs Cattle, and the 4 DORA engineering metrics.',
        $md$### 1. What Problem Does DevOps Solve?
Historically, **Dev** was rewarded for shipping new features fast while **Ops** was rewarded for keeping servers stable—creating a "Wall of Confusion" where broken manual releases happened once a quarter at 2 AM!
**DevOps** unifies development, QA, security, and operations around automated pipelines, shared ownership, and rapid feedback:
```text
Plan -> Code -> Build -> Test (Automated) -> Release (Immutable Image) -> Deploy -> Operate -> Monitor
  ^________________________________________________________________________________________________|
```

### 2. Core Engineering Principles
- **Pets vs. Cattle (Immutable Infrastructure):** Never SSH into a live server to manually patch a JAR or edit a config file ("snowflake server"). Treat containers as disposable cattle—change code/Dockerfile in Git, build a new immutable image, and replace old instances cleanly.
- **Infrastructure as Code (IaC):** Declare networks, databases, Kubernetes manifests, and Docker Compose files in Git so environments are reproducible and peer-reviewed.

### 3. The 4 DORA Metrics (How Elite Engineering Teams Measure Delivery)
1. **Deployment Frequency:** How often code ships safely to production (Elite: on-demand, multiple times/day).
2. **Lead Time for Changes:** Time from `git commit` to running in production (Elite: <1 hour).
3. **Change Failure Rate (CFR):** % of deployments causing a production incident or rollback (Elite: <5%).
4. **Mean Time to Recovery (MTTR):** How fast service is restored after an incident (Elite: <1 hour).$md$,
        'Core',
        'To Revise',
        'tab-devops,devops,dora-metrics,immutable-infrastructure',
        10
    ),
    (
        'Docker & CI/CD',
        'concept',
        '02. Container Internals: Containers vs. VMs, Namespaces, cgroups & OverlayFS',
        'How Docker actually works under the hood on Linux—without magic—and why containers start in milliseconds instead of minutes.',
        $md$### 1. Virtual Machines vs. Containers
```text
VIRTUAL MACHINES (Hypervisor)            CONTAINERS (Docker / containerd)
+----------+ +----------+                +----------+ +----------+
|  App A   | |  App B   |                |  App A   | |  App B   |
|  Bins    | |  Bins    |                |  Bins    | |  Bins    |
| Guest OS | | Guest OS | <-- GBs RAM!   +----------+ +----------+
+----------+ +----------+                |   Container Runtime   |
|      Hypervisor       |                |    (Shared Linux      |
|       Host OS         |                |       Kernel!)        |
+-----------------------+                +-----------------------+
```
A container is **NOT a mini-VM**—it is simply an isolated **Linux process** sharing the host OS kernel, built on three Linux kernel primitives:
1. **Linux Namespaces (Isolation — "What you can see"):**
   - `pid`: Container sees its own process tree starting at PID 1.
   - `net`: Own virtual NIC, IP address, routing table, and ports.
   - `mnt`: Own isolated root filesystem.
   - `uts` / `ipc` / `user`: Own hostname, IPC, and UID mapping.
2. **Control Groups / cgroups (Limits — "What you can use"):** Caps CPU shares, RAM (`--memory=512m`), and disk I/O so one leaky Java container cannot starve the whole host!
3. **Union Filesystem (`OverlayFS`):** Stacks read-only image layers + one thin writable container layer on top using **Copy-on-Write (CoW)**—allowing 10 containers based on `eclipse-temurin:21-jre-alpine` to share the same base layers in memory and disk!$md$,
        'Core',
        'To Revise',
        'tab-devops,docker,linux-namespaces,cgroups,overlayfs',
        20
    ),
    (
        'Docker & CI/CD',
        'concept',
        '03. Production Dockerfiles: Multi-Stage Builds, Layer Caching & Image Optimization',
        'Shrinking a 750 MB Java/Node image down to ~150 MB, optimizing build cache hits, running non-root, and avoiding OOMKilled (Exit 137).',
        $md$### 1. Why Multi-Stage Builds Are Mandatory in Production
A naive single-stage Dockerfile ships Maven, JDK compilers, source code, and `.m2` caches into production (**700+ MB**, huge CVE attack surface!). A **Multi-Stage Build** discards everything except the compiled artifact:
```dockerfile
# Stage 1: Build (Full JDK + Maven — discarded after build!)
FROM maven:3.9-eclipse-temurin-21 AS builder
WORKDIR /build
COPY pom.xml .
RUN mvn -B dependency:go-offline        # <-- Cached unless pom.xml changes!
COPY src ./src
RUN mvn -B package -DskipTests

# Stage 2: Minimal Hardened Runtime (JRE Alpine only!)
FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S app && adduser -S app -G app
WORKDIR /app
COPY --from=builder /build/target/*.jar app.jar
USER app                                # <-- Non-root security!
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
```

### 2. Top 6 Production Docker Best Practices
1. **Order Layers From Least-to-Most Frequently Changed:** Copy `pom.xml` / `package-lock.json` and install dependencies *before* `COPY src/` so code edits rebuild in seconds!
2. **Always Write a `.dockerignore`:** Exclude `.git`, `node_modules`, `target`, `.env`, and logs to shrink build context and prevent accidental secret leaks.
3. **Pin Specific Base Image Tags (Never Bare `:latest`):** Use `eclipse-temurin:21.0.5-jre-alpine` or `gcr.io/distroless/java21-debian12` (zero shell = minimal attack surface!).
4. **Always Run Non-Root (`USER app`):** Limits blast radius if an app RCE vulnerability occurs.
5. **Use JSON Exec Form for `ENTRYPOINT`:** `["java", "-jar", "app.jar"]` ensures Java receives `SIGTERM` directly as PID 1 for graceful shutdown (shell form swallows `SIGTERM`!).
6. **Respect Container Memory Limits:** `-XX:MaxRAMPercentage=75.0` leaves 25% native RAM headroom for Metaspace & threads, preventing Linux OOMKiller (`Exit Code 137`).$md$,
        'Core',
        'To Revise',
        'tab-devops,docker,dockerfile,multistage,optimization,security',
        30
    ),
    (
        'Docker & CI/CD',
        'concept',
        '04. Docker Networking Deep Dive: Bridge, Host, None, Overlay & Embedded DNS',
        'Understanding how containers talk to each other, to the host, and across clusters—and why localhost inside a container traps beginners.',
        $md$### 1. The 4 Core Docker Network Drivers
```text
USER-DEFINED BRIDGE NETWORK ("hub-net" — Default for Docker Compose!)
  +-------------------+      Embedded DNS ("postgres" -> 172.18.0.2)      +-------------------+
  |  web (172.18.0.4) | ──http://api:8080──> [api (172.18.0.3)] ──5432──> | pg (172.18.0.2)   |
  +-------------------+                                                   +-------------------+
           ▲
    Host Port -p 3000:3000  (Only web exposed externally; pg stays private!)
```
| Driver | How It Works | When to Use |
|---|---|---|
| **User-Defined Bridge** | Isolated virtual switch (`docker0` style) **with built-in DNS service discovery** | **Standard** for multi-container apps on one host (`docker compose`) |
| **Default `bridge`** | Legacy network with **NO automatic DNS by container name** | Avoid in production; always create a custom bridge network |
| **Host (`--network host`)** | Shares the host machine's network stack directly (zero NAT overhead) | Ultra-low-latency Linux networking or host monitoring agents |
| **None (`--network none`)** | Completely disables networking (loopback only) | Offline batch processing / untrusted code sandboxes |
| **Overlay** | VXLAN encrypted mesh spanning **multiple Docker hosts** | Multi-node Docker Swarm clusters (Kubernetes uses CNI like Calico/Cilium) |

### 2. The #1 Beginner Networking Mistake
Inside Container A, `localhost` (`127.0.0.1`) refers strictly to **Container A itself**, NEVER to sibling Container B or your laptop! Always connect to sibling services via their **service name** (`jdbc:postgresql://postgres:5432/hub`) on a shared user-defined bridge network, and keep database ports unexposed on the host in production.$md$,
        'Intermediate',
        'To Revise',
        'tab-devops,docker,networking,dns,bridge',
        40
    ),
    (
        'Docker & CI/CD',
        'concept',
        '05. Persistent Storage (Volumes vs. Bind Mounts) & Docker Compose Orchestration',
        'Why containers are ephemeral, choosing Named Volumes vs Bind Mounts, and writing production-grade docker-compose.yml stacks with healthchecks.',
        $md$### 1. Why Containers Lose Data on Restart
A container's writable `OverlayFS` layer is **destroyed** when the container is removed. Databases (`PostgreSQL`, `Kafka`, `Redis`) MUST mount external storage:
- **Named Volumes (`pgdata:/var/lib/postgresql/data`):** Managed by Docker inside `/var/lib/docker/volumes/`. Portable, fast on macOS/Windows, safe for production databases.
- **Bind Mounts (`./src:/app/src`):** Maps an exact host folder into the container. Best for **local dev hot-reload** or injecting read-only config files (`:ro`).
- **`tmpfs` Mount:** Stored strictly in host RAM (never written to disk)—ideal for temporary secrets or ultra-fast scratch files.

### 2. Production-Grade `docker-compose.yml` Pattern
```yaml
services:
  postgres:
    image: postgres:16-alpine
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U hub -d hub"]
      interval: 5s
      timeout: 3s
      retries: 10
  api:
    image: ghcr.io/hkbharti/thelifelibrary-api:latest
    depends_on:
      postgres:
        condition: service_healthy   # <-- Waits for pg_isready, not just container start!
volumes:
  pgdata:
```
- **Pro Tip:** `depends_on` without `condition: service_healthy` only waits for the container process to spawn—not for PostgreSQL to finish booting! Always pair with `healthcheck`.$md$,
        'Core',
        'To Revise',
        'tab-devops,docker,volumes,docker-compose,healthcheck',
        50
    ),
    (
        'Docker & CI/CD',
        'concept',
        '06. Kubernetes Core Architecture: Control Plane vs. Worker Nodes',
        'Understanding the declarative reconciliation loop in Kubernetes: API Server, etcd, Scheduler, Controller Manager, Kubelet, and kube-proxy.',
        $md$### 1. Why Kubernetes? (What Docker Compose Cannot Do)
Docker Compose manages containers on **one single machine**. If that server dies, your app is down! **Kubernetes (K8s)** turns a fleet of machines into a **self-healing, declarative cluster**: you declare *"I want 3 replicas of `order-service`"* and Kubernetes continuously reconciles actual state to match desired state.

```text
+----------------------- CONTROL PLANE (The Brain) ------------------------+
|  [kube-apiserver] <---> [etcd (Distributed Raft KV Store — Source Truth)]|
|         │                                                                |
|   +-----+-------------------+-----------------------+                    |
|   ▼                         ▼                       ▼                    |
| [kube-scheduler]  [kube-controller-manager]  [cloud-controller-manager]  |
+-----------------------------+--------------------------------------------+
                              │ Watch / Sync (HTTPS)
          +-------------------+-------------------+
          ▼                                       ▼
+--- WORKER NODE 1 ---+                 +--- WORKER NODE 2 ---+
| [kubelet] [kube-proxy]                | [kubelet] [kube-proxy]
| [containerd]                          | [containerd]
|  (Pod A)   (Pod B)                    |  (Pod C)   (Pod D)
+---------------------+                 +---------------------+
```

### 2. Role of Every Component (Interview Classic!)
- **`kube-apiserver`:** The ONLY component that talks directly to `etcd`; every `kubectl` command and controller goes through its REST API (AuthN/AuthZ + Admission Control).
- **`etcd`:** Strongly consistent Raft key-value database storing the entire cluster state.
- **`kube-scheduler`:** Picks the optimal Worker Node for unscheduled Pods based on CPU/RAM requests, taints/tolerations, and affinity rules.
- **`kube-controller-manager`:** Runs reconciliation loops (if a Deployment expects 3 Pods and 1 node dies, it immediately creates a replacement Pod!).
- **`kubelet`:** Agent on every Worker Node that instructs `containerd` to start/stop containers and runs Liveness/Readiness probes.
- **`kube-proxy`:** Maintains iptables/IPVS/eBPF routing rules so Kubernetes `Service` IPs load-balance seamlessly across healthy Pods.$md$,
        'Intermediate',
        'To Revise',
        'tab-devops,kubernetes,architecture,control-plane,etcd',
        60
    ),
    (
        'Docker & CI/CD',
        'concept',
        '07. Kubernetes Workloads, Services & Ingress Networking',
        'Pods, ReplicaSets, Deployments, StatefulSets, Services (ClusterIP vs NodePort vs LoadBalancer), and Ingress Controllers.',
        $md$### 1. Core Workload Objects
- **Pod:** Smallest deployable unit (1+ tightly coupled containers sharing one IP and storage volume). Pods are **mortal**—never deploy bare Pods directly!
- **Deployment + ReplicaSet:** Manages stateless apps (Spring Boot APIs, Next.js Web) with declarative **Rolling Updates** (`maxUnavailable: 0`, `maxSurge: 1`) and instant `kubectl rollout undo`.
- **StatefulSet:** For stateful databases/brokers (Kafka, PostgreSQL) requiring stable network identities (`kafka-0`, `kafka-1`) and dedicated PersistentVolumeClaims (PVCs).
- **DaemonSet:** Runs exactly 1 Pod on every Worker Node (log shippers like FluentBit, Prometheus node-exporter).

### 2. How Traffic Reaches Your Pods (Service Types + Ingress)
Because Pod IPs change every restart, Kubernetes **Services** provide a stable virtual IP & DNS name (`order-service.prod.svc.cluster.local`) selecting Pods via **label selectors**:
```text
Internet --> [Ingress Controller (NGINX / ALB — TLS + Host/Path Routing)]
                 ├── /api/orders/**  --> [Service: order-svc (ClusterIP)]  --> [Pod 1, Pod 2, Pod 3]
                 └── /api/billing/** --> [Service: billing-svc (ClusterIP)]--> [Pod 4, Pod 5]
```
- **`ClusterIP` (Default):** Internal cluster-only IP—ideal for microservices & databases.
- **`NodePort`:** Opens a static port (`30000–32767`) on every node (mostly dev/testing).
- **`LoadBalancer`:** Provisions a cloud external LB (AWS NLB/ALB) per service (expensive if used for 20 services!).
- **`Ingress` / Gateway API:** One shared cloud Load Balancer doing L7 host/path routing + TLS termination for all services.$md$,
        'Intermediate',
        'To Revise',
        'tab-devops,kubernetes,pods,deployments,services,ingress',
        70
    ),
    (
        'Docker & CI/CD',
        'concept',
        '08. Deploying Spring Boot Microservices to Kubernetes (Probes, Config, HPA)',
        'Production Spring Boot K8s manifest essentials: Liveness/Readiness/Startup probes, resource requests/limits, ConfigMaps/Secrets, and HPA autoscaling.',
        $md$### 1. The 3 Essential Kubernetes Health Probes for Spring Boot
Enable Kubernetes probes in Spring Boot: `management.endpoint.health.probes.enabled=true`!
- **`startupProbe`:** Protects slow-starting JVMs during boot (e.g., Flyway migrations) so `livenessProbe` doesn't kill the Pod prematurely!
- **`readinessProbe` (`/actuator/health/readiness`):** Controls whether the Service **sends traffic** to this Pod. During `SIGTERM` graceful shutdown, readiness flips to `DOWN` immediately so zero new traffic hits a dying Pod!
- **`livenessProbe` (`/actuator/health/liveness`):** Checks if the JVM is deadlocked/broken—if it fails repeatedly, `kubelet` **restarts** the container. *(Never include external DB checks in liveness, or a brief DB blip will trigger a restart storm across all Pods!)*

### 2. Production Deployment Snippet
```yaml
spec:
  containers:
    - name: order-service
      image: ghcr.io/hkbharti/order-service@sha256:9f8a...
      resources:
        requests: { cpu: "250m", memory: "384Mi" }  # Guaranteed for scheduling
        limits:   { cpu: "1000m", memory: "512Mi" } # Hard ceiling (exceed RAM -> OOMKilled!)
      envFrom:
        - configMapRef: { name: order-config }
        - secretRef:    { name: order-secrets }
      readinessProbe:
        httpGet: { path: /actuator/health/readiness, port: 8080 }
        periodSeconds: 10
```
- **HPA (Horizontal Pod Autoscaler):** Automatically scales replicas (`minReplicas: 2`, `maxReplicas: 10`) when average CPU or custom HTTP RPS crosses target (e.g., 70%).$md$,
        'Senior',
        'To Revise',
        'tab-devops,kubernetes,spring-boot,probes,hpa',
        80
    ),
    (
        'Docker & CI/CD',
        'cheatsheet',
        '09. DevOps (Docker & Kubernetes) Master Cheat Sheet',
        'Essential daily Docker and kubectl commands plus container hardening checklist.',
        $md$### Essential Docker Commands
```bash
docker build -t app:v1 .                       # Build image from Dockerfile
docker compose up -d --build                   # Start & rebuild Compose stack
docker logs -f --tail=100 <container>          # Follow live logs
docker exec -it <container> sh                 # Open debug shell inside container
docker stats                                   # Live CPU/RAM usage per container
docker system prune -af --volumes              # Reclaim unused images/volumes
```
### Essential Kubernetes (`kubectl`) Commands
```bash
kubectl get pods,svc,ingress -n prod           # Inspect running workloads & networking
kubectl describe pod <pod-name> -n prod        # View scheduling events, probe failures & OOM reason
kubectl logs -f <pod-name> --previous          # Inspect logs from the CRASHED previous container!
kubectl rollout status deploy/order-svc        # Watch zero-downtime rolling update
kubectl rollout undo deploy/order-svc          # Instant 1-command rollback!
```$md$,
        'Core',
        'To Revise',
        'tab-devops,docker,kubernetes,cheatsheet,kubectl',
        90
    ),
    (
        'Docker & CI/CD',
        'interview',
        '10. DevOps Interview Q&A: PID 1 SIGTERM, Exit 137 OOMKilled & CrashLoopBackOff',
        'Real-world Docker and Kubernetes debugging scenarios asked in backend and DevOps interviews.',
        $md$**Q1: Why does graceful shutdown fail in Docker when using shell-form `ENTRYPOINT java -jar app.jar`?**
- Shell form spawns `/bin/sh -c "java -jar app.jar"` as **PID 1**. `/bin/sh` does **not** forward `SIGTERM` to child Java processes, so Spring Boot never drains in-flight requests and Docker hard-kills it with `SIGKILL` after 10 seconds! Always use JSON exec form: `ENTRYPOINT ["java", "-jar", "app.jar"]`.

**Q2: A Spring Boot Pod exits with `OOMKilled` (Exit Code 137) even though heap is set to 512 MB and K8s limit is 512 MiB—why?**
- A JVM consumes **Heap + Metaspace + Thread Stacks + Direct ByteBuffers + Code Cache**! If Heap alone uses 512 MB inside a 512 MiB cgroup limit, native memory pushes total RSS over 512 MiB and the Linux Kernel OOMKiller terminates it immediately. Fix: set `-XX:MaxRAMPercentage=75.0` (or raise K8s memory limit to 768 MiB).

**Q3: How do you systematically debug a Pod stuck in `CrashLoopBackOff`?**
1. Run `kubectl describe pod <name>` → inspect `Last State` (`OOMKilled`, `Error`, exit code) and `Events` (failed probes, missing ConfigMap/Secret).
2. Run `kubectl logs <name> --previous` → read the exact stack trace from the container just before it crashed (e.g., bad DB password, Flyway checksum mismatch, port conflict).$md$,
        'Intermediate',
        'To Revise',
        'tab-devops,interview,docker,kubernetes,debugging',
        100
    ),

    -- =====================================================================
    -- 4. CI/CD: GITHUB ACTIONS, JENKINS & GITLAB (TOPIC: 'Docker & CI/CD', TAG: 'tab-cicd')
    -- =====================================================================
    (
        'Docker & CI/CD',
        'concept',
        '01. CI/CD Foundations: Continuous Integration, Delivery vs. Deployment & Artifact Promotion',
        'Understanding the exact difference between CI, Continuous Delivery, and Continuous Deployment, and the golden "Build Once, Deploy Everywhere" rule.',
        $md$### 1. CI vs. Continuous Delivery vs. Continuous Deployment
```text
Continuous Integration (CI):
  [Git Push / PR] -> [Compile] -> [Unit + Integration Tests] -> [Static Analysis / Lint]
                                                                        │
Continuous Delivery (CD — Manual prod approval gate):                   ▼
                                 -> [Build Immutable Image] -> [Staging Smoke Test] -> [Manual Approve] -> [Prod]

Continuous Deployment (Fully automated to prod on green checks):
                                 -> [Build Immutable Image] -> [Staging Smoke Test] ---------------------> [Prod]
```

### 2. The Golden Rule of Release Engineering: "Build Once, Promote Everywhere"
- **Anti-Pattern:** Rebuilding a brand-new JAR/Docker image separately for `staging` and `prod`—a dependency patch version or base image change between builds means **what you tested in staging is NOT what you shipped to prod!**
- **Best Practice:** Build the Docker image **once**, tag it with the immutable **Git commit SHA** (`ghcr.io/org/api:89596f0`), run integration & container smoke tests against **that exact image**, push it to a container registry, and promote the identical **SHA digest** from staging → production (injecting only runtime env vars).$md$,
        'Core',
        'To Revise',
        'tab-cicd,cicd,fundamentals,artifacts',
        210
    ),
    (
        'Docker & CI/CD',
        'concept',
        '02. GitHub Actions Deep Dive: Workflows, Jobs, Matrix, Caching & OIDC Auth',
        'Mastering GitHub Actions YAML anatomy: triggers, concurrency groups, dependency caching, secrets, and secretless OIDC cloud authentication.',
        $md$### 1. Core Hierarchy of GitHub Actions (`.github/workflows/*.yml`)
```text
Workflow (YAML file triggered by push, pull_request, schedule, workflow_dispatch)
  └── Job 1: api-test (runs-on: ubuntu-latest — fresh ephemeral VM!)
  │     ├── Step 1: actions/checkout@v4
  │     ├── Step 2: actions/setup-java@v4 (with cache: maven)
  │     └── Step 3: mvn -B verify
  └── Job 2: web-build (runs in PARALLEL with Job 1!)
  └── Job 3: release (needs: [api-test, web-build] — runs ONLY if both pass!)
```

### 2. Power Features Every Engineer Should Use
- **Dependency Caching (`cache: maven` / `cache: npm` / BuildKit GHA cache):** Cuts CI build times from 6 minutes down to ~60 seconds.
- **Matrix Strategy (`strategy.matrix`):** Automatically test across Java `[17, 21]` or OS `[ubuntu-latest, windows-latest]` in parallel from one job definition.
- **Concurrency Cancellation:** Cancel stale PR runs when a developer pushes a quick follow-up commit:
```yaml
concurrency:
  group: ci-$md$ || chr(36) || '{{ github.workflow }}-' || chr(36) || '{{ github.ref }}' || $md$
  cancel-in-progress: true
```
- **Least-Privilege Permissions & OIDC:** Always declare explicit `permissions: { contents: read, packages: write }` at workflow top, and use **OIDC federation** (`id-token: write`) to obtain short-lived AWS/GCP/Azure tokens instead of storing long-lived static cloud keys in GitHub Secrets!$md$,
        'Core',
        'To Revise',
        'tab-cicd,github-actions,workflows,oidc,caching',
        220
    ),
    (
        'Docker & CI/CD',
        'concept',
        '03. Production GitHub Actions Pipeline for Spring Boot + Docker + GHCR',
        'Designing an end-to-end release pipeline with retryable Docker builds, ephemeral 3-container smoke tests, SHA-tagged GHCR publishing, and deploy hooks.',
        $md$### 1. Anatomy of a Bulletproof Release Pipeline
```text
[Push to main]
   │
   ├── 1. Compute immutable 12-char Git SHA tag (GITHUB_SHA::12)
   ├── 2. Build API & Web multi-stage Docker images (with retry loop for transient registry blips!)
   ├── 3. Boot ephemeral 3-container Compose Smoke Stack (Postgres + API + Web)
   │        • Verify /actuator/health -> UP & Flyway latest migration applied
   │        • Verify public SSR pages -> 200 OK & FTS search returns expected hits
   │        • Verify private owner tabs -> 307 redirect & anonymous /api/owner/** -> 401!
   ├── 4. Login & Push verified SHA + :latest images to GHCR (ghcr.io)
   └── 5. Trigger Render / Kubernetes Deploy Hook + Post-Deploy Health Check
```

### 2. Why Pre-Publish Container Smoke Tests Beat Unit Tests Alone
Unit tests mock HTTP layers and never test your `Dockerfile`, `.dockerignore`, Next.js Edge Middleware, Nginx config, or container-to-container DNS! Booting the **actual built images** against a real PostgreSQL 16 container for 30 seconds inside GitHub Actions catches broken middleware, missing runtime env vars, and Flyway errors **before** a single broken image ever reaches GHCR or production.$md$,
        'Intermediate',
        'To Revise',
        'tab-cicd,github-actions,docker,ghcr,smoke-test',
        230
    ),
    (
        'Docker & CI/CD',
        'concept',
        '04. Jenkins Architecture & Declarative Jenkinsfile Pipelines',
        'Controller/Agent architecture, Pipeline-as-Code (Jenkinsfile), parallel stages, credentials binding, shared libraries, and webhook triggers.',
        $md$### 1. Jenkins Controller–Agent Architecture
```text
[GitHub Webhook] ---> [Jenkins Controller (Schedules, UI, Credentials — NEVER run heavy builds here!)]
                              │
               +--------------+--------------+
               ▼                             ▼
      [Build Agent 1 (Docker/Maven)]  [Build Agent 2 (Node/K8s Ephemeral Pod)]
```

### 2. Clean Declarative `Jenkinsfile` (Pipeline-as-Code in Git)
```groovy
pipeline {
  agent any
  options { timeout(time: 20, unit: 'MINUTES'); disableConcurrentBuilds() }
  stages {
    stage('Build & Test') {
      parallel {
        stage('API Verify') { steps { sh 'mvn -f api/pom.xml -B verify' } }
        stage('Web Build')  { steps { sh 'npm --prefix web ci && npm --prefix web run build' } }
      }
    }
    stage('Docker Build & Smoke Test') {
      steps {
        sh 'docker build -t ghcr.io/org/api:$md$ || chr(36) || '{GIT_COMMIT.take(12)}' || $md$ ./api'
        sh './scripts/smoke-test-containers.sh'
      }
    }
    stage('Publish to GHCR') {
      when { branch 'main' }
      steps {
        withCredentials([usernamePassword(credentialsId: 'ghcr-creds', usernameVariable: 'U', passwordVariable: 'P')]) {
          sh 'echo "$P" | docker login ghcr.io -u "$U" --password-stdin && docker push ghcr.io/org/api:$md$ || chr(36) || '{GIT_COMMIT.take(12)}' || $md$'
        }
      }
    }
  }
  post {
    always  { cleanWs() }
    failure { echo 'Notify Slack/Teams with build URL & failed stage!' }
  }
}
```
- **Enterprise Scaling Tip:** Extract repeated Maven/Docker/SonarQube logic across 50 repos into a versioned **Jenkins Shared Library** (`@Library('company-ci@v2')`) so updating a security scanner fixes all 50 pipelines at once!$md$,
        'Intermediate',
        'To Revise',
        'tab-cicd,jenkins,jenkinsfile,declarative-pipeline,devops',
        240
    ),
    (
        'Docker & CI/CD',
        'concept',
        '05. GitLab CI/CD Architecture (.gitlab-ci.yml, Runners, Artifacts & DinD)',
        'How GitLab unifies Git, CI/CD, Container Registry, and Environment approvals inside one declarative .gitlab-ci.yml pipeline.',
        $md$### 1. Core GitLab CI/CD Concepts
- **`.gitlab-ci.yml`:** Single root YAML defining `stages`, `jobs`, `rules`, `cache`, and `artifacts`.
- **GitLab Runners:** Lightweight Go executors running jobs inside isolated Docker containers or Kubernetes Pods.
- **Artifacts vs. Cache (Common Interview Question!):**
  - **`cache`:** Speeds up builds across *different pipeline runs* (e.g., `.m2/repository`, `node_modules`)—best-effort, not guaranteed!
  - **`artifacts`:** Passes build outputs (compiled `.jar`, JUnit XML reports, coverage HTML) reliably from Stage 1 (`build`) to Stage 2 (`test`/`deploy`) inside the *same pipeline*.

### 2. Clean `.gitlab-ci.yml` for Spring Boot + Docker
```yaml
stages: [test, package, deploy]

maven_test:
  stage: test
  image: maven:3.9-eclipse-temurin-21
  cache:
    key: maven-$CI_COMMIT_REF_SLUG
    paths: [.m2/repository]
  script:
    - mvn -f api/pom.xml -B test

docker_publish:
  stage: package
  image: docker:27
  services: [docker:27-dind]
  rules:
    - if: '$CI_COMMIT_BRANCH == "main"'
  script:
    - docker login -u "$CI_REGISTRY_USER" -p "$CI_REGISTRY_PASSWORD" "$CI_REGISTRY"
    - docker build -t "$CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA" ./api
    - docker push "$CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA"

deploy_prod:
  stage: deploy
  environment: { name: production }
  when: manual   # <-- Continuous Delivery human approval gate!
  script:
    - ./scripts/deploy.sh "$CI_COMMIT_SHORT_SHA"
```$md$,
        'Intermediate',
        'To Revise',
        'tab-cicd,gitlab-ci,dind,artifacts,runners',
        250
    ),
    (
        'Docker & CI/CD',
        'concept',
        '06. Zero-Downtime Deployment Strategies & Expand-and-Contract DB Migrations',
        'Comparing Rolling, Blue-Green, and Canary releases, plus making Flyway schema migrations safe when Version N and Version N+1 run simultaneously.',
        $md$### 1. Deployment Strategies Compared
| Strategy | How Traffic Shifts | Rollback Speed | Cost / Risk |
|---|---|---|---|
| **Recreate** | Kill all old pods → start new pods | Slow (causes downtime!) | Dev/QA only |
| **Rolling Update** | Replace pods 1 by 1 after Readiness passes | Medium | Low cost; V1 & V2 **coexist simultaneously**! |
| **Blue-Green** | Boot full Green stack, test, flip LB 100% from Blue → Green | **Instant** (flip LB back!) | 2x infra during deploy |
| **Canary** | Route 5% → 25% → 100% traffic to new version while watching error/p99 metrics | **Instant** (drain canary) | Safest for high-traffic prod APIs |

### 2. Why Zero-Downtime Requires Expand-and-Contract DB Migrations (Flyway)
During a Rolling, Blue-Green, or Canary deploy, **Old Code (V1)** and **New Code (V2)** run against the **same live PostgreSQL database**! If a Flyway script drops or renames a column immediately, every running V1 container throws `PSQLException`!
```text
Phase 1 (EXPAND):   Flyway adds nullable/defaulted column -> Deploy V2 (dual-writes old+new, reads COALESCE)
Phase 2 (MIGRATE):  Backfill old rows in small batches; add NOT NULL with NOT VALID -> VALIDATE CONSTRAINT
Phase 3 (CONTRACT): Deploy V3 (reads/writes new column only) -> Subsequent Flyway drops old column safely!
```
- **Bonus PostgreSQL Lock Rule:** Always run `CREATE INDEX CONCURRENTLY` on large live tables so table writes are never blocked while building the index!$md$,
        'Senior',
        'To Revise',
        'tab-cicd,zero-downtime,blue-green,canary,flyway,expand-contract',
        260
    ),
    (
        'Docker & CI/CD',
        'concept',
        '07. CI/CD Security & Software Supply-Chain Hardening (DevSecOps)',
        'Protecting your build pipeline from supply-chain attacks: secret scanning, Trivy image CVE scans, pinned actions, SBOMs, and least-privilege tokens.',
        $md$### 1. Shifting Security Left Into Every Pull Request
```text
[PR Opened] -> [1. Secret Scan (Gitleaks)]
            -> [2. SAST & Dependency Audit (CodeQL / OWASP Dependency-Check)]
            -> [3. Container CVE Scan (Trivy — fail build on CRITICAL CVEs)]
            -> [4. Generate SBOM (Syft) & Sign Image (Cosign)]
```

### 2. Top 5 Pipeline Hardening Controls
1. **Never Echo or Bake Secrets:** Use CI masked secrets (`withCredentials` / `$md$ || chr(36) || '{{ secrets.* }}' || $md$`), never `ENV PASSWORD=...` in `Dockerfile` (which stays visible forever via `docker history`!).
2. **Least-Privilege `GITHUB_TOKEN`:** Default to `permissions: contents: read`; grant `packages: write` strictly to the single publish job.
3. **Guard Against PR Injection:** Never run `pull_request_target` with untrusted fork checkout + write secrets.
4. **Pin Third-Party Actions & Base Images:** Pin external Actions to a full commit SHA (or trusted major tag) and deploy container images by immutable SHA/digest.
5. **Protected Branches & Required Checks:** Require green CI (`api` + `web` + security scan) and code review before merging to `main`.$md$,
        'Senior',
        'To Revise',
        'tab-cicd,devsecops,trivy,supply-chain,security',
        270
    ),
    (
        'Docker & CI/CD',
        'cheatsheet',
        '08. CI/CD Master Cheat Sheet (GitHub Actions vs. Jenkins vs. GitLab)',
        'Side-by-side comparison of GitHub Actions, Jenkins, and GitLab CI/CD syntax plus a complete release gate checklist.',
        $md$### Platform Comparison Matrix
| Concept | GitHub Actions | Jenkins (Declarative) | GitLab CI/CD |
|---|---|---|---|
| **Config File** | `.github/workflows/*.yml` | `Jenkinsfile` (Groovy) | `.gitlab-ci.yml` |
| **Compute Unit** | Runner (`ubuntu-latest`) | Agent / Ephemeral K8s Pod | GitLab Runner |
| **Grouping** | `jobs` → `steps` | `stages` → `steps` | `stages` → `jobs` → `script` |
| **Secrets** | `$md$ || chr(36) || '{{ secrets.KEY }}' || $md$` / OIDC | `withCredentials([...])` | CI/CD Variables (Masked) |
| **Manual Gate** | Environment Protection Rules | `input message: 'Approve?'` | `when: manual` |
| **Best Fit** | Cloud-native GitHub repos | Complex enterprise / on-prem | Unified all-in-one DevSecOps |

### 6-Point Release Readiness Checklist
1. Deterministic lockfiles (`npm ci`, `mvn -B`) — never mutable installs in CI.
2. Real DB migration & integration tests (EmbeddedPostgres / Testcontainers).
3. Multi-stage non-root Docker build with `.dockerignore`.
4. Ephemeral container smoke test (health + public 200 + auth 401).
5. Immutable SHA-tagged image pushed to registry + CVE scan.
6. Graceful shutdown + automated post-deploy `/actuator/health` check.$md$,
        'Core',
        'To Revise',
        'tab-cicd,cheatsheet,github-actions,jenkins,gitlab',
        280
    ),
    (
        'Docker & CI/CD',
        'interview',
        '09. CI/CD Interview Q&A: Flaky Pipelines, Rollback vs. Roll-Forward & Secret Leaks',
        'Practical DevOps & release engineering interview scenarios with battle-tested answers.',
        $md$**Q1: A critical bug hits production 5 minutes after a release—do you Roll Back or Roll Forward?**
- **Immediate Recovery (Rollback):** Because we deploy **immutable SHA-tagged container images** and enforce **backward-compatible Expand-and-Contract DB migrations**, our first move is an instant **rollback** to the previous known-good image SHA (`kubectl rollout undo` or repointing Render) to restore SLA in <2 minutes!
- **Forward Fix:** Once production is healthy and bleeding has stopped, reproduce the bug in a regression test, fix it cleanly on a branch, pass the full CI + smoke gate, and **roll forward**. (Only roll forward directly if the bug is a trivial config/feature-flag flip faster than rollback.)

**Q2: Your CI build takes 22 minutes and fails randomly 20% of the time—how do you fix it?**
1. **Speed:** Parallelize independent jobs (`api` vs `web`), enable Maven/npm + Docker BuildKit layer caching, and split slow E2E tests into a separate nightly/post-merge gate.
2. **Flakiness:** Eliminate `Thread.sleep()` in tests (use `CountDownLatch` / `Awaitility` polling), isolate tests on random ports (`--server.port=0`) with fresh databases, add bounded retries strictly for external registry downloads (Docker Hub/GHCR), and quarantine flaky tests immediately so developers never lose trust in red builds.$md$,
        'Senior',
        'To Revise',
        'tab-cicd,interview,rollback,flaky-tests,zero-downtime',
        290
    )
)
INSERT INTO study_note (topic, kind, title, summary, content, difficulty, status, tags, sort_order)
SELECT topic, kind, title, summary, content, difficulty, status, tags, sort_order
FROM curriculum_notes c
WHERE NOT EXISTS (
    SELECT 1 FROM study_note s WHERE s.topic = c.topic AND s.title = c.title
);
