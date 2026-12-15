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
