export type UniqueHighlight = {
  badge: string;
  title: string;
  explanation: string;
  proof: string;
};

export const PROJECT_UNIQUE_HIGHLIGHTS: Record<string, UniqueHighlight[]> = {
  'sentinel-ledger': [
    {
      badge: 'Hot-Path Inference',
      title: 'In-Process Java 21 ONNX Runtime on Virtual Threads (<20ms P99)',
      explanation:
        'Scores 100% of incoming banking transactions directly inside the Java 21 / Spring Boot JVM using ONNX Runtime (LightGBM + Isolation Forest) on Virtual Threads—eliminating cross-service Python HTTP hops on the synchronous payment hot path.',
      proof: 'Benchmarked at 7.95 ms P50, 18.96 ms P99, and 1,439.8 TPS concurrent throughput.',
    },
    {
      badge: 'Cross-Language Parity',
      title: '7.34e-8 Python-to-Java ONNX Numerical Parity Gate in CI',
      explanation:
        'Training/serving skew silently destroys ML systems in production. Automated pytest + JUnit 5 golden-fixture gates verify that Java 21 ONNX predictions match Python LightGBM outputs within 7.34e-8 max absolute difference before every release.',
      proof: 'Enforced across 20 golden transaction fixtures in automated pytest + mvn verify CI gates.',
    },
    {
      badge: 'Explainability & Drift',
      title: 'Cold-Path Exact TreeSHAP Attributions + PSI Drift Monitoring',
      explanation:
        'Only the ~1–3% flagged REVIEW/BLOCK alerts invoke the lightweight Python FastAPI worker to compute exact per-feature TreeSHAP risk attributions (stored as PostgreSQL JSONB) and monitor Population Stability Index (PSI) data drift.',
      proof: 'Gives banking compliance analysts auditable reason codes without adding 1ms to approved payments.',
    },
    {
      badge: 'Hybrid RAG Compliance',
      title: 'pgvector + tsvector Reciprocal Rank Fusion (RRF) SAR Copilot',
      explanation:
        'Combines semantic pgvector cosine retrieval with lexical PostgreSQL tsvector keyword search via Reciprocal Rank Fusion inside one Flyway-versioned database, grounding Suspicious Activity Report (SAR) drafts with a deterministic fallback if the LLM is unavailable.',
      proof: 'Achieves 100% Recall@3 & 1.00 MRR (beating 0.9583 vector-only retrieval).',
    },
    {
      badge: 'Leakage-Free ML',
      title: 'Chronological Time-Split Training Calibrated at <=1% FPR',
      explanation:
        'Financial transactions are split strictly chronologically (70% train / 15% validation / 15% test) to eliminate future-leakage bias, with decision thresholds tuned explicitly to stay under a strict 1% False Positive Rate banking SLA.',
      proof: '0.9428 Test PR-AUC, 0.9981 ROC-AUC, and 94.12% fraud recall at 0.755% FPR.',
    },
  ],
  'personal-knowledge-hub': [
    {
      badge: 'Security Architecture',
      title: 'First-Party OIDC Session Proxy + SQL-Level RBAC Isolation',
      explanation:
        'Instead of storing OAuth JWTs in browser localStorage (vulnerable to XSS), Next.js Route Handlers proxy Auth0 OIDC callbacks and /api/owner/** mutations over HttpOnly, SameSite=Lax HUBSESSION cookies paired with Spring Security CSRF tokens. Public endpoints filter drafts directly in SQL (published_at <= CURRENT_TIMESTAMP) and strip private book chapters/sessions at the DTO boundary.',
      proof: 'Verified by OwnerOAuthProxyFlowTest & CI 401/403 RBAC gates on every release.',
    },
    {
      badge: 'Concurrency Control',
      title: 'Dual Locking Strategy: Pessimistic Row Locks + Optimistic Versioning',
      explanation:
        'Uses two distinct concurrency mechanisms matched to workload contention: SELECT ... FOR UPDATE inside @Transactional for concurrent reading-session page updates (zero lost updates), and version-column optimistic locking returning HTTP 409 Conflict with diff recovery for long-lived Vault note edits.',
      proof: 'Proven under multi-threaded CountDownLatch JUnit concurrency tests against EmbeddedPostgres.',
    },
    {
      badge: 'Search Engineering',
      title: '7-Index Weighted PostgreSQL GIN Full-Text Search',
      explanation:
        'Unifies ranked search across Projects, Vault Notes, Study Hub, Books, Habits, and Journal using native PostgreSQL to_tsvector + websearch_to_tsquery + ts_rank across 7 GIN indexes—eliminating Elasticsearch operational overhead and cross-store sync lag.',
      proof: 'Validated by SearchRelevanceTest achieving 100% Hit@3 lexical relevance.',
    },
    {
      badge: 'Temporal Correctness',
      title: 'Read-Time Timezone-Aware Habit Streak Derivation',
      explanation:
        'Instead of brittle nightly cron jobs that corrupt streaks across server restarts or timezones, current streaks, 7-day rolling windows, and quit-habit slips are derived deterministically at read time in Asia/Kolkata using a flat 2-query strategy—handling midnight rollovers and backdated edits accurately.',
      proof: 'Tested with a mutable Clock across midnight & 8-day window rollovers in BooksAndHabitsTest.',
    },
    {
      badge: 'Production Observability',
      title: 'X-Request-Id Tracing, Token Bucket Rate Limiter & RFC 7807 Errors',
      explanation:
        'Every API response echoes a correlated X-Request-Id bound to SLF4J MDC, enforces a thread-safe Java 21 Token Bucket rate limiter (X-RateLimit-Limit/Remaining + 429 Retry-After), exposes live JVM/HikariCP/PostgreSQL telemetry, and standardizes errors as RFC 7807 application/problem+json.',
      proof: 'Testable live in /labs (API & RBAC Playground + Burst Rate Limiter).',
    },
    {
      badge: 'Release Engineering',
      title: 'Immutable SHA-Tagged GHCR Releases + 3-Container Smoke Gate',
      explanation:
        'GitHub Actions and Jenkins build multi-stage non-root Docker images once, boot an ephemeral Postgres + API + Web Compose stack to verify Flyway V1–V23 migrations, FTS queries, public 200s, and owner 401s, then publish SHA-tagged images to GHCR and trigger Render deploy hooks.',
      proof: 'Zero-rebuild immutable promotion from tested container digest to Render production.',
    },
  ],
  'cpu-scheduling-visualizer': [
    {
      badge: 'Algorithm Engine',
      title: 'Deterministic 6-Policy Discrete-Tick Scheduler up to 1,000 Processes',
      explanation:
        'Benchmarks FCFS, SJF, SRTF, Round Robin (multi-quanta 1/2/4 comparison), Priority, and Multilevel Queue inside one unified discrete-tick Java 21 engine so preemption, idle CPU gaps, and tie-breaking rules remain 100% consistent across all policies.',
      proof: 'Exposed via validated REST endpoint POST /api/v1/simulations supporting up to 1,000 processes.',
    },
    {
      badge: 'OS Realism',
      title: 'Explicit Context-Switch Overhead Modeling',
      explanation:
        'Unlike textbook simulators that assume free switching, models configurable context-switch latency directly on the timeline—making the real trade-off between tiny Round Robin quanta (better response time) and switching thrash visually obvious.',
      proof: 'Emits distinct CPU, IDLE, and CONTEXT_SWITCH intervals with exact CPU utilization deltas.',
    },
    {
      badge: 'Observability & Pedagogy',
      title: 'Ordered Event Trace Replay & Synchronized Gantt Timelines',
      explanation:
        'Captures every scheduler state transition (ARRIVED, DISPATCHED, PREEMPTED, QUANTUM_EXPIRED, CONTEXT_SWITCH_STARTED, COMPLETED) so learners and interviewers can step tick-by-tick through ready queues and CPU ownership.',
      proof: 'Supports guided experiments (FCFS convoy effect, SRTF preemption) and JSON workload import/export.',
    },
    {
      badge: 'DevOps Delivery',
      title: 'Spring Boot Actuator + Digest-Pinned Jenkins -> GHCR -> Render Pipeline',
      explanation:
        'Packages the Java 21 Spring Boot simulator in a non-root container verified by automated Jenkins smoke checks against /actuator/health before promoting exact digests to GHCR and Render.',
      proof: 'Live deployment at cpu-scheduling-visualizer-v2.onrender.com.',
    },
  ],
  'vehicle-tracking-deep-learning': [
    {
      badge: 'Identity Persistence',
      title: 'YOLO + DeepSORT Hybrid Architecture Preventing Double Counts',
      explanation:
        'Pure object detectors treat each frame independently, causing duplicate counts when vehicles slow down or cross behind obstacles. Pairing YOLO per-frame bounding boxes with DeepSORT assigns stable persistent IDs across occlusions.',
      proof: 'Eliminates multi-counting drift across consecutive video frames and partial occlusions.',
    },
    {
      badge: 'Tracking Math',
      title: 'Kalman Filter Motion Prediction + Appearance Re-ID Matching',
      explanation:
        'Combines constant-velocity Kalman filtering (predicting where a vehicle should appear in the next frame) with deep CNN appearance feature vectors and Hungarian linear assignment so temporarily occluded vehicles recover their original ID upon reappearance.',
      proof: 'Significantly reduces ID switches compared to IoU-only SORT tracking.',
    },
    {
      badge: 'Counting Integrity',
      title: 'Directional Virtual Line-Crossing State Machine',
      explanation:
        'Tracks each persistent ID centroid history against a counting boundary and records counted IDs in a set, preventing jittering vehicles on the line from triggering repeated increments.',
      proof: 'Reproducible frame-by-frame detection, tracking, and traffic-count evaluation pipeline.',
    },
  ],
  'blood-donor-management-system': [
    {
      badge: 'Relational Design',
      title: 'Normalized Blood-Group Inventory & Compatibility Schema',
      explanation:
        'Models donors, blood units, and recipient requests in normalized relational tables with structured blood-group filtering so urgent compatibility lookups execute accurately without scanning unstructured logs.',
      proof: 'Eliminates manual ledger errors during time-sensitive blood-group matching.',
    },
    {
      badge: 'Clean Architecture',
      title: 'Layered Java OOP Separation of Domain, Validation & Data Access',
      explanation:
        'Separates entity models, eligibility/input validation, and SQL persistence into clean Java classes, keeping business rules testable and decoupled from UI/console workflows.',
      proof: 'Maintainable OOP structure aligned with enterprise Java backend patterns.',
    },
  ],
  'ml-preprocessing-cli': [
    {
      badge: 'Modular Engineering',
      title: 'Single-Responsibility Terminal Pipeline Architecture',
      explanation:
        'Breaks messy Jupyter data-cleaning cells into cohesive Python modules (data_input, data_description, imputation, categorical, outliner, feature_scaling, logging_and_reporting, download) orchestrated cleanly from main.py.',
      proof: 'Enables repeatable Linux/terminal dataset preparation without copy-pasting notebooks.',
    },
    {
      badge: 'ML Reproducibility',
      title: 'Automated Audit Logging (preprocessing_log.txt)',
      explanation:
        'Records every imputation strategy, categorical encoding choice, outlier removal, and scaling transformation into a structured log alongside exported CSVs so downstream training experiments stay fully auditable.',
      proof: 'Turns ad-hoc data cleaning into a traceable, reproducible pipeline artifact.',
    },
  ],
  'yacht-hydrodynamics-ml': [
    {
      badge: 'Domain Modeling',
      title: 'Non-Linear Froude-Number Resistance Modeling',
      explanation:
        'Captures the sharply non-linear relationship between hull geometry parameters (prismatic coefficient, length-displacement ratio, Froude number) and residuary resistance where simple linear approximations break down.',
      proof: 'Structured multi-model regression comparison on the UCI Yacht Hydrodynamics benchmark.',
    },
    {
      badge: 'Evaluation Rigor',
      title: 'Systematic Feature Correlation & Residual Error Comparison',
      explanation:
        'Combines exploratory correlation analysis with head-to-head regression error metrics so hull-design resistance predictions can be evaluated quantitatively before physical tank testing.',
      proof: 'Reproducible Python analysis notebook and clean train/test evaluation workflow.',
    },
  ],
};

export function getUniqueHighlightsForProject(slug: string): UniqueHighlight[] {
  return PROJECT_UNIQUE_HIGHLIGHTS[slug] ?? [];
}
