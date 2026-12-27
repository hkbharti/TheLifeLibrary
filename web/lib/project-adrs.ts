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
