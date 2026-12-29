import { cookies } from 'next/headers';

export type ProjectPreviewType = 'architecture' | 'cpu-visualizer' | 'showcase';

export type RelatedNote = {
  slug: string;
  title: string;
  topic: string;
  difficulty: string;
};

export type ProjectItem = {
  id: number;
  slug: string;
  title: string;
  tagline: string;
  category: string;
  collectionName?: string;
  statusLabel: string;
  timeframe: string;
  metricBadge: string;
  summary: string;
  problem: string;
  architecture: string;
  outcomes: string[];
  techStack: string[];
  previewType: ProjectPreviewType;
  previewSnippet: string | null;
  screenshotUrl?: string | null;
  repoUrl: string | null;
  demoUrl: string | null;
  featured: boolean;
  sortOrder: number;
  published: boolean;
  publishedAt: string | null;
  updatedAt: string;
  relatedNotes?: RelatedNote[];
};

export type ProjectPayload = {
  slug: string;
  title: string;
  tagline: string;
  category: string;
  collectionName?: string;
  statusLabel: string;
  timeframe: string;
  metricBadge: string;
  summary: string;
  problem: string;
  architecture: string;
  outcomes: string[];
  techStack: string[];
  previewType: ProjectPreviewType;
  previewSnippet: string | null;
  screenshotUrl?: string | null;
  repoUrl: string | null;
  demoUrl: string | null;
  featured: boolean;
  sortOrder: number;
  published: boolean;
};

