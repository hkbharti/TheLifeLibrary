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
    title: 'TheLifeLibrary — Personal Knowledge Management & Applied ML Hub',
    tagline: 'Modular Java 21 / Spring Boot 4 backend + Next.js 16 portfolio & private engineering workbench',
    category: 'FLAGSHIP ARCHITECTURE',
    statusLabel: 'IN DEVELOPMENT',
    timeframe: '2025 – Present',
    metricBadge: 'Sub-35ms HNSW',
    summary:
      'Production-grade PKM & Life-Tracking platform uniting a public engineering portfolio with a private DSA & Tech Vault, Digital Bookshelf, and 52-week Consistency Tracker under strict Keycloak OIDC RBAC.',
    problem:
      'Engineering notes, DSA patterns, book takeaways, and daily practice logs were scattered across separate tools with no clean boundary between private working notes and a recruiter-ready showcase.',
    architecture:
      'Next.js 16 App Router frontend talks server-to-server with a Java 21 / Spring Boot 4 modular monolith secured by Keycloak OIDC + Spring Security. PostgreSQL 16 with Flyway migrations stores relational entities and published projections, designed to pair with pgvector HNSW embeddings and Redis caching.',
    outcomes: [
      'Strict public vs. owner RBAC enforced at the SQL query and Spring Security layers',
      'Zero-leak publication filtering for drafts and scheduled entries verified by EmbeddedPostgres integration tests',
      'Interactive bento portfolio with recruiter brief, print-ready CV modal, and dual-language code workbench',
    ],
    techStack: ['Java 21', 'Spring Boot 4', 'Next.js 16', 'PostgreSQL 16', 'Keycloak OIDC', 'pgvector', 'Redis 7'],
    previewType: 'architecture',
    previewSnippet: null,
    repoUrl: 'https://github.com/hkbharti/TheLifeLibrary',
    demoUrl: '/',
    featured: true,
    sortOrder: 10,
    published: true,
    publishedAt: '2026-12-14T00:00:00Z',
    updatedAt: '2026-12-14T00:00:00Z',
  },
  {
    id: 2,
    slug: 'cpu-scheduling-visualizer',
    title: 'CPU Scheduling Algorithms Visualizer',
    tagline: 'Interactive OS process scheduler simulating FCFS, SJF, SRT (Preemptive), and Round Robin in real time',
    category: 'INTERACTIVE SIMULATOR',
    statusLabel: 'COMPLETED',
    timeframe: 'Mar 2023 – Jun 2023',
    metricBadge: '4 OS Algorithms',
    summary:
      'Designed and built an interactive visualizer supporting FCFS, SJF (Non-Preemptive), SRT (Preemptive), and Round Robin (q=2) CPU scheduling algorithms with editable process tables, live Gantt chart execution timelines, and turnaround/waiting time metrics.',
    problem:
      'Operating system scheduling trade-offs such as convoy effect in FCFS, starvation risks in SJF/SRT, and context-switch overhead in Round Robin are difficult to intuit from static textbook tables alone.',
    architecture:
      'Modeled each scheduling policy using clean object-oriented Java abstractions (Process, SchedulerPolicy, GanttSlice, MetricsSummary) with deterministic tick-by-tick simulation and zero-coupling UI rendering for instant comparison across policies.',
    outcomes: [
      'Live interactive browser simulator embedded directly inside this portfolio',
      'Real-time calculation of Completion Time (CT), Turnaround Time (TAT), and Waiting Time (WT)',
      'Supports custom arrival and burst times with instant Gantt timeline recalculation',
    ],
    techStack: ['Java', 'OOP', 'Algorithm Design', 'Operating Systems', 'TypeScript'],
    previewType: 'cpu-visualizer',
    previewSnippet: null,
    repoUrl: 'https://github.com/hkbharti',
    demoUrl: '/projects/cpu-scheduling-visualizer',
    featured: true,
    sortOrder: 20,
    published: true,
    publishedAt: '2026-12-14T00:00:00Z',
    updatedAt: '2026-12-14T00:00:00Z',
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
