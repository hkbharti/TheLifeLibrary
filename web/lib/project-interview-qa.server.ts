// Server-only Interview Prep Q&A Bank — NEVER imported by Client Components.
// Only rendered in Server Components after verifying ownerSession() === true.

export type InterviewQaItem = {
  id: string;
  category: 'Architecture' | 'Security' | 'Concurrency' | 'Database' | 'Deep Dive' | 'Trade-offs' | 'DevOps';
  difficulty: 'Core' | 'Senior' | 'Grill-Me';
  question: string;
  answer: string;
  followUpTrap: string;
};

const PROJECT_INTERVIEW_QAS: Record<string, InterviewQaItem[]> = {
  'personal-knowledge-hub': [
    {
      id: 'tll-1',
      category: 'Security',
      difficulty: 'Senior',
      question:
        'Why did you proxy Auth0 OIDC and /api/owner/** through Next.js instead of storing a JWT in localStorage and calling Spring Boot directly from the browser?',
      answer:
        'Storing OAuth tokens in browser localStorage exposes them to any XSS script or compromised third-party package. Instead, I implemented a Backend-for-Frontend (BFF) first-party session proxy: Next.js proxies /oauth2/*, /login/oauth2/*, and /api/owner/** to Spring Boot using an HttpOnly, SameSite=Lax HUBSESSION cookie plus Spring Security CSRF tokens. The browser JavaScript never touches a raw access token, third-party cookie restrictions in Safari/Chrome never break auth, and Spring Security enforces strict owner-subject matching on every /api/owner/** call.',
      followUpTrap:
        'If an interviewer asks "What happens if an attacker triggers a cross-site POST from another tab?", explain that SameSite=Lax blocks cross-site POST cookies AND Spring Security requires the synchronized X-XSRF-TOKEN header fetched from /api/owner/session.',
    },
    {
      id: 'tll-2',
      category: 'Security',
      difficulty: 'Core',
      question:
        'How do you guarantee a private Vault draft, personal reading journal, or quit-habit never accidentally leaks to a public recruiter?',
      answer:
        'I enforce defense-in-depth across three separate layers rather than relying only on UI conditionals: (1) Next.js Edge Proxy (web/proxy.ts) redirects unauthenticated visits to /habits, /study, /journal, and /review with 307; (2) Spring Security (OwnerSecurity.java) returns 401/403 on all /api/owner/** endpoints unless the OIDC/JWT subject exactly matches hub.owner and is unexpired; and (3) every /api/public/** SQL query explicitly filters WHERE published_at <= CURRENT_TIMESTAMP or WHERE is_private = false, and BookController strips chapters and sessions at the DTO layer. Automated JUnit integration tests (VaultTest, BooksAndHabitsTest) and CI smoke tests assert these gates on every push.',
      followUpTrap:
        'Expect: "What if someone guesses a draft note slug and visits /vault/my-secret-draft?" Answer: getNoteForViewer(slug, false) hits GET /api/public/notes/{slug}, which filters published_at <= CURRENT_TIMESTAMP and returns 404 Not Found—never 403—so it does not even reveal whether the draft exists.',
    },
    {
      id: 'tll-3',
      category: 'Concurrency',
      difficulty: 'Grill-Me',
      question:
        'Why did you use pessimistic locking (SELECT ... FOR UPDATE) for book reading sessions, but optimistic locking (version column) for Vault notes?',
      answer:
        'They have completely different contention and duration profiles. Logging a reading session is a short, millisecond-scale transaction that increments book_item.current_page and may flip status to Completed. Two rapid concurrent requests (e.g., mobile + desktop or double-click) would suffer a classic lost update without serialization, so SELECT ... FOR UPDATE inside @Transactional locks only that single book row for a few milliseconds. By contrast, editing a Markdown Vault note takes minutes across tabs—holding a database row lock while a human types is an anti-pattern. Optimistic locking via a version integer (UPDATE ... WHERE id = :id AND version = :expectedVersion) lets readers/writers proceed lock-free and returns HTTP 409 Conflict with a diff viewer if stale.',
      followUpTrap:
        'Expect: "Could SELECT ... FOR UPDATE deadlock here?" Answer: Each session transaction locks exactly one row in book_item by primary key before inserting into book_session, so there is no multi-row lock ordering cycle—deadlocks cannot occur.',
    },
    {
      id: 'tll-4',
      category: 'Database',
      difficulty: 'Senior',
      question:
        'You built unified search across 6 domains using PostgreSQL GIN indexes instead of Elasticsearch. Where does PostgreSQL FTS shine, and when would you migrate to Elasticsearch or pgvector?',
      answer:
        'For up to hundreds of thousands of personal/team documents, PostgreSQL GIN indexes on weighted tsvector columns (A for title, B for tags/topic, C for body) deliver sub-5ms ranked search via websearch_to_tsquery and ts_rank—with zero extra RAM footprint, zero CDC/dual-write sync bugs, and full ACID consistency with RBAC filters (published_at <= CURRENT_TIMESTAMP). I validated retrieval quality with SearchRelevanceTest achieving 100% Hit@3. I would only add Elasticsearch/OpenSearch if we needed multi-tenant sharding across tens of millions of documents, fuzzy typo tolerance at scale, or complex faceted aggregations—and for semantic meaning search, I would first layer pgvector HNSW inside the same PostgreSQL database.',
      followUpTrap:
        'Expect: "What is the write penalty of 7 GIN indexes?" Answer: GIN updates are slower than B-Tree writes because inverted posting lists must be merged, which PostgreSQL amortizes via its fastupdate pending list—totally negligible for a read-heavy knowledge hub.',
    },
    {
      id: 'tll-5',
      category: 'Architecture',
      difficulty: 'Senior',
      question:
        'How does your Habit Tracker calculate streaks accurately across midnight rollovers and backdated edits without a nightly batch cron job?',
      answer:
        'Stored streak counters drift whenever a cron job fails, a user backdates yesterday\'s workout, or a server runs in UTC while the user lives in IST (Asia/Kolkata). Instead, HabitController stores raw immutable habit_session rows and derives currentStreak, longestStreak, loggedToday, and 7-day rolling totals at read time using an injected java.time.Clock anchored to hub.timezone (Asia/Kolkata). It fetches habits and aggregated daily session summaries in 2 flat SQL queries (avoiding N+1 queries), ignores future-dated sessions, and handles quit-habit slips deterministically. I proved midnight rollover accuracy in BooksAndHabitsTest using a mutable Clock advancing from 23:50 IST to 00:10 IST and +8 days.',
      followUpTrap:
        'Expect: "Doesn\'t computing streaks on read get slow if a user has 10 years of sessions?" Answer: A user has at most 3,650 days in 10 years—aggregating by (habit_id, session_date) with an index takes <2ms, and if it ever grew to millions of users we could cache daily materialized rollups per user.',
    },
    {
      id: 'tll-6',
      category: 'Deep Dive',
      difficulty: 'Senior',
      question:
        'Walk me through your Java 21 Token Bucket rate limiter. How is it thread-safe, and what breaks if you scale to 3 Spring Boot instances?',
      answer:
        'PublicRateLimitFilter uses a ConcurrentHashMap keyed by client IP mapping to a Bucket object whose tryConsume() method is synchronized per-bucket (so different IPs never block each other). On each request, it calculates elapsed nanoseconds via System.nanoTime() (monotonic, immune to wall-clock NTP jumps), refills tokens proportionally up to capacity, deducts 1 token if available, and emits X-RateLimit-Limit, X-RateLimit-Remaining, and 429 + Retry-After RFC 7807 JSON when empty. Because it lives in JVM memory, it works great on a single Render instance, but across 3 horizontally scaled replicas each instance would have its own local bucket (allowing up to 3x burst). To scale horizontally, I would move the bucket state into Redis using an atomic Lua script executing refill-and-decrement in a single round trip.',
      followUpTrap:
        'Expect: "Why System.nanoTime() instead of System.currentTimeMillis()?" Answer: currentTimeMillis() can jump backward during NTP clock adjustments, which would freeze or miscalculate token refills; nanoTime() is strictly monotonic.',
    },
    {
      id: 'tll-7',
      category: 'Database',
      difficulty: 'Core',
      question:
        'You have 23 Flyway migrations (V1–V23). How do you ensure migrations are safe in production and never break a running deployment?',
      answer:
        'Every migration is strictly forward-only, immutable once deployed, and written idempotently (IF NOT EXISTS, ON CONFLICT DO NOTHING, WHERE NOT EXISTS) so schemas evolve safely. For zero-downtime compatibility, I follow expand-and-contract: add nullable or defaulted columns first (like important_quotes DEFAULT \'[]\' or chapter_order DEFAULT 0), deploy code that handles both old and new rows, and backfill safely. Every migration chain from V1 to V23 is tested from scratch on every build against real EmbeddedPostgres in JUnit AND inside a real PostgreSQL 16 Docker container during our 3-container CI smoke test.',
      followUpTrap:
        'Expect: "What if V23 fails halfway on production PostgreSQL?" Answer: PostgreSQL supports transactional DDL, so Flyway runs each SQL migration inside a transaction—if a statement fails, the entire V23 migration rolls back cleanly without leaving a half-altered schema.',
    },
    {
      id: 'tll-8',
      category: 'DevOps',
      difficulty: 'Core',
      question:
        'Why did you build an immutable GHCR + 3-container smoke-test pipeline instead of letting Render build directly from Git?',
      answer:
        'Letting a PaaS rebuild from source means the exact artifact you tested in CI is not the artifact deployed to production. In release.yml, GitHub Actions builds multi-stage non-root Docker images once, boots an ephemeral 3-container Compose stack (PostgreSQL 16 + Spring Boot API + Next.js Web), and runs smoke-test-containers.sh checking Actuator health, Flyway V23 telemetry, FTS search, public SSR 200s, owner tab 307 redirects, and anonymous /api/owner/** 401 gates. In fact, this exact smoke gate caught a real Next.js proxy middleware regression before a broken image was ever pushed to GHCR or Render.',
      followUpTrap:
        'Expect: "How do you handle a bad production release?" Answer: Because every image is tagged with its immutable 12-character Git SHA in GHCR, rolling back is simply repointing Render to the previous known-good SHA tag with zero rebuild time.',
    },
  ],

  'cpu-scheduling-visualizer': [
    {
      id: 'cpu-1',
      category: 'Deep Dive',
      difficulty: 'Senior',
      question:
        'How did you architect the simulation engine to support 6 different OS scheduling policies (FCFS, SJF, SRTF, Round Robin, Priority, MLQ) without duplicating loop and metric logic?',
      answer:
        'I separated the discrete-tick simulation loop and metrics/trace collector from the policy selection strategy (Strategy Pattern). Each tick processes newly arrived processes into the ready queue, checks preemption/quantum expiration according to the active policy, handles context-switch countdown ticks if the running PID changes, and records structured timeline intervals (CPU, IDLE, CONTEXT_SWITCH) plus ordered trace events (ARRIVED, DISPATCHED, PREEMPTED, QUANTUM_EXPIRED, COMPLETED). Finally, a shared metrics calculator derives Completion, Turnaround (CT - AT), Waiting (TAT - BT), Response Time (First Dispatch - AT), CPU Utilization, and Throughput uniformly across all 6 policies.',
      followUpTrap:
        'Expect: "What is the time complexity when running 1,000 processes?" Answer: Using a PriorityQueue (min-heap) for SJF/SRTF/Priority and an ArrayDeque for FCFS/RR keeps each scheduling decision O(log N) or O(1), well under a few milliseconds even for 1,000 processes.',
    },
    {
      id: 'cpu-2',
      category: 'Trade-offs',
      difficulty: 'Core',
      question:
        'Why is modeling context-switch cost critical when benchmarking Round Robin quanta (e.g., Q=1 vs Q=2 vs Q=4)?',
      answer:
        'Without context-switch cost, shrinking the Round Robin time quantum to 1 always looks optimal for interactive response time. In real operating systems, saving/restoring registers, flushing TLBs, and polluting L1/L2 CPU caches consumes real CPU cycles. When my simulator adds even a 1-unit context-switch overhead, Q=1 causes severe thrashing—CPU utilization drops sharply and average turnaround time explodes—whereas Q=2 or Q=4 balances responsiveness against switching overhead, matching the classic OS rule of thumb that 80% of CPU bursts should finish within one quantum.',
      followUpTrap:
        'Expect: "When does Round Robin degenerate into FCFS?" Answer: Whenever the time quantum is larger than the maximum process burst time in the workload.',
    },
    {
      id: 'cpu-3',
      category: 'Architecture',
      difficulty: 'Senior',
      question:
        'How do you protect POST /api/v1/simulations from abusive payloads (e.g., a process with burst time 10,000,000 causing an OOM or CPU DoS)?',
      answer:
        'The REST API strictly validates input bounds before entering the engine: maximum 1,000 processes, maximum 10 policies per batch comparison, non-negative arrival times, positive bounded burst times, valid quantum >= 1, and non-negative context-switch cost. Violating any constraint immediately fails fast with HTTP 400 Bad Request before allocating timeline arrays, preventing CPU exhaustion and heap OOM.',
      followUpTrap:
        'Expect: "How would you handle a simulation with burst times of 10^9 without looping tick-by-tick?" Answer: Switch from unit-tick stepping to event-driven time jumping using a priority queue of next events (next arrival, burst completion, or quantum expiry), advancing clock directly to min(nextEventTime).',
    },
    {
      id: 'cpu-4',
      category: 'Deep Dive',
      difficulty: 'Core',
      question:
        'Explain the FCFS Convoy Effect and Priority/SJF Starvation, and how your Multilevel Queue or real OS schedulers mitigate them.',
      answer:
        'In FCFS, one CPU-bound process with a huge burst time arriving first blocks dozens of short I/O-bound processes behind it—that is the Convoy Effect, spiking average waiting time. SJF and Priority minimize average waiting time, but a steady stream of short or high-priority jobs can starve a long low-priority process indefinitely. Real OS schedulers like MLFQ (Multi-Level Feedback Queue) solve this with priority aging (boosting waiting processes over time) and periodic priority resets.',
      followUpTrap:
        'Expect: "Why can\'t real OS kernels implement pure SJF/SRTF?" Answer: The OS cannot know a process\'s exact future CPU burst length in advance; it can only estimate it using exponential averaging of past bursts.',
    },
    {
      id: 'cpu-5',
      category: 'DevOps',
      difficulty: 'Core',
      question:
        'What did you upgrade in v2 compared to your original college Java visualizer?',
      answer:
        'v1 was a desktop/local academic project covering 4 algorithms. In v2, I re-engineered it into a production-grade Java 21 + Spring Boot REST API supporting 6 policies, batch comparison up to 1,000 processes, configurable context-switch cost, ordered event trace replay, JSON workload import/export, Spring Boot Actuator health monitoring, non-root Docker packaging, and a Jenkins -> GHCR digest-pinned deployment pipeline live on Render.',
      followUpTrap:
        'Expect: "Why pin Docker digests instead of :latest in production?" Answer: :latest is mutable and non-deterministic; pinning the sha256 digest guarantees the exact image verified by Jenkins smoke tests is what runs on Render.',
    },
  ],

  'vehicle-tracking-deep-learning': [
    {
      id: 'cv-1',
      category: 'Deep Dive',
      difficulty: 'Core',
      question:
        'Why wasn\'t YOLO object detection alone sufficient for vehicle counting, and how does DeepSORT solve the problem?',
      answer:
        'YOLO is a single-frame detector—it outputs bounding boxes and class probabilities for each frame independently without knowing whether Car #3 in Frame 41 is the same car from Frame 40. Counting detections per frame or using naive bounding-box overlap breaks whenever a truck briefly occludes a sedan or two cars cross paths, causing massive double-counting. DeepSORT solves this by pairing a Kalman Filter (predicting each vehicle\'s next position/velocity) with a deep appearance CNN descriptor (extracting visual embeddings) so each vehicle retains one persistent Track ID even after temporary occlusion.',
      followUpTrap:
        'Expect: "What is the difference between SORT and DeepSORT?" Answer: Classic SORT only matches via Kalman Filter + IoU overlap, causing frequent ID switches during occlusions; DeepSORT adds a learned appearance embedding metric (cosine distance) and matching cascade to re-identify occluded tracks.',
    },
    {
      id: 'cv-2',
      category: 'Deep Dive',
      difficulty: 'Senior',
      question:
        'How does the association step in DeepSORT decide which new YOLO bounding box belongs to which existing tracked vehicle?',
      answer:
        'DeepSORT solves a bipartite assignment problem using the Hungarian Algorithm over a combined cost matrix: (1) Mahalanobis distance between the Kalman Filter\'s predicted state and the detected box (gating out physically impossible jumps), and (2) minimum cosine distance between the detection\'s deep appearance embedding and the track\'s stored gallery of recent embeddings. It also uses a Matching Cascade that prioritizes tracks seen most recently before older occluded tracks, falling back to IoU matching for unconfirmed or brand-new detections.',
      followUpTrap:
        'Expect: "How do you prevent false-positive flickering detections from creating bogus tracks?" Answer: DeepSORT requires a tentative track to be matched for N consecutive frames (typically n_init=3) before promoting it to Confirmed, and deletes lost tracks after max_age frames.',
    },
    {
      id: 'cv-3',
      category: 'Architecture',
      difficulty: 'Senior',
      question:
        'What edge cases break virtual line-crossing vehicle counting in real traffic footage, and how did you handle them?',
      answer:
        'Three real-world bugs happen immediately on live traffic video: (1) bounding-box jitter causes a slow vehicle near the counting line to oscillate across it multiple times; (2) traffic jams leave vehicles parked on top of the line; and (3) camera perspective makes distant vehicles tiny and overlapping. To prevent duplicate counts, I track each persistent ID\'s previous and current centroid coordinates, check directional sign change across the line segment, and insert the Track ID into a counted-IDs set so the same vehicle can never be counted twice.',
      followUpTrap:
        'Expect: "What if DeepSORT still causes an ID switch right before the line?" Answer: Placing the counting line in a low-occlusion region of the camera view (mid-frame rather than horizon) and tuning max_cosine_distance + confidence thresholds minimizes ID switches near the counting zone.',
    },
    {
      id: 'cv-4',
      category: 'Trade-offs',
      difficulty: 'Senior',
      question:
        'If you had to deploy this YOLO + DeepSORT pipeline to process 10 live CCTV camera streams in real time on modest hardware, how would you optimize it?',
      answer:
        'First, export both YOLO and the DeepSORT Re-ID extractor from PyTorch to ONNX Runtime or TensorRT with FP16/INT8 quantization for a 2–4x inference speedup. Second, decouple frame decoding (FFmpeg/OpenCV threads) from GPU batch inference using bounded producer-consumer queues so multiple cameras batch together on the GPU. Third, dynamically skip redundant frames (e.g., run YOLO at 15 FPS instead of 30 FPS while Kalman prediction interpolates intermediate positions) and crop only the road Region of Interest (ROI).',
      followUpTrap:
        'Expect: "How would you measure whether your tracking actually improved?" Answer: Evaluate against ground-truth labeled video using MOTA (Multiple Object Tracking Accuracy), IDF1 (identity preservation score), ID Switch count, and end-to-end count error percentage.',
    },
  ],

  'blood-donor-management-system': [
    {
      id: 'bd-1',
      category: 'Database',
      difficulty: 'Core',
      question:
        'How did you structure the relational schema for donors, blood inventory, and hospital requests, and how would you prevent two hospitals from claiming the same last O-negative unit?',
      answer:
        'I normalized the schema into distinct tables for donors (with blood group, contact info, and last donation date for 90-day eligibility checks), blood inventory units (with status and expiry date), and recipient requests linked via foreign keys. To prevent race conditions under concurrent hospital requests in a multi-user production version, I would allocate units inside a database transaction using SELECT ... FOR UPDATE SKIP LOCKED on available non-expired units ordered by earliest expiry date (FEFO — First Expired, First Out), updating unit status to ALLOCATED atomically.',
      followUpTrap:
        'Expect: "Why FEFO instead of FIFO?" Answer: Blood units have strict shelf lives (e.g., 35–42 days for red blood cells); dispatching the soonest-to-expire compatible unit minimizes medical waste.',
    },
    {
      id: 'bd-2',
      category: 'Security',
      difficulty: 'Core',
      question:
        'How do you prevent SQL injection and protect sensitive donor PII (phone numbers, medical eligibility) in a Java JDBC application?',
      answer:
        'Every SQL query uses parameterized PreparedStatement placeholders (?) instead of string concatenation, completely neutralizing SQL injection. For production healthcare compliance, donor PII should be encrypted at rest, access-controlled by hospital/admin roles, masked in logs, and queried over TLS.',
      followUpTrap:
        'Expect: "What indexes would you create for fast emergency blood-group searches?" Answer: A composite index on (blood_group, status, expiry_date) so compatible available units return via an index-only scan in milliseconds.',
    },
  ],

  'ml-preprocessing-cli': [
    {
      id: 'mlcli-1',
      category: 'Deep Dive',
      difficulty: 'Senior',
      question:
        'What is the biggest mistake engineers make when automating imputation and feature scaling in a preprocessing CLI, and how do you avoid data leakage?',
      answer:
        'The classic data-leakage bug is fitting imputer statistics (mean/median) or feature scalers (StandardScaler mean/std, MinMax min/max) on the entire dataset BEFORE splitting into train and test sets—which leaks test-set distribution information into training and inflates validation accuracy. In a production ML pipeline, the CLI must split train/test first, fit transformers strictly on the training split, persist those fitted parameters (e.g., via joblib/pipeline metadata), and apply transform-only to validation/test/production data.',
      followUpTrap:
        'Expect: "When should you choose Median imputation over Mean, or RobustScaler over StandardScaler?" Answer: Whenever features are skewed or contain heavy outliers, because mean and standard deviation are highly sensitive to extreme values whereas median and IQR remain stable.',
    },
    {
      id: 'mlcli-2',
      category: 'Architecture',
      difficulty: 'Core',
      question:
        'Why build a modular terminal CLI with preprocessing_log.txt instead of just running everything in a Jupyter Notebook?',
      answer:
        'Notebooks encourage out-of-order cell execution, hidden state, and copy-paste drift across datasets. Breaking preprocessing into single-responsibility Python modules (data_input, imputation, categorical, outliner, feature_scaling, logging_and_reporting) orchestrated via main.py makes cleaning repeatable from Linux shells or CI pipelines, and generating preprocessing_log.txt guarantees every transformation applied to a dataset is auditable and reproducible.',
      followUpTrap:
        'Expect: "How would you handle high-cardinality categorical columns (e.g., 10,000 zip codes)?" Answer: Avoid naive One-Hot Encoding (which causes dimensionality explosion); use frequency encoding, target encoding with out-of-fold regularization, or feature hashing.',
    },
  ],

  'yacht-hydrodynamics-ml': [
    {
      id: 'yacht-1',
      category: 'Deep Dive',
      difficulty: 'Core',
      question:
        'Why do linear regression models struggle on the Yacht Hydrodynamics dataset, and which feature dominates residuary resistance?',
      answer:
        'Residuary resistance increases exponentially with the Froude number (speed-to-length ratio) due to wave-making drag—a strongly non-linear relationship. Ordinary Linear Regression systematically underfits high-Froude regimes and produces curved residual plots. Tree-based ensembles (Random Forest / Gradient Boosting) or polynomial/RBF-kernel models capture that non-linear curvature dramatically better, cutting RMSE by an order of magnitude.',
      followUpTrap:
        'Expect: "With only ~308 rows in the UCI dataset, how do you prevent overfitting?" Answer: Use K-Fold Cross-Validation (e.g., 5- or 10-fold CV), tune tree depth / regularization hyperparameters strictly inside CV folds, and inspect train vs. validation error gaps rather than trusting a single split.',
    },
    {
      id: 'yacht-2',
      category: 'Trade-offs',
      difficulty: 'Core',
      question:
        'Which evaluation metrics did you compare (RMSE vs. MAE vs. R²), and what does each tell a naval engineer?',
      answer:
        'RMSE penalizes large errors quadratically, which is critical at high Froude numbers where underestimating drag causes major propulsion sizing mistakes. MAE gives an intuitive average error in the original resistance units, while R² measures how much variance the model explains overall—checking all three plus residual plots ensures high R² isn\'t hiding systematic bias in the high-speed tail.',
      followUpTrap:
        'Expect: "Can R² be high even if a model is badly biased on high-speed hulls?" Answer: Yes—because most samples sit in the low-resistance region, a model can score >0.90 R² while having large percentage errors on high-speed designs; checking log-transformed error or segmented residuals catches this.',
    },
  ],
};

export function getOwnerInterviewQasForProject(slug: string): InterviewQaItem[] {
  return PROJECT_INTERVIEW_QAS[slug] ?? [];
}
