-- =========================================================================
-- COMPLETE SYSTEM DESIGN CURRICULUM (BEGINNER -> ADVANCED: LLD + HLD)
-- Synthesized from:
--   • Alex Xu — System Design Interview: An Insider's Guide (Ch 1–16)
--   • Concept && Coding (Shrayansh) — LLD & HLD
--   • ByteByteGo, Gaurav Sen, Piyush Garg, Coder Army, ByteMonk, Gate Smashers
-- Clean, chapter-free headings with ASCII diagrams, Java LLD code & trade-offs.
-- =========================================================================

-- Remove old starter System Design notes so there are zero duplicates
DELETE FROM study_note
WHERE topic = 'System Design'
  AND title IN (
      'Scalability Pillars: Load Balancing, Caching, Replication & Sharding',
      'CAP Theorem, PACELC & Consistency Models',
      'Back-of-the-Envelope Latency & Capacity Cheat Sheet',
      'Design a Distributed Rate Limiter (e.g., 100 req/min per API key)',
      'How do you handle Hot Partitions / the Celebrity Problem?'
  );

WITH sd_notes(topic, kind, title, summary, content, difficulty, status, tags, sort_order) AS (
    VALUES
    -- =====================================================================
    -- PHASE 1: FOUNDATIONS & INTERVIEW FRAMEWORK
    -- =====================================================================
    (
        'System Design',
        'concept',
        'Scale From Zero to Millions of Users (Architecture Evolution)',
        'Step-by-step evolution from a single server to a multi-region, sharded, stateless distributed architecture.',
        $md$### 1. The Scaling Journey (Single Box → Millions of Users)
```text
Stage 1: Single Server     [Client] -> [DNS] -> [Web + App + DB on 1 box]
Stage 2: Split Tiers       [Client] -> [Web Server] -> [SQL / NoSQL DB]
Stage 3: Horizontal Web    [Client] -> [Load Balancer] -> [Web1, Web2, ...] -> [Master DB -> Read Replicas]
Stage 4: Cache + CDN       [Client] -> [CDN (Static)] & [LB -> Stateless Web -> Redis Cache + DB]
Stage 5: Global Scale      [GeoDNS] -> [DC1 (US-East) / DC2 (EU)] -> [Sharded DB + Kafka MQ + Workers]
```

### 2. Key Architectural Decisions at Each Stage
- **Vertical vs Horizontal Scaling:** Vertical (bigger CPU/RAM) has a hardware ceiling and **Single Point of Failure (SPOF)**. Horizontal (more servers) provides failover + unlimited scale.
- **SQL vs NoSQL:** Default to **RDBMS (PostgreSQL/MySQL)** for relational data & ACID. Choose **NoSQL** (Key-Value, Document, Wide-Column, Graph) when you need ultra-low latency, unstructured/JSON data, or massive write throughput without joins.
- **Master-Slave DB Replication:** Writes go to **Master**; reads spread across **Read Replicas**. If Master fails, promote a replica (handle replication lag carefully!).
- **Stateless Web Tier:** Never store user sessions on local web server memory (avoids sticky-session headaches). Move session state to **Redis / Shared DB** so web servers can **auto-scale** freely.
- **Multi-Data Center (GeoDNS):** Route users to the nearest healthy DC; replicate data asynchronously across DCs for disaster recovery.
- **Decoupling with Message Queues:** Producers publish slow/async jobs (image processing, emails) to a queue; consumer workers scale independently based on queue depth.

### 8-Point Million-User Checklist
1. Keep web tier stateless · 2. Build redundancy at every tier · 3. Cache aggressively · 4. Support multiple data centers · 5. Serve static assets via CDN · 6. Shard the data tier · 7. Split into independent services · 8. Invest in logging, metrics, and CI/CD automation.$md$,
        'Core',
        'To Revise',
        'fundamentals,hld,scaling,stateless,cdn',
        10
    ),
    (
        'System Design',
        'concept',
        'Networking & Communication Protocols: DNS, HTTP, REST, gRPC, Polling & WebSockets',
        'How requests travel across the internet and how to pick the right client-server & service-to-service protocol.',
        $md$### 1. Life of a Request
```text
Browser -> DNS Lookup (IP) -> TCP 3-Way Handshake -> TLS Handshake -> HTTP Request -> LB -> Server -> Response
```
- **DNS:** Translates `api.site.com` → IP (`A`/`AAAA` records, `CNAME` aliases, cached via TTL).
- **TCP vs UDP:** **TCP** is reliable, ordered, connection-oriented (HTTP, DBs, payments). **UDP** is fast, connectionless, tolerates packet loss (video calls, gaming, DNS, QUIC/HTTP3).
- **HTTP Evolution:** `HTTP/1.1` (1 req per TCP conn, keep-alive) → `HTTP/2` (binary framing, multiplexing over 1 TCP conn, header compression) → `HTTP/3` (runs over **QUIC/UDP**, eliminates TCP head-of-line blocking).

### 2. Real-Time Server-to-Client Patterns
```text
Technique       Direction          How It Works                                Best For
──────────────  ─────────────────  ──────────────────────────────────────────  ──────────────────────────────
Short Polling   Client -> Server   Client asks every N sec ("Any updates?")    Simple low-scale dashboards
Long Polling    Client -> Server   Server holds request open until event/TTL   File sync notifications (Drive)
SSE             Server -> Client   Unidirectional HTTP stream (text/event)     Live stock tickers, AI streaming
WebSockets      Bi-directional     Full-duplex persistent TCP over port 443    Chat (WhatsApp), multiplayer
```

### 3. Service-to-Service APIs: REST vs GraphQL vs gRPC
- **REST (HTTP + JSON):** Public APIs, browser/CDN caching, universal tooling.
- **GraphQL:** Clients fetch exact nested fields in 1 round-trip (great for mobile + web BFF; watch for N+1 resolvers).
- **gRPC (HTTP/2 + Protobuf):** Binary, strongly typed, streaming, ultra-low latency — gold standard for **internal microservice-to-microservice** calls.$md$,
        'Core',
        'To Revise',
        'fundamentals,networking,protocols,websockets,grpc',
        20
    ),
    (
        'System Design',
        'cheatsheet',
        'Back-of-the-Envelope Estimation, Latency Numbers & Availability SLAs',
        'Powers of 2, Jeff Dean latency numbers, 9s of availability, and worked Twitter QPS/storage math.',
        $md$### 1. Powers of Two (Memory & Storage Units)
```text
2^10 = 1 Thousand = 1 KB    |    2^40 = 1 Trillion    = 1 TB
2^20 = 1 Million  = 1 MB    |    2^50 = 1 Quadrillion = 1 PB
2^30 = 1 Billion  = 1 GB    |    Seconds/day = 86,400 ≈ 10^5
```

### 2. Latency Numbers Every Engineer Should Know
- L1 cache reference: **~1 ns** · Main memory (RAM): **~100 ns**
- Compress 1 KB (Snappy/Zippy): **~2–10 µs** · SSD random read: **~16–100 µs**
- Same-datacenter network round-trip (Redis): **~0.5 ms**
- Disk seek (HDD): **~2–10 ms** · Indexed DB query: **1–5 ms**
- Cross-continent packet RTT (US ↔ Europe/India): **~150–250 ms**
- **Takeaways:** Memory is fast, disk seeks are slow, simple compression is cheap, cross-region calls are expensive!

### 3. Availability SLAs ("Nines")
```text
Availability   Downtime / Day    Downtime / Year
─────────────  ────────────────  ───────────────
99%   (2 nines) 14.40 minutes    3.65 days
99.9% (3 nines)  1.44 minutes    8.77 hours
99.99% (4 nines)  8.64 seconds   52.60 minutes
99.999% (5 nines) 864 ms          5.26 minutes
```

### 4. Worked Example: Twitter QPS & 5-Year Media Storage
- **Assumptions:** 300M MAU · 50% DAU = `150M` · 2 tweets/day · 10% have 1 MB media.
- **Write QPS:** `150M × 2 / 86,400 ≈ 3,500 QPS` · **Peak QPS (2×):** `~7,000 QPS`.
- **Media Storage/day:** `150M × 2 × 10% × 1 MB = 30 TB/day`.
- **5-Year Storage:** `30 TB × 365 × 5 ≈ 55 PB`.
- **Interview Tip:** Always round aggressively (`86,400 → 10^5`), write assumptions aloud, and label units (`MB` vs `GB`).$md$,
        'Core',
        'Reviewing',
        'fundamentals,estimation,latency,sla,cheatsheet',
        30
    ),
    (
        'System Design',
        'cheatsheet',
        '4-Step System Design Interview Framework (45-Minute Playbook)',
        'Structured time-boxed approach from Alex Xu Ch 3: Scope -> High-Level Blueprint -> Deep Dive -> Wrap Up.',
        $md$### 45-Minute Time Allocation
```text
[Step 1: 3–10m]  Clarify Requirements & Scope (Functional + Non-Functional + Scale)
      ↓
[Step 2: 10–15m] High-Level Design & Buy-In (APIs, Box Diagram, Core Data Flow, Math)
      ↓
[Step 3: 10–25m] Design Deep Dive (Bottlenecks, DB Schema, Sharding, Consistency, Edge Cases)
      ↓
[Step 4: 3–5m]   Wrap Up (Failure Modes, Monitoring/Alerts, Next 10× Scale Curve)
```

### Step-by-Step Checklist
1. **Understand the Problem (Never jump straight to solutions!):**
   - Ask: Mobile/Web? Core 2–3 features? DAU & Read:Write ratio? Strong vs Eventual consistency? Latency target?
2. **High-Level Design & Buy-In:**
   - Sketch end-to-end boxes (Client → LB → Stateless API → Cache → DB → Queue/Workers).
   - Walk through 1–2 concrete user flows and ask: *"Does this high-level flow align with what you'd like to focus on?"*
3. **Design Deep Dive:**
   - Don't boil the ocean — prioritize the 2–3 hardest parts (e.g., Hash/Base62 for TinyURL, Hybrid Fanout for News Feed, Presence + WebSockets for Chat).
   - Explicitly state **trade-offs** (there is no "perfect" design!).
4. **Wrap Up:**
   - Call out remaining SPOFs, operational metrics/logging, graceful degradation, and how to scale 10× further.

### Red Flags to Avoid
- Over-engineering early (jumping to Kafka + 12 microservices for 100 QPS).
- Thinking in silence instead of collaborating with the interviewer as a teammate.$md$,
        'Core',
        'Reviewing',
        'fundamentals,framework,interview,cheatsheet',
        40
    ),

    -- =====================================================================
    -- PHASE 2: LOW-LEVEL DESIGN (LLD) — CONCEPT && CODING (SHRAYANSH)
    -- =====================================================================
    (
        'System Design',
        'concept',
        'LLD Foundations: SOLID Principles & Object-Oriented Design in Java',
        'All 5 SOLID principles with Java examples, Composition over Inheritance, and UML class relationships.',
        $md$### 1. The 5 SOLID Principles (Memory Anchor for LLD Rounds)
- **S — Single Responsibility (SRP):** A class should have **only one reason to change** (don't mix `InvoiceCalculator`, `InvoicePrinter`, and `InvoiceRepository` in one class).
- **O — Open/Closed (OCP):** Open for **extension**, closed for **modification** (add `UpiPayment implements PaymentStrategy` instead of editing an `if/else` chain).
- **L — Liskov Substitution (LSP):** Subclasses must be safely substitutable for their base type without breaking behavior (e.g., `Bicycle` should not extend `EngineVehicle` and throw `UnsupportedOperationException`).
- **I — Interface Segregation (ISP):** Prefer small, role-specific interfaces (`Workable`, `Eatable`) over one fat interface forcing classes to implement dummy methods.
- **D — Dependency Inversion (DIP):** High-level modules depend on **abstractions (interfaces)**, not concrete implementations (inject `PaymentGateway` via constructor).

```java
// OCP + DIP in action (clean Java LLD)
interface PricingStrategy { BigDecimal calculate(Ticket ticket); }

class HourlyPricing implements PricingStrategy {
    public BigDecimal calculate(Ticket t) { return BigDecimal.valueOf(t.hours() * 20L); }
}

class BillingService {
    private final PricingStrategy strategy; // Depends on abstraction!
    BillingService(PricingStrategy strategy) { this.strategy = strategy; }
    BigDecimal bill(Ticket t) { return strategy.calculate(t); }
}
```

### 2. UML Class Relationships (Quick Notation)
```text
Inheritance (IS-A):    Car ──────▷ Vehicle
Interface (IMPLEMENTS): UpiPay - - ▷ PaymentStrategy
Association (USES):    Driver ────> Car
Aggregation (HAS-A):   Team ◇───── Player     (Player exists without Team)
Composition (OWNS):    House ◆──── Room       (Room dies with House)
```
**Golden LLD Rule:** Favor **Composition over Inheritance** — avoids rigid class explosion when combining behaviors (like vehicle types × pricing rules × payment methods).$md$,
        'Core',
        'To Revise',
        'lld,solid,oop,java',
        50
    ),
    (
        'System Design',
        'concept',
        'Essential GoF Design Patterns for LLD Interviews (With Java Code)',
        'Creational, Structural & Behavioral patterns from Shrayansh LLD: Strategy, Observer, Decorator, Factory, State, Proxy & CoR.',
        $md$### 1. Creational Patterns (Object Creation)
- **Singleton (Thread-Safe Double-Checked Locking):** One shared instance (Config, Connection Pool, Logger).
```java
class Registry {
    private static volatile Registry instance;
    private Registry() {}
    public static Registry getInstance() {
        if (instance == null) {
            synchronized (Registry.class) {
                if (instance == null) instance = new Registry();
            }
        }
        return instance;
    }
}
```
- **Factory / Abstract Factory:** Encapsulates `new` creation logic (`NotificationFactory.create("SMS")`) — keeps callers decoupled from concrete subclasses.
- **Builder:** Constructs complex immutable objects with many optional params (`HttpRequest.builder().url(...).timeout(5).build()`).

### 2. Structural Patterns (Object Composition)
- **Decorator:** Dynamically wraps an object to stack features without subclass explosion (Pizza + ExtraCheese + Jalapeno, Java `BufferedInputStream`).
- **Proxy:** Controls access to a real object — caching, auth check, lazy init, rate limiting (`Spring @Transactional` & AOP proxies!).
- **Adapter:** Converts one interface into another expected by clients (legacy XML payment SDK → modern JSON `PaymentGateway`).

### 3. Behavioral Patterns (Object Interaction — Most Asked in LLD!)
- **Strategy:** Swap interchangeable algorithms at runtime (Parking Fee Strategy, Cab Fare Strategy, Sorting/Eviction Policy).
- **Observer (Pub-Sub):** Notify N subscribers when subject state changes (`NotifyMe` stock alert, Event Bus).
- **Chain of Responsibility (CoR):** Pass request along a chain of handlers until handled (`Logger: INFO -> DEBUG -> ERROR`, ATM Cash Dispenser `2000 -> 500 -> 100`, Servlet Filters).
- **State:** Object changes behavior when internal state changes without giant `switch` blocks (Vending Machine: `Idle -> HasMoney -> Dispensing`, Order Lifecycle).$md$,
        'Intermediate',
        'To Revise',
        'lld,design-patterns,java,strategy,observer,state',
        60
    ),
    (
        'System Design',
        'interview',
        'LLD Case Studies Part 1: Parking Lot, Elevator System & Vending Machine',
        'Core objects, design patterns, concurrency handling, and Java class skeletons for top machine-coding rounds.',
        $md$### 1. Parking Lot System
- **Entities:** `ParkingLot` ◆→ `ParkingFloor` ◆→ `ParkingSpot` (`Compact`, `Large`, `EV`), `Vehicle`, `EntryGate`, `ExitGate`, `Ticket`, `Payment`.
- **Patterns:** **Strategy** (`SpotAllocationStrategy`: NearestEntrance / NearestElevator; `PricingStrategy`: Hourly / Flat), **Factory** (spot/vehicle creation), **Singleton** (`ParkingLot`).
- **Concurrency:** Multiple entry gates assigning the same spot simultaneously → guard spot claim with `ReentrantLock` / `synchronized` per floor or DB `SELECT ... FOR UPDATE SKIP LOCKED`.

### 2. Elevator System
- **Entities:** `ElevatorController`, `ElevatorCar` (id, currentFloor, direction, `State`: MOVING/IDLE), `InternalButton`, `ExternalButton`, `Display`.
- **Scheduling Strategy (LOOK Algorithm):** Serve all requests in the current direction up to the furthest pending floor, then reverse — avoids starvation! Use two PriorityQueues: `minHeap` (UP requests) & `maxHeap` (DOWN requests).
- **Dispatcher Strategy:** Odd-Even floors, Zone-based, or Minimum Seek Time across cars.

### 3. Vending Machine (State Pattern Showcase!)
```text
[IdleState] --insertCoin()--> [HasMoneyState] --selectItem()--> [DispensingState] --done--> [IdleState]
                                    │                                   │
                               cancel() -> refund                  outOfStock() -> refund
```
```java
interface VendingState {
    void insertCoin(VendingMachine vm, int amount);
    void selectProduct(VendingMachine vm, String code);
    void dispense(VendingMachine vm);
}
```
- **Why State Pattern shines:** Invalid actions (e.g., `dispense()` while `Idle`) simply throw/reject inside that state class — zero messy `if (state == ...)` spaghetti!$md$,
        'Intermediate',
        'To Revise',
        'lld,case-studies,parking-lot,elevator,vending-machine,java,interview',
        70
    ),
    (
        'System Design',
        'interview',
        'LLD Case Studies Part 2: BookMyShow, Splitwise & O(1) LRU Cache',
        'Seat-locking concurrency in BookMyShow, debt-simplification in Splitwise, and thread-safe O(1) LRU Cache in Java.',
        $md$### 1. BookMyShow (Ticket Booking & Concurrency)
- **Entities:** `City`, `Theatre`, `Screen`, `Show`, `ShowSeat` (`AVAILABLE`, `LOCKED`, `BOOKED`), `Booking`, `Payment`.
- **Hardest Problem — Double Booking Prevention:**
  1. User selects seats → acquire temporary **Seat Lock** (e.g., 10-min TTL in Redis `SET key userId NX EX 600` or DB `version` Optimistic Lock / `SELECT ... FOR UPDATE`).
  2. User completes payment → verify lock still belongs to user → mark `BOOKED` inside DB transaction.
  3. If payment fails or TTL expires → lock auto-releases so other users can book.

### 2. Splitwise (Expense Sharing)
- **Entities:** `User`, `Group`, `Expense`, `Split` (`EqualSplit`, `ExactSplit`, `PercentSplit`), `BalanceSheet`.
- **Patterns:** **Strategy + Factory** for `SplitValidator` (`Equal`, `Exact`, `Percentage` must sum to 100%).
- **Simplify Debts Algorithm:** Compute net balance per user (`+` owed money, `-` owes money), ignore `0`s, and greedily match largest creditor with largest debtor using two heaps (`maxHeap` + `minHeap`) to minimize total transactions.

### 3. O(1) LRU Cache (HashMap + Doubly Linked List)
```text
HashMap<Key, Node>  ──O(1)──►  [HEAD] ⇄ [Most Recent] ⇄ ... ⇄ [Least Recent] ⇄ [TAIL]
                                  ▲ insert on get/put              ▲ evict when full
```
```java
class LRUCache {
    private final int cap;
    private final Map<Integer, Node> map = new HashMap<>();
    private final Node head = new Node(0, 0), tail = new Node(0, 0);
    // get(k): if found, remove(node) + insertAfterHead(node) -> O(1)
    // put(k,v): update or insertAfterHead; if map.size() > cap -> evict tail.prev -> O(1)
}
```
- For multi-threaded LRU: wrap with `ReentrantReadWriteLock` or shard into `N` striped buckets (like `ConcurrentHashMap`) to reduce lock contention.$md$,
        'Intermediate',
        'To Revise',
        'lld,case-studies,bookmyshow,splitwise,lru-cache,java,interview',
        80
    ),

    -- =====================================================================
    -- PHASE 3: DISTRIBUTED SYSTEMS BUILDING BLOCKS (HLD CORE)
    -- =====================================================================
    (
        'System Design',
        'concept',
        'Load Balancing, Caching Strategies, CDN & Message Queues',
        'L4 vs L7 Load Balancers, Cache-Aside vs Write-Through/Back, Stampede/Penetration fixes, and async queues.',
        $md$### 1. Load Balancers (L4 vs L7)
- **L4 (Transport — TCP/UDP):** Routes by IP + Port without inspecting HTTP payload — ultra-fast, lower memory.
- **L7 (Application — HTTP/HTTPS):** Inspects URL paths (`/api/*`), headers, cookies — supports TLS termination, smart routing, and rate limiting.
- **Algorithms:** Round Robin, Weighted Round Robin, **Least Connections** (best when request times vary), IP Hash, Consistent Hashing.

### 2. Caching Patterns & Production Pitfalls
```text
Pattern          Read Path                      Write Path                      Trade-off
───────────────  ─────────────────────────────  ──────────────────────────────  ─────────────────────────────
Cache-Aside      App -> Cache -> (miss) -> DB   App writes DB + invalidates     Resilient, slight cold-miss
Write-Through    App -> Cache                   App -> Cache -> sync DB         Strong consistency, slower W
Write-Back       App -> Cache                   App -> Cache -> async flush DB  Ultra-fast W, data-loss risk
```
- **Eviction Policies:** **LRU** (Least Recently Used — default), **LFU** (Least Frequently Used), FIFO.
- **3 Must-Know Cache Pitfalls:**
  1. **Cache Stampede (Thundering Herd):** Hot key expires → 10k requests hit DB at once. *Fix:* Single-flight lock/mutex + jittered TTLs.
  2. **Cache Penetration:** Queries for non-existent IDs bypass cache every time. *Fix:* **Bloom Filter** or cache empty sentinel with short TTL.
  3. **Cache Avalanche:** Many keys expire simultaneously or Redis restarts. *Fix:* Randomize TTLs + Redis Cluster replication.

### 3. CDN & Message Queues
- **CDN (CloudFront / Akamai / Cloudflare):** Edge PoPs cache static assets (images, JS, video) close to users. Invalidate early via **versioned URLs (`img.png?v=2`)** or Purge APIs.
- **Message Queues (Kafka / RabbitMQ / SQS):** Absorb traffic spikes (backpressure), decouple producers/consumers, enable retries + Dead Letter Queues (DLQ).$md$,
        'Core',
        'To Revise',
        'hld,distributed-systems,load-balancer,caching,cdn,queues',
        90
    ),
    (
        'System Design',
        'concept',
        'Consistent Hashing, Virtual Nodes & Database Sharding',
        'Why modulo hashing fails on resize, SHA-1 Hash Ring mechanics, Virtual Nodes, and sharding trade-offs.',
        $md$### 1. Why Naive `hash(key) % N` Fails
When `N` changes from `4` to `3` (1 server crashes), almost **every key** remaps to a different server → massive cache miss storm / terabytes of DB data movement!

### 2. Consistent Hashing Ring (Alex Xu Ch 5)
```text
Hash Space: 0 .. 2^160 - 1 bent into a ring:
             k0 ──► s0
          ╭──────────────╮
         s3              s0      Lookup rule: Walk CLOCKWISE from hash(key)
          │   HASH RING  │       until hitting the first server node!
         s2              s1
          ╰──────────────╯
             k2 ◄── (if s1 dies, ONLY keys in (s0, s1] move to s2!)
```
- Adding/removing a server remaps only **`k / n`** keys on average!
- **Affected Key Range:** Start at the added/removed node and walk **counter-clockwise** until the previous node — only keys in that arc move.

### 3. Virtual Nodes (Solving Uneven Partitions & Hotspots)
- With few physical servers, ring arcs are uneven (one server might get 60% of keys!).
- **Fix:** Map each physical server to **100–200 Virtual Nodes** (`s0_0, s0_1, ..., s0_199`) around the ring → standard deviation drops to **5–10%**, and bigger servers can receive proportionally more vnodes!
- **Real-world users:** Amazon DynamoDB, Apache Cassandra, Discord, Akamai CDN, Google Maglev.

### 4. Database Sharding Challenges
- **Choosing a Sharding Key:** Must distribute writes/reads evenly (`user_id`, `tenant_id`).
- **3 Hard Problems:** (1) **Resharding** when a shard fills up (use Consistent Hashing), (2) **Celebrity / Hotspot Key** (give celebrities dedicated shards or key salting), (3) **Cross-Shard Joins** (avoid via denormalization or app-level scatter-gather).$md$,
        'Intermediate',
        'To Revise',
        'hld,distributed-systems,consistent-hashing,virtual-nodes,sharding',
        100
    ),
    (
        'System Design',
        'concept',
        'CAP Theorem, PACELC, Quorum Consensus & Microservices Patterns',
        'CP vs AP trade-offs, Quorum W + R > N, Vector Clocks, Gossip, Merkle Trees, Circuit Breaker, Saga & CQRS.',
        $md$### 1. CAP & PACELC Theorems
- **CAP:** During a **Network Partition (P)** (inevitable in real networks!), choose **CP** (reject writes to avoid stale data — e.g., Banking, etcd, ZooKeeper) or **AP** (serve possibly stale data, stay up — e.g., Dynamo, Cassandra, Shopping Cart). Pure CA does not exist in distributed networks.
- **PACELC:** Even when there is *no* partition (**E**lse), you still trade **Latency (L)** vs **Consistency (C)** because synchronous replication adds network RTT.

### 2. Quorum Consensus & Conflict Resolution (Dynamo / Cassandra)
- **`N`** = total replicas · **`W`** = write quorum · **`R`** = read quorum.
- **Strong Consistency Rule:** **`W + R > N`** (typically `N = 3, W = 2, R = 2`) guarantees at least 1 overlapping node has the latest write!
  - Fast reads: `R = 1, W = N` · Fast writes: `W = 1, R = N`.
- **Vector Clocks `D([S1, v1], [S2, v2])`:** Detects ancestor (safe overwrite) vs sibling (concurrent write conflict reconciled by client).
- **Failure Handling:**
  - **Detection:** Decentralized **Gossip Protocol** (heartbeat membership lists — no SPOF).
  - **Temporary Failure:** **Sloppy Quorum + Hinted Handoff** (next healthy node holds writes temporarily and hands back when down node recovers).
  - **Permanent Failure:** **Anti-Entropy with Merkle Trees** (compare root hashes down to differing buckets so only divergent keys sync!).

### 3. Essential Microservices Patterns (HLD)
- **API Gateway:** Single entry point for Auth, SSL termination, Rate Limiting, Routing.
- **Circuit Breaker (Resilience4j):** `Closed → Open` (fail fast when downstream errors spike) → `Half-Open` (probe recovery) — stops cascading failures.
- **Saga Pattern:** Distributed transactions across microservices via local txs + compensating rollback events (Choreography via Kafka or Orchestration).
- **CQRS:** Separate Write model (normalized SQL) from Read model (denormalized/Elasticsearch/Redis) when read & write patterns diverge wildly.$md$,
        'Intermediate',
        'To Revise',
        'hld,distributed-systems,cap,quorum,merkle-tree,microservices,saga',
        110
    ),
    (
        'System Design',
        'concept',
        'Distributed Key-Value Store Internals & Unique ID Generator (Snowflake)',
        'LSM-Tree Write/Read path (Commit Log, MemTable, SSTables, Bloom Filter) + 64-bit Twitter Snowflake IDs.',
        $md$### 1. Key-Value Store Storage Engine (Cassandra / LSM-Tree)
```text
WRITE PATH (Blazing Fast Sequential I/O):
  Client -> [1. Append Commit Log (Disk)] + [2. Write MemTable (RAM)] -> [3. Flush to Immutable SSTables (Disk)]

READ PATH:
  Client -> [1. Check MemTable (RAM)] --miss--> [2. Bloom Filter (skip SSTables without key!)] -> [3. Read SSTable]
```
- **Why LSM-Trees excel at heavy writes:** Turns random disk writes into sequential append-only I/O (Commit Log + flushed sorted SSTables + background compaction).
- **Bloom Filter:** Probabilistic bit-array that says *"Definitely NOT in this SSTable"* (`0` false negatives!) — saves unnecessary disk reads.

### 2. Distributed Unique ID Generator — Why Not Auto-Increment?
- Single DB `AUTO_INCREMENT` is a bottleneck & SPOF; Multi-Master (`+k`) breaks time-ordering across DCs; UUID is 128-bit & non-sortable (bad for B-Tree index locality!).

### 3. Twitter Snowflake 64-Bit ID Layout (Alex Xu Ch 7)
```text
┌──────┬───────────────────────────────────────────┬───────────────┬──────────────┬─────────────────┐
│ 1bit │                 41 bits                   │    5 bits     │    5 bits    │     12 bits     │
│  0   │       Timestamp (ms since epoch)          │ Datacenter ID │  Machine ID  │ Sequence Number │
└──────┴───────────────────────────────────────────┴───────────────┴──────────────┴─────────────────┘
  Sign      2^41 - 1 ms ≈ 69 years (time-sortable!)   32 DCs         32 nodes/DC    4,096 IDs/ms/node
```
- **Throughput:** `32 × 32 × 4,096 ≈ 4.19M unique sortable 64-bit numeric IDs/ms` with **zero cross-node coordination**!
- **Edge Case to Mention:** **Clock Skew (NTP)** — if a server clock drifts backward, either wait until the clock catches up (for small drift) or reject/alert to avoid duplicate IDs.$md$,
        'Intermediate',
        'To Revise',
        'hld,distributed-systems,lsm-tree,bloom-filter,snowflake,id-generator',
        120
    ),

    -- =====================================================================
    -- PHASE 4: CLASSIC HLD INTERVIEW CASE STUDIES (ALEX XU CH 4, 8–15)
    -- =====================================================================
    (
        'System Design',
        'interview',
        'Design a Distributed Rate Limiter',
        '5 rate-limiting algorithms compared, API Gateway placement, Redis + Lua atomicity, and HTTP 429 headers.',
        $md$### 1. Placement & High-Level Architecture
- Place server-side in **API Gateway / Middleware** (never trust client-side!) backed by **centralized Redis** so stateless gateway nodes share one counter.
```text
Client -> [API Gateway + Rate Limiter Middleware] <──(Lua script)──> [Redis]
                │                       │
             allowed                throttled
                ▼                       ▼
          [API Servers]         [429 Too Many Requests + X-Ratelimit-Retry-After]
```

### 2. Five Rate-Limiting Algorithms Compared
```text
Algorithm               How It Works                              Pros                     Cons
──────────────────────  ────────────────────────────────────────  ───────────────────────  ──────────────────────────
Token Bucket (Default)  Refill R tokens/s up to capacity B        Allows bursts, O(1) RAM  Tune 2 params (B, R)
Leaking Bucket          FIFO queue drained at fixed outflow rate  Smooth steady outflow    Bursts queue/drop new reqs
Fixed Window Counter    1 counter per fixed minute/second         Simple, O(1) RAM         2× burst at window edges!
Sliding Window Log      Redis Sorted Set of request timestamps    Exact rolling accuracy   High RAM (stores rejected)
Sliding Window Counter  Curr_cnt + Prev_cnt × overlap%            Smooth + O(1) RAM        Tiny approximation (0.003%)
```

### 3. Distributed Deep Dive (Interview Differentiators)
- **Race Condition Fix:** Concurrent `GET -> check -> INCR` loses updates! Execute check-and-decrement atomically inside a **single Redis Lua script** (or Sorted Set pipeline).
- **Response Contract:** Return `429 Too Many Requests` with `X-Ratelimit-Limit`, `X-Ratelimit-Remaining`, and `X-Ratelimit-Retry-After`.
- **Fail-Open vs Fail-Closed:** If Redis goes down, fail-open on storefront/checkout (stay available) vs fail-closed on `/login` (prevent brute force).$md$,
        'Intermediate',
        'To Revise',
        'hld,case-studies,rate-limiter,redis,lua,interview',
        130
    ),
    (
        'System Design',
        'interview',
        'Design a URL Shortener (TinyURL)',
        '100M URLs/day scale, 301 vs 302 redirect trade-off, Base62 vs Hash+Bloom Filter, and caching read path.',
        $md$### 1. Scope & Back-of-the-Envelope Math
- **Writes:** `100M URLs/day ≈ 1,160 write QPS`.
- **Reads (10:1):** `~11,600 read QPS` (heavily read-dominant → Redis cache!).
- **10-Year Storage:** `365B URLs × ~100 bytes ≈ 36.5 TB` (up to ~365 TB with metadata/indexes).
- **Short Code Length:** Base62 (`0-9, a-z, A-Z`): smallest `n` where `62^n ≥ 365B` is **`n = 7`** (`62^7 ≈ 3.5 trillion`!).

### 2. APIs & `301` vs `302` Redirect Trade-Off
- `POST /api/v1/data/shorten` `{ longUrl }` → returns `shortUrl`
- `GET /{shortCode}` → HTTP redirect (`Location: longUrl`)
- **`301 Permanent Redirect`:** Browser caches redirect → reduces server load (best for pure speed).
- **`302 Temporary Redirect`:** Every click hits our server first → **required if you need click analytics**!

### 3. Short Code Generation: Base62 vs Hash + Collision Resolution
```text
Approach                   Pros                                  Cons
─────────────────────────  ────────────────────────────────────  ──────────────────────────────────────
Hash (MD5/SHA1) + Trunc 7  Fixed length, unpredictable           Collisions! Needs DB check/Bloom Filter
Snowflake ID -> Base62     ZERO collisions, no DB lookup needed  Length grows with ID, slightly guessable
```

### 4. High-Level Read & Write Flow
```text
Write: Client -> LB -> API -> [Snowflake ID Gen] -> Base62 -> Write DB (id, short_url, long_url)
Read:  Client -> LB -> API -> [Redis Cache (hit: 302)] --miss--> [Read Replica DB] -> Populate Cache -> 302
```
- **Bonus Talking Points:** Rate limit `POST /shorten` to stop abuse, support custom aliases & TTL expiration, shard DB by `short_url` hash.$md$,
        'Core',
        'To Revise',
        'hld,case-studies,url-shortener,base62,caching,interview',
        140
    ),
    (
        'System Design',
        'interview',
        'Design a Web Crawler',
        '1B pages/month pipeline, URL Frontier (Priority Front Queues + Politeness Back Queues), robots.txt & Spider Traps.',
        $md$### 1. Scale & Four Core Requirements
- **Scale:** `1B pages/month ≈ 400 QPS` (`800 peak QPS`) · `500 KB/page` → `500 TB/month` → `30 PB` over 5 years.
- **4 Pillars:** **Scalability** (parallel downloaders), **Politeness** (don't DDoS any host), **Extensibility** (pluggable parsers), **Robustness** (handle traps/crashes).

### 2. End-to-End Architecture
```text
[Seed URLs] -> [URL Frontier] -> [HTML Downloaders] <-> [Cached DNS Resolver]
                                         │
                                  [Content Parser] -> [Content Seen? (Hash)] -> [Content Storage]
                                         │
                                  [Link Extractor] -> [URL Filter] -> [URL Seen? (Bloom Filter)] -> back to Frontier
```

### 3. Deep Dive: URL Frontier (Priority + Politeness!)
```text
[Input URLs] -> [Prioritizer (PageRank/Traffic)] -> Front Queues (f1..fn, biased selector)
                                                           │
                                                    [Back Queue Router + Host-to-Queue Map]
                                                           │
                                                    Back Queues (b1=wiki, b2=apple, ...) -> 1 Worker/host + delay!
```
- **Why BFS over DFS?** DFS gets trapped in infinitely deep paths; BFS + **Front Queues** prioritizes high-value domains while **Back Queues** enforce 1-request-at-a-time per host!
- **Performance & Safety:**
  - Cache `robots.txt` and **DNS lookups** locally (synchronous DNS takes 10–200ms and blocks threads).
  - Deduplicate ~29% duplicate web pages using **content hashes/fingerprints** and visited URLs with a **Bloom Filter**.
  - Defend against **Spider Traps** (`/foo/bar/foo/bar/...`) with max URL length + anomaly alerts.$md$,
        'Intermediate',
        'To Revise',
        'hld,case-studies,web-crawler,queues,bloom-filter,interview',
        150
    ),
    (
        'System Design',
        'interview',
        'Design a Scalable Notification System',
        'Multi-channel delivery (APNs, FCM, SMS, Email), isolated queues, deduplication, retries, templates & opt-in.',
        $md$### 1. High-Level Decoupled Architecture (Alex Xu Ch 10)
```text
[Services 1..N] -> [Notification Servers (Auth + Rate Limit + Opt-In Check)]
                          │                 │
                   [Cache + User DB]        ├──► [iOS PN Queue]  -> [Workers] -> [APNs]     -> iOS
                                            ├──► [Android Queue] -> [Workers] -> [FCM]      -> Android
                                            ├──► [SMS Queue]     -> [Workers] -> [Twilio]   -> SMS
                                            └──► [Email Queue]   -> [Workers] -> [SendGrid] -> Email
                                                                        │
                                                               [Notification Log DB + Analytics]
```

### 2. Why Separate Queues Per Channel?
- If the SMS provider (Twilio) slows down or goes offline, **only the SMS queue backs up** — iOS/Android push notifications and emails stay completely unaffected!
- Easy to swap regional providers (e.g., JPush/PushY where FCM is unavailable).

### 3. Reliability, Deduplication & User Experience
- **Prevent Data Loss:** Persist every event to **Notification Log DB** before/during dispatch + exponential-backoff **Retry Queue** → **Dead Letter Queue (DLQ)** + developer alert.
- **At-Least-Once + Deduplication:** True exactly-once delivery is impossible across distributed networks; check `event_id` in cache/DB before dispatching to drop duplicates.
- **User Controls & Safety:**
  - **Opt-In Settings Table** `(user_id, channel, opt_in)` checked before enqueuing.
  - **Frequency Capping / Rate Limiting:** Prevent notification fatigue so users don't disable permissions.
  - **Templates:** Reusable parameterized templates ensure consistent branding & fewer bugs.
  - **Event Tracking:** Track lifecycle `pending → sent → delivered → clicked / unsubscribed`.$md$,
        'Intermediate',
        'To Revise',
        'hld,case-studies,notification,queues,reliability,interview',
        160
    ),
    (
        'System Design',
        'interview',
        'Design a News Feed System (Facebook / Twitter / Instagram)',
        'Feed Publishing vs Retrieval flows, Hybrid Fanout (push + celebrity pull), ID-only feed cache & 5-layer caching.',
        $md$### 1. Two Core Flows
1. **Feed Publishing (`POST /v1/me/feed`):** Persist post to Post DB/Cache + trigger **Fanout Service** + Notification Service.
2. **Feed Retrieval (`GET /v1/me/feed`):** Read pre-computed post IDs from **News Feed Cache** → hydrate full user/post objects from User Cache + Post Cache + CDN media!

### 2. The Core Deep Dive: Hybrid Fanout (Solving the Celebrity Problem)
```text
Model               How It Works                             Pros                       Cons
──────────────────  ───────────────────────────────────────  ─────────────────────────  ──────────────────────────────
Fanout-on-Write     Push post_id to all friends' caches on   Instant O(1) feed reads    Hotspot for celebrities (50M
(Push)              publish via Message Queue + Workers                                 followers); wastes work on idle
Fanout-on-Read      Merge friends' recent posts at read      Zero wasted writes; no     Slower feed load time
(Pull)              time                                     celebrity hotspot
HYBRID (Winner!)    Push for normal users; Pull on read for celebrities (>100k followers) & merge at read time!
```

### 3. Feed Publishing & Retrieval Diagram
```text
Publish: User -> LB -> Web -> Post Service -> Post DB/Cache
                           └─► Fanout Service -> [Graph DB (friends)] + [User Cache (filter muted)]
                                      └─► [Message Queue] -> [Fanout Workers] -> [News Feed Cache <post_id, user_id>]

Retrieve: User -> LB -> Web -> News Feed Service -> [News Feed Cache (IDs)] -> Hydrate [User Cache + Post Cache] + CDN
```

### 4. Memory Optimization & 5-Layer Cache Architecture
- Store **only `<post_id, user_id>` IDs** (capped to latest ~500–1000 posts per user) in News Feed Cache — never duplicate full post text/images in every follower's feed!
- **5 Cache Layers:** (1) News Feed IDs · (2) Content (Hot + Normal) · (3) Social Graph (followers/following) · (4) Actions (liked/replied) · (5) Counters (like/reply counts).$md$,
        'Senior',
        'To Revise',
        'hld,case-studies,news-feed,fanout,caching,celebrity-problem,interview',
        170
    ),
    (
        'System Design',
        'interview',
        'Design a Real-Time Chat System (WhatsApp / Messenger / Discord)',
        'Stateless HTTP + Stateful WebSockets, ZooKeeper Service Discovery, KV message storage, multi-device sync & presence.',
        $md$### 1. Hybrid Architecture: Stateless + Stateful
- **Stateless HTTP Services (behind LB):** Login, signup, user profile, group management, **Service Discovery (ZooKeeper)** (picks best chat server by geo/load).
- **Stateful WebSocket Chat Servers:** Maintain persistent bi-directional connections for real-time send/receive.
- **Presence Servers:** Track online/offline green-dot status via WebSockets + heartbeats.

### 2. 1-on-1 Message Flow
```text
[User A] --WS--> [Chat Server 1] --(1. Snowflake ID)--> [Message Sync Queue] --> [KV Store (Cassandra/HBase)]
                                                               │
                                               ┌───(online)────┴────(offline)───┐
                                               ▼                                ▼
                                        [Chat Server 2] --WS--> [User B]   [Push Notification (APNs/FCM)]
```

### 3. Storage & Ordering Deep Dive
- **Why KV / Wide-Column Store (Cassandra/HBase) for Chat History?** 60B+ messages/day, 1:1 read:write ratio, easy horizontal scaling, fast recent-range scans. (Keep user profiles/groups in RDBMS!).
- **Data Models:**
  - 1-on-1: `message(message_id PK, message_from, message_to, content, created_at)`
  - Group: `group_message((channel_id, message_id) PK, user_id, content)` — `channel_id` is partition key!
- **Message Ordering:** Use **64-bit Snowflake IDs** (or per-channel local sequence) — never rely on `created_at` alone due to clock skew & simultaneous writes.
- **Multi-Device Sync:** Each device (phone, laptop) tracks its own `cur_max_message_id` and pulls all messages with `message_id > cur_max_message_id`.
- **Small Group Chat (≤500):** Copy message to each member's sync queue (inbox). **Large Channels (Discord/Slack):** Pull from shared channel timeline.

### 4. Online Presence (Heartbeat + Pub-Sub)
- Clients send a **heartbeat every 5s**; mark offline only if no heartbeat arrives for **30s** (prevents flapping when walking through tunnels!).
- Fanout status changes to friends via Pub-Sub channels (`A-B`, `A-C`); for huge groups, fetch presence on-demand when opening the group.$md$,
        'Senior',
        'To Revise',
        'hld,case-studies,chat-system,websockets,presence,cassandra,interview',
        180
    ),
    (
        'System Design',
        'interview',
        'Design a Search Autocomplete / Typeahead System',
        '24k QPS <100ms latency, O(1) Top-K Cached Trie, offline analytics pipeline, safety filter layer & smart sharding.',
        $md$### 1. Requirements & Estimation
- **Scale:** 10M DAU × 10 searches/day × 20 keystrokes → **`~24,000 QPS` (`48,000 peak QPS`)**.
- **Latency SLA:** Must respond in **`< 100 ms`** per keystroke to avoid UI stuttering.

### 2. Core Data Structure: Optimized Top-K Cached Trie
- Naive Trie lookup is `O(p) + O(c) + O(c log c)` (too slow to traverse entire subtree per keystroke!).
- **Two Optimizations → `O(1)` Lookup:**
  1. Cap max prefix length `p ≤ 50` → `O(1)`.
  2. **Cache Top-5 queries directly at every Trie node** (trade RAM for instant reads!):
```text
        root
         └─ [b]   -> Top-K: [best:35, bet:29, bee:20, be:15, buy:14]
             └─ [be] -> Top-K: [best:35, bet:29, bee:20, be:15, beer:10]
```

### 3. Two-Pipeline Architecture (Offline Build + Online Query)
```text
DATA GATHERING (Offline / Periodic):
  [Analytics Logs (1-in-N sampled)] -> [Aggregators] -> [Workers build Trie] -> [Trie DB (Mongo/KV)] -> [Trie Cache]

ONLINE QUERY (<100ms):
  Client (AJAX + Browser Cache max-age=3600) -> LB -> API -> [Filter Layer (block unsafe)] -> [Trie Cache (RAM)]
```
- **Why not update Trie on every search?** Billions of writes would thrash the read path! Rebuild snapshots periodically (weekly for general search; streaming Kafka/Flink window for trending news).
- **Content Safety (Delete):** Put a **Filter Layer** in front of Trie Cache to block hateful/dangerous suggestions immediately, then purge asynchronously on next rebuild.
- **Smart Sharding:** Don't shard alphabetically (`'c'` has 20× more queries than `'x'`). Use a **Shard Map Manager** based on historical frequency distribution (e.g., Shard 1: `'s'`, Shard 2: `'u'..'z'`).$md$,
        'Senior',
        'To Revise',
        'hld,case-studies,autocomplete,trie,caching,sharding,interview',
        190
    ),
    (
        'System Design',
        'interview',
        'Design YouTube (Video Streaming) & Google Drive (Cloud File Sync)',
        'DAG video transcoding, GOP chunking, HLS/DASH CDN cost optimization + Google Drive 4MB Block Servers & Delta Sync.',
        $md$### PART A: Design YouTube (Video Upload, Transcoding & Streaming)
```text
UPLOAD & TRANSCODE:
  Client --(1. Pre-signed S3 URL)--> [Original Blob Storage (S3)]
                                            │
  [Preprocessor (Split GOP)] -> [DAG Scheduler] -> [Resource Mgr] -> [Task Workers (360p/720p/1080p/Watermark/Thumb)]
                                                                            │
                                                   ┌────────────────────────┴──────────────────────┐
                                                   ▼                                               ▼
                                      [Transcoded S3 -> CDN (HLS/DASH)]         [Completion Queue -> Metadata DB/Cache]
```
- **Why Transcode?** Raw HD video is hundreds of GBs; convert into multiple bitrates/codecs (`H.264`/`VP9`/`HEVC`) for **Adaptive Bitrate Streaming (HLS / MPEG-DASH)**.
- **Key Optimizations:**
  - **Speed:** Client-side GOP chunk splitting (resumable parallel uploads) + Message Queues between Download/Encode/Upload stages.
  - **Safety:** Pre-signed S3 upload URLs, DRM (FairPlay/Widevine), AES encryption, visual watermarking.
  - **Cost (Long-Tail Distribution):** Only cache **popular videos on CDN**; serve unpopular/short tail videos from origin video servers or transcode on demand!

---

### PART B: Design Google Drive (Cloud Storage & Multi-Device Sync)
```text
UPLOAD: Client -> [Block Servers: Split 4MB -> Compress -> Encrypt -> Delta Sync] -> [S3 (Cross-Region)]
               └─► [API Servers] -> [ACID Metadata DB (User, File, File_Version, Block)] -> [Notification Service]

SYNC:   Other Devices <--(Long Polling: "file changed")-- [Notification Service] -> Fetch Metadata -> Download Changed Blocks
```
- **Delta Sync + Block Deduplication:** Split files into **4 MB blocks** with SHA-256 hashes. On edit, upload **only changed blocks** (saves mobile bandwidth) and deduplicate identical blocks across an account.
- **Strong Consistency:** Metadata DB MUST be an **ACID Relational DB** (invalidate cache on write) so two devices never see divergent file trees.
- **Conflict Resolution:** First write processed wins; second receives a sync conflict and sees both local + server copies to merge or override.
- **Why Long Polling over WebSockets?** File-change alerts are infrequent & unidirectional (server → client), making Long Polling simpler & cheaper than maintaining bi-directional WebSockets.
- **Cost Savings:** Cap retained versions + move inactive files to **Cold Storage (S3 Glacier)**.$md$,
        'Senior',
        'To Revise',
        'hld,case-studies,youtube,google-drive,dag,delta-sync,cdn,interview',
        200
    )
)
INSERT INTO study_note (topic, kind, title, summary, content, difficulty, status, tags, sort_order)
SELECT n.topic, n.kind, n.title, n.summary, n.content, n.difficulty, n.status, n.tags, n.sort_order
FROM sd_notes n
WHERE NOT EXISTS (
    SELECT 1 FROM study_note existing
    WHERE existing.topic = n.topic AND existing.title = n.title
);
