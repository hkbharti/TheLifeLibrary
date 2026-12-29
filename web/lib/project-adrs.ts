export type ArchitectureDecision = {
  id: string;
  title: string;
  status: 'Accepted' | 'Implemented';
  context: string;
  decision: string;
  alternativesRejected: string;
  tradeoff: string;
};

export const PROJECT_ADRS: Record<string, ArchitectureDecision[]> = {
  'sentinel-ledger': [
    {
      id: 'ADR-01',
      title: 'Hot-Path Java 21 ONNX Runtime vs. Synchronous Python ML Microservice',
      status: 'Accepted',
      context:
        'Banking payment authorization demands sub-25ms P99 latency and high concurrency, whereas calling a Python FastAPI service on every transaction adds network serialization, GIL contention, and tail-latency spikes.',
      decision:
        'Export trained LightGBM + Isolation Forest models to ONNX and execute inference in-process inside the Java 21 Spring Boot JVM on Virtual Threads, isolating Python FastAPI strictly to the ~2% cold-path TreeSHAP/PSI worker.',
      alternativesRejected: 'Calling Python FastAPI synchronously for 100% of transactions; rewriting LightGBM trees manually in Java.',
      tradeoff:
        'Requires maintaining a strict Python-to-Java feature & ONNX parity CI gate (7.34e-8 max diff), in exchange for 18.96 ms P99 latency and 1,439.8 TPS throughput.',
    },
    {
      id: 'ADR-02',
      title: 'PostgreSQL pgvector + tsvector Hybrid RRF over Standalone Vector DB',
      status: 'Accepted',
      context:
        'Compliance SAR drafting needs both semantic policy retrieval and exact regulatory code matching (e.g., FinCEN / AML thresholds) alongside ACID risk ledgers and SHAP JSONB.',
      decision:
        'Store policy embeddings (pgvector), lexical tsvector indexes, and ACID risk assessments in one Flyway-managed PostgreSQL 16 database, fusing rankings with Reciprocal Rank Fusion (RRF).',
      alternativesRejected: 'Pinecone / Milvus / Qdrant as a second distributed store requiring cross-DB sync.',
      tradeoff:
        'Eliminates distributed sync lag and improves retrieval from 0.9583 MRR (vector-only) to 1.00 MRR (Hybrid RRF) with zero extra infra cost.',
    },
    {
      id: 'ADR-03',
      title: 'Chronological Time-Based Split & PR-AUC Calibration at <=1% FPR',
      status: 'Accepted',
      context:
        'Fraud datasets are heavily class-imbalanced (<1% fraud) and evolve over time; random train/test splits leak future fraud patterns and accuracy/ROC-AUC hide unacceptable false declines.',
      decision:
        'Enforce a strict chronological 70/15/15 split, optimize for PR-AUC (0.9428), and calibrate REVIEW/BLOCK thresholds against a hard <=1% False Positive Rate constraint.',
      alternativesRejected: 'Random K-fold splitting; optimizing raw accuracy or F1 without FPR caps.',
      tradeoff:
        'Harder offline evaluation bar, but directly mirrors real production banking fraud economics (94.12% recall at 0.755% FPR).',
    },
    {
      id: 'ADR-04',
      title: 'Deterministic SAR Fallback Alongside Gemini LLM Copilot',
      status: 'Accepted',
      context:
        'External LLM APIs can throttle, time out, or hit quota limits during live compliance investigations.',
      decision:
        'Pair the Gemini SAR Copilot with a deterministic template generator grounded in the exact TreeSHAP top drivers and retrieved compliance policy citations.',
      alternativesRejected: 'Failing the analyst investigation drawer with HTTP 502 whenever the LLM provider errors.',
      tradeoff:
        'Guarantees 100% uptime for SAR drafting and auditable regulatory citations even during external AI outages.',
    },
  ],
  'personal-knowledge-hub': [
    {
      id: 'ADR-01',
      title: 'First-Party OIDC Session Proxy over Browser localStorage JWTs',
      status: 'Accepted',
      context:
        'Owner mutations (/api/owner/**) manage private notes, journals, and backups. Storing OAuth access tokens in browser localStorage exposes them to XSS.',
      decision:
        'Proxy Auth0 OIDC callbacks and /api/owner/** requests first-party through Next.js Route Handlers backed by HttpOnly, SameSite=Lax HUBSESSION cookies and Spring Security CSRF tokens.',
      alternativesRejected: 'SPA implicit/PKCE tokens stored in localStorage; cross-origin SameSite=None third-party cookies.',
      tradeoff:
        'Adds ~2ms server-side hop inside Render internal networking, in exchange for zero browser-readable tokens and strict CSRF/401/403 isolation.',
    },
    {
      id: 'ADR-02',
      title: 'PostgreSQL 16 GIN Full-Text Search over Standalone Elasticsearch',
      status: 'Accepted',
      context:
        'Unified search spans Projects, Vault Notes, Study Hub, Books, Habits, and Journal across thousands of records on a single-container free/low-cost cloud budget.',
      decision:
        'Use native PostgreSQL weighted tsvector columns with 7 GIN indexes and websearch_to_tsquery / ts_rank scoring (validated by a 100% Hit@3 SearchRelevanceTest benchmark).',
      alternativesRejected: 'Self-hosting Elasticsearch/OpenSearch (1GB+ RAM overhead) or external paid Algolia sync pipelines.',
      tradeoff:
        'Zero cross-store sync lag and sub-5ms lexical search inside ACID transactions; vector similarity can later layer cleanly via pgvector in the same DB.',
    },
    {
      id: 'ADR-03',
      title: 'Pessimistic Row Locks (FOR UPDATE) + Optimistic Locking (version) by Contention Profile',
      status: 'Accepted',
      context:
        'Concurrent reading-session logs increment book_item.current_page rapidly, while Vault note edits span long multi-minute writing sessions across tabs.',
      decision:
        'Use PostgreSQL SELECT ... FOR UPDATE inside @Transactional for atomic book session page updates, and version-column optimistic locking returning HTTP 409 Conflict for Vault notes.',
      alternativesRejected: 'In-memory Java synchronized blocks (break under horizontal scaling) or silent last-write-wins overwrites.',
      tradeoff:
        'Prevents both lost reading-page updates and accidental overwrite of long-form notes, proven by concurrent multi-threaded JUnit tests against EmbeddedPostgres.',
    },
    {
      id: 'ADR-04',
      title: 'Immutable SHA-Tagged GHCR Images with 3-Container Smoke Gate',
      status: 'Accepted',
      context:
        'Rebuilding directly on PaaS hosts risks drift between tested code and deployed artifacts and can silently ship broken Flyway migrations or middleware redirects.',
      decision:
        'Build multi-stage non-root Docker images once in GitHub Actions, boot an ephemeral Postgres + API + Web Compose stack to verify health, FTS, RBAC 401s, and public SSR 200s, then push SHA-tagged images to GHCR.',
      alternativesRejected: 'Direct Render source-build deploys without container integration verification.',
      tradeoff:
        'Adds ~90s to release CI time, but caught middleware/proxy regressions before production ever saw a broken image.',
    },
  ],
  'cpu-scheduling-visualizer': [
    {
      id: 'ADR-01',
      title: 'Discrete-Tick Simulation Engine for Deterministic Preemption',
      status: 'Accepted',
      context:
        'Comparing FCFS, SJF, Shortest Remaining Time (SRT), and Round Robin requires exact preemption boundaries when a shorter process arrives mid-burst.',
      decision:
        'Model execution via a deterministic 1-unit discrete time-step scheduler that records per-tick Gantt segments and derives Waiting Time and Turnaround Time mathematically.',
      alternativesRejected: 'Event-jump-only scheduling loops that duplicate preemption edge-case logic per algorithm.',
      tradeoff:
        'Slightly more loop iterations for very large burst totals, in exchange for 100% uniform, bug-free comparison metrics across all 4 algorithms.',
    },
    {
      id: 'ADR-02',
      title: 'Zero-Backend Pure Client Simulation for Instant Interview Demos',
      status: 'Accepted',
      context:
        'Interviewers editing arrival times, burst lengths, or Round Robin quantum expect immediate visual feedback without network jitter.',
      decision:
        'Run the deterministic scheduler synchronously in React state with memoized Gantt bar rendering and live average Waiting/Turnaround comparison cards.',
      alternativesRejected: 'Round-tripping each quantum slider change to a REST endpoint.',
      tradeoff:
        'Sub-millisecond UI responsiveness offline or online, making live algorithm trade-off walkthroughs effortless.',
    },
  ],
};

export function getAdrsForProject(slug: string): ArchitectureDecision[] {
  return PROJECT_ADRS[slug] ?? [];
}