export const FALLBACK_PROJECTS: ProjectItem[] = [
  {
    id: 0,
    slug: 'sentinel-ledger',
    title: 'SentinelLedger — Real-Time Banking Fraud & Compliance AI',
    tagline:
      'Java 21 / Spring Boot in-process ONNX fraud scoring + TreeSHAP explainability + PostgreSQL pgvector Hybrid RAG SAR Copilot',
    category: 'FLAGSHIP AI / ML + JAVA SYSTEM',
    collectionName: 'Core Systems',
    statusLabel: 'LIVE ON RENDER',
    timeframe: '2026 – Present',
    metricBadge: '0.9428 PR-AUC • 18.96 ms P99',
    summary:
      'End-to-end production banking fraud detection and explainable compliance platform pairing a low-latency Java 21 / Spring Boot in-process ONNX Runtime scoring engine (LightGBM + Isolation Forest on Virtual Threads) with a Python FastAPI TreeSHAP & PSI drift worker, a PostgreSQL pgvector + tsvector Hybrid RAG SAR Copilot, and a live Next.js Analyst Risk Console.',
    problem:
      'Banking payment rails require sub-25ms fraud decisions on highly imbalanced transaction streams while regulators require plain-English adverse-action explanations (TreeSHAP) and policy-cited Suspicious Activity Reports (SARs) without putting slow LLMs on the hot path.',
    architecture:
      'Hot Path (100% traffic): Java 21 Virtual Threads + Spring Boot compute 14 causal banking & rolling SQL velocity features and execute exported 338 KB LightGBM + 877 KB Isolation Forest ONNX models in-process inside the JVM (7.34e-8 Python-to-Java parity). Cold Path (~2% flagged alerts): FastAPI computes exact TreeSHAP attributions and PSI drift, while a single-CTE PostgreSQL pgvector + tsvector Reciprocal Rank Fusion query retrieves AML policies for grounded SAR drafting with deterministic fallback.',
    outcomes: [
      '0.9428 chronological test PR-AUC, 94.12% fraud recall at 0.755% FPR, and 7.34e-8 Python-to-Java ONNX parity gated via pytest + JUnit 5 in GitHub Actions',
      '1,439–1,811 TPS and 18.96 ms P99 latency across 2,000 concurrent Java 21 Virtual Threads scoring calls',
      '100% Recall@3 / 1.00 MRR Hybrid RRF compliance policy retrieval (vs. 0.9583 vector-only), deployed live on Render + Neon PostgreSQL 16 (pgvector)',
    ],
    techStack: ['Java 21', 'Spring Boot', 'ONNX Runtime', 'Python', 'LightGBM', 'TreeSHAP', 'FastAPI', 'PostgreSQL (pgvector)', 'Flyway', 'Next.js', 'Docker'],
    previewType: 'architecture',
    previewSnippet: null,
    repoUrl: 'https://github.com/hkbharti/sentinel-ledger',
    demoUrl: 'https://sentinel-ledger-web.onrender.com',
    featured: true,
    sortOrder: 5,
    published: true,
    publishedAt: '2026-12-27T00:00:00Z',
    updatedAt: '2026-12-29T00:00:00Z',
  },
  {
    id: 1,
    slug: 'personal-knowledge-hub',
    title: 'TheLifeLibrary — Full-Stack Portfolio, Knowledge Vault & Life OS',
    tagline:
      'Java 21 / Spring Boot 4 modular monolith + Next.js 16 portfolio, DSA vault, reading journal & flexible habit tracker',
    category: 'FLAGSHIP FULL-STACK SYSTEM',
    collectionName: 'Core Systems',
    statusLabel: 'LIVE ON RENDER',
    timeframe: '2025 – Present',
    metricBadge: 'OIDC + PG16 Live',
    summary:
      'Production full-stack portfolio and personal operating system uniting a recruiter-ready engineering showcase with a private Knowledge Vault (Markdown, syntax-highlighted code, [[slug]] backlinks, tags, revision history), Digital Bookshelf & reading journal, flexible Habit & Consistency Tracker (duration, check-in, quit streaks, custom counts, 52-week heatmap), and ranked PostgreSQL full-text search.',
    problem:
      'Engineering notes, DSA solutions, technical book takeaways, and daily consistency logs were fragmented across separate apps with no secure boundary between private working drafts and a public, recruiter-ready portfolio.',
    architecture:
      'Next.js 16 (App Router) proxies OAuth2 & owner API requests first-party over HttpOnly SameSite=Lax sessions to a Java 21 / Spring Boot 4 backend secured by Auth0 & Keycloak OIDC RBAC. PostgreSQL 16 with Flyway migrations (V1–V10) powers full-text ts_rank search, note revisions, reading sessions, and 52-week habit heatmaps. Immutable Docker images are tested via EmbeddedPostgres + 3-container smoke tests, published to GHCR, and deployed to Render.',
    outcomes: [
      'Live production deployment on Render backed by automated GitHub Actions & Jenkins -> Docker -> GHCR smoke-tested releases',
      'Strict public vs. owner RBAC enforced at Spring Security and SQL layers — private drafts, daily journals, and personal quit-habits never leak publicly',
      'Ranked PostgreSQL full-text search (websearch_to_tsquery + ts_rank), vault revision snapshots with restore, [[slug]] backlinks, and 1-tap flexible habit check-ins',
    ],
    techStack: ['Java 21', 'Spring Boot 4', 'Next.js 16', 'PostgreSQL 16', 'Flyway', 'Auth0 / OIDC', 'Docker & GHCR', 'Jenkins / CI'],
    previewType: 'architecture',
    previewSnippet: null,
    repoUrl: 'https://github.com/hkbharti/TheLifeLibrary',
    demoUrl: 'https://thelifelibrary-web.onrender.com',
    featured: true,
    sortOrder: 10,
    published: true,
    publishedAt: '2026-12-14T00:00:00Z',
    updatedAt: '2026-12-15T00:00:00Z',
  },
  {
    id: 2,
    slug: 'cpu-scheduling-visualizer',
    title: 'CPU Scheduling Visualizer v2',
    tagline:
      'Java 21 / Spring Boot simulator comparing 6 OS scheduling policies with synchronized Gantt charts, trace replay & REST API',
    category: 'OS SIMULATOR & REST API',
    collectionName: 'Interactive Simulators',
    statusLabel: 'LIVE ON RENDER',
    timeframe: '2023 – 2026 (v2)',
    metricBadge: '6 OS Policies + Replay',
    summary:
      'Standalone Java 21 & Spring Boot platform helping students understand how CPU scheduling policies make decisions. Run the same workload across FCFS, SJF, SRTF, Round Robin (including quanta 1, 2, 4 comparison), Priority, and Multilevel Queue to compare aligned Gantt charts, context-switch overhead, per-process metrics, and step-by-step trace replay.',
    problem:
      'Operating system scheduling trade-offs — such as the FCFS convoy effect, SRTF preemption, Round Robin quantum sensitivity, Multilevel Queue interruption, and context-switch overhead — are hard to grasp from static textbook tables without stepping through CPU and ready-queue state.',
    architecture:
      'Deterministic Java 21 scheduling engine exposed via Spring Boot REST API (POST /api/v1/simulations, up to 1,000 processes & 10 policies) emitting aligned CPU/IDLE/CONTEXT_SWITCH intervals, per-process TAT/WT/RT metrics, and ordered event traces (ARRIVED, DISPATCHED, PREEMPTED, QUANTUM_EXPIRED, CONTEXT_SWITCH_STARTED, COMPLETED). Supports JSON workload import/export, guided experiments, and non-root Docker builds verified by Jenkins smoke tests before publishing digests to GHCR and Render.',
    outcomes: [
      'Live on Render (cpu-scheduling-visualizer-v2.onrender.com) with 6 OS policies, synchronized Gantt timelines, and step-by-step CPU & ready-queue Trace Replay',
      'Guided experiments demonstrating FCFS convoy effect, SRTF preemption, Multilevel Queue interruption, Round Robin quanta (1/2/4) comparison, and configurable context-switch cost',
      'Export/Import JSON workloads, validated REST API (POST /api/v1/simulations), and Jenkins -> Docker -> GHCR digest-pinned Render release pipeline',
    ],
    techStack: ['Java 21', 'Spring Boot', 'REST API', 'Operating Systems', 'Docker', 'Jenkins CI/CD', 'GHCR & Render'],
    previewType: 'cpu-visualizer',
    previewSnippet: null,
    repoUrl: 'https://github.com/hkbharti/cpu_scheduling_algo_visualizer/tree/v2',
    demoUrl: 'https://cpu-scheduling-visualizer-v2.onrender.com',
    featured: true,
    sortOrder: 20,
    published: true,
    publishedAt: '2026-12-14T00:00:00Z',
    updatedAt: '2026-12-15T00:00:00Z',
  },
  {
    id: 3,
    slug: 'blood-donor-management-system',
    title: 'Blood Donor Management System',
    tagline: 'Java & relational DBMS application for donor registration, blood-group inventory lookup, and request fulfillment',
    category: 'JAVA & DBMS APPLICATION',
    collectionName: 'Backend & Databases',
    statusLabel: 'GITHUB REPO',
    timeframe: '2024',
    metricBadge: 'Java • SQL / DBMS',
    summary:
      'Object-oriented Java application managing blood donor records, blood-group availability, and hospital/recipient requests backed by structured relational DBMS queries.',
    problem:
      'Manual donor logs make matching compatible blood groups during urgent requests slow and error-prone.',
    architecture:
      'Layered Java OOP design separating donor/request entities, validation logic, and relational SQL persistence for fast blood-group filtering and donor history tracking.',
    outcomes: [
      'Structured donor registration, search-by-blood-group, and availability tracking in Java',
      'Normalized relational schema design aligned with core DBMS and SQL query principles',
      'Clean object-oriented separation of models, data access, and user workflows',
    ],
    techStack: ['Java', 'SQL', 'MySQL / DBMS', 'OOP', 'Git'],
    previewType: 'showcase',
    previewSnippet: null,
    repoUrl: 'https://github.com/hkbharti/blood_donor_management',
    demoUrl: null,
    featured: false,
    sortOrder: 30,
    published: true,
    publishedAt: '2024-02-10T00:00:00Z',
    updatedAt: '2024-02-10T00:00:00Z',
  },
  {
    id: 4,
    slug: 'vehicle-tracking-deep-learning',
    title: 'Vehicle Detection & Counting (YOLO + DeepSORT)',
    tagline: 'Deep learning computer-vision pipeline for real-time multi-object vehicle detection, tracking, and counting',
    category: 'AI / DEEP LEARNING',
    collectionName: 'AI & ML Models',
    statusLabel: 'GITHUB REPO',
    timeframe: '2024',
    metricBadge: 'Python • YOLO + DeepSORT',
    summary:
      'Python deep learning pipeline combining YOLO object detection with DeepSORT multi-object tracking to detect, assign persistent IDs, and count vehicles across video frames.',
    problem:
      'Frame-by-frame detectors double-count vehicles without consistent identity tracking across occlusions and motion.',
    architecture:
      'Two-stage vision pipeline running YOLO bounding-box inference per frame, feeding detections into DeepSORT Kalman-filter + appearance tracking to maintain stable IDs and increment directional counts.',
    outcomes: [
      'Integrated YOLO object detection with DeepSORT multi-object tracking in Python',
      'Persistent vehicle ID assignment to prevent duplicate counts across consecutive frames',
      'Reproducible notebook experiments for detection, tracking, and traffic-count evaluation',
    ],
    techStack: ['Python', 'Deep Learning', 'YOLO', 'DeepSORT', 'ML Models'],
    previewType: 'showcase',
    previewSnippet: null,
    repoUrl: 'https://github.com/hkbharti/vehicle_tracking_model',
    demoUrl: null,
    featured: false,
    sortOrder: 40,
    published: true,
    publishedAt: '2024-04-30T00:00:00Z',
    updatedAt: '2024-04-30T00:00:00Z',
  },
  {
    id: 5,
    slug: 'ml-preprocessing-cli',
    title: 'ML Data Preprocessing CLI',
    tagline: 'Modular Python command-line tool automating dataset inspection, imputation, encoding, outlier handling & feature scaling',
    category: 'PYTHON CLI & ML PIPELINE',
    collectionName: 'AI & ML Models',
    statusLabel: 'GITHUB REPO',
    timeframe: '2023 – 2024',
    metricBadge: 'Python • CLI Automation',
    summary:
      'Interactive Python CLI utility that automates repetitive ML training-data preparation — missing-value imputation, categorical encoding, outlier handling, feature scaling, and audit logging — from the terminal.',
    problem:
      'Rewriting ad-hoc notebook cells for imputation, encoding, and scaling across datasets introduces subtle preprocessing bugs and hurts reproducibility.',
    architecture:
      'Modular Python package split into single-responsibility modules (data_input, data_description, imputation, categorical, outliner, feature_scaling, logging_and_reporting, download) orchestrated through main.py.',
    outcomes: [
      'Automates end-to-end tabular dataset cleaning from a Linux/terminal CLI workflow',
      'Generates structured preprocessing_log.txt audit trails alongside exported processed CSVs',
      'Clean modular Python architecture separating imputation, encoding, outlier detection, and scaling',
    ],
    techStack: ['Python', 'Linux / CLI', 'ML Models', 'Data Pipelines', 'Git'],
    previewType: 'showcase',
    previewSnippet: null,
    repoUrl: 'https://github.com/hkbharti/ml_preprocessing_cli',
    demoUrl: null,
    featured: false,
    sortOrder: 50,
    published: true,
    publishedAt: '2023-12-30T00:00:00Z',
    updatedAt: '2023-12-30T00:00:00Z',
  },
  {
    id: 6,
    slug: 'yacht-hydrodynamics-ml',
    title: 'Yacht Hydrodynamics Resistance Predictor',
    tagline: 'Supervised ML regression pipeline predicting residuary resistance of sailing yachts at the initial design stage',
    category: 'ML REGRESSION MODEL',
    collectionName: 'AI & ML Models',
    statusLabel: 'GITHUB REPO',
    timeframe: '2023',
    metricBadge: 'Python • ML Regression',
    summary:
      'Supervised machine learning study modeling non-linear hull geometry parameters to predict sailing yacht residuary resistance from the UCI Yacht Hydrodynamics dataset.',
    problem:
      'Evaluating hull performance early in naval design is expensive without accurate data-driven resistance models.',
    architecture:
      'End-to-end Python ML workflow covering exploratory analysis on yacht_hydro.csv, feature correlation inspection, regression model training, and error-metric comparison.',
    outcomes: [
      'Trained and evaluated supervised regression models on hydrodynamic hull geometry features',
      'Analyzed non-linear Froude-number relationships impacting residuary resistance',
      'Reproducible Python & Jupyter workflow with structured dataset evaluation',
    ],
    techStack: ['Python', 'ML Models', 'Regression', 'Data Analysis', 'Git'],
    previewType: 'showcase',
    previewSnippet: null,
    repoUrl: 'https://github.com/hkbharti/Yacht-Hydrodynamics-project',
    demoUrl: null,
    featured: false,
    sortOrder: 60,
    published: true,
    publishedAt: '2023-04-10T00:00:00Z',
    updatedAt: '2023-04-10T00:00:00Z',
  },
];

