UPDATE project_item
SET
    title = 'TheLifeLibrary — Full-Stack Portfolio, Knowledge Vault & Life OS',
    tagline = 'Java 21 / Spring Boot 4 modular monolith + Next.js 16 portfolio, DSA vault, reading journal & flexible habit tracker',
    category = 'FLAGSHIP FULL-STACK SYSTEM',
    collection_name = 'Core Systems',
    status_label = 'LIVE ON RENDER',
    timeframe = '2025 – Present',
    metric_badge = 'OIDC + PG16 Live',
    summary = 'Production full-stack portfolio and personal operating system uniting a recruiter-ready engineering showcase with a private Knowledge Vault (Markdown, syntax-highlighted code, [[slug]] backlinks, tags, revision history), Digital Bookshelf & reading journal, flexible Habit & Consistency Tracker (duration, check-in, quit streaks, custom counts, 52-week heatmap), and ranked PostgreSQL full-text search.',
    problem = 'Engineering notes, DSA solutions, technical book takeaways, and daily consistency logs were fragmented across separate apps with no secure boundary between private working drafts and a public, recruiter-ready portfolio.',
    architecture = 'Next.js 16 (App Router) proxies OAuth2 & owner API requests first-party over HttpOnly SameSite=Lax sessions to a Java 21 / Spring Boot 4 backend secured by Auth0 & Keycloak OIDC RBAC. PostgreSQL 16 with Flyway migrations (V1–V10) powers full-text ts_rank search, note revisions, reading sessions, and 52-week habit heatmaps. Immutable Docker images are tested via EmbeddedPostgres + 3-container smoke tests, published to GHCR, and deployed to Render.',
    outcomes = E'Live production deployment on Render backed by automated GitHub Actions & Jenkins -> Docker -> GHCR smoke-tested releases\nStrict public vs. owner RBAC enforced at Spring Security and SQL layers — private drafts, daily journals, and personal quit-habits never leak publicly\nRanked PostgreSQL full-text search (websearch_to_tsquery + ts_rank), vault revision snapshots with restore, [[slug]] backlinks, and 1-tap flexible habit check-ins',
    tech_stack = E'Java 21\nSpring Boot 4\nNext.js 16\nPostgreSQL 16\nFlyway\nAuth0 / OIDC\nDocker & GHCR\nJenkins / CI',
    repo_url = 'https://github.com/hkbharti/TheLifeLibrary',
    demo_url = 'https://thelifelibrary-web.onrender.com',
    updated_at = now()
WHERE slug = 'personal-knowledge-hub';

UPDATE project_item
SET
    title = 'CPU Scheduling Visualizer v2',
    tagline = 'Java 21 / Spring Boot simulator comparing 6 OS scheduling policies with synchronized Gantt charts, trace replay & REST API',
    category = 'OS SIMULATOR & REST API',
    collection_name = 'Interactive Simulators',
    status_label = 'LIVE ON RENDER',
    timeframe = '2023 – 2026 (v2)',
    metric_badge = '6 OS Policies + Replay',
    summary = 'Standalone Java 21 & Spring Boot platform helping students understand how CPU scheduling policies make decisions. Run the same workload across FCFS, SJF, SRTF, Round Robin (including quanta 1, 2, 4 comparison), Priority, and Multilevel Queue to compare aligned Gantt charts, context-switch overhead, per-process metrics, and step-by-step trace replay.',
    problem = 'Operating system scheduling trade-offs — such as the FCFS convoy effect, SRTF preemption, Round Robin quantum sensitivity, Multilevel Queue interruption, and context-switch overhead — are hard to grasp from static textbook tables without stepping through CPU and ready-queue state.',
    architecture = 'Deterministic Java 21 scheduling engine exposed via Spring Boot REST API (POST /api/v1/simulations, up to 1,000 processes & 10 policies) emitting aligned CPU/IDLE/CONTEXT_SWITCH intervals, per-process TAT/WT/RT metrics, and ordered event traces (ARRIVED, DISPATCHED, PREEMPTED, QUANTUM_EXPIRED, CONTEXT_SWITCH_STARTED, COMPLETED). Supports JSON workload import/export, guided experiments, and non-root Docker builds verified by Jenkins smoke tests before publishing digests to GHCR and Render.',
    outcomes = E'Live on Render (cpu-scheduling-visualizer-v2.onrender.com) with 6 OS policies, synchronized Gantt timelines, and step-by-step CPU & ready-queue Trace Replay\nGuided experiments demonstrating FCFS convoy effect, SRTF preemption, Multilevel Queue interruption, Round Robin quanta (1/2/4) comparison, and configurable context-switch cost\nExport/Import JSON workloads, validated REST API (POST /api/v1/simulations), and Jenkins -> Docker -> GHCR digest-pinned Render release pipeline',
    tech_stack = E'Java 21\nSpring Boot\nREST API\nOperating Systems\nDocker\nJenkins CI/CD\nGHCR & Render',
    repo_url = 'https://github.com/hkbharti/cpu_scheduling_algo_visualizer/tree/v2',
    demo_url = 'https://cpu-scheduling-visualizer-v2.onrender.com',
    updated_at = now()
WHERE slug = 'cpu-scheduling-visualizer';