const api = process.env.HUB_API_URL?.replace(/\/$/, '');

export async function getPublicProjects(): Promise<ProjectItem[]> {
  if (!api) return FALLBACK_PROJECTS;
  try {
    const res = await fetch(`${api}/api/public/projects`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return FALLBACK_PROJECTS;
    const data = await res.json();
    return Array.isArray(data) ? data : FALLBACK_PROJECTS;
  } catch {
    return FALLBACK_PROJECTS;
  }
}

export async function getOwnerProjects(): Promise<ProjectItem[] | null> {
  const session = (await cookies()).get('HUBSESSION');
  if (!api || !session) return null;
  try {
    const res = await fetch(`${api}/api/owner/projects`, {
      headers: { Cookie: 'HUBSESSION=' + encodeURIComponent(session.value) },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

export async function getProjectsForViewer(isOwner: boolean): Promise<{ projects: ProjectItem[]; fromDatabase: boolean }> {
  if (!api) return { projects: FALLBACK_PROJECTS, fromDatabase: false };
  if (isOwner) {
    const ownerProjects = await getOwnerProjects();
    if (ownerProjects) return { projects: ownerProjects, fromDatabase: true };
  }
  try {
    const res = await fetch(`${api}/api/public/projects`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) return { projects: data, fromDatabase: true };
    }
  } catch {}
  return { projects: FALLBACK_PROJECTS, fromDatabase: false };
}

export async function getProjectBySlug(slug: string, isOwner: boolean): Promise<ProjectItem | null> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  if (!api) return FALLBACK_PROJECTS.find((p) => p.slug === slug) ?? null;

  if (isOwner) {
    const session = (await cookies()).get('HUBSESSION');
    if (session) {
      try {
        const res = await fetch(`${api}/api/owner/projects/${slug}`, {
          headers: { Cookie: 'HUBSESSION=' + encodeURIComponent(session.value) },
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) return res.json();
        if (res.status === 404) return null;
      } catch {}
    }
  }

  try {
    const res = await fetch(`${api}/api/public/projects/${slug}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) return res.json();
    if (res.status === 404) return null;
  } catch {}

  return FALLBACK_PROJECTS.find((p) => p.slug === slug) ?? null;
}
