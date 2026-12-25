'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Award,
  BookMarked,
  BookOpen,
  Briefcase,
  Code2,
  Copy,
  Cpu,
  FileText,
  Flame,
  FlaskConical,
  GraduationCap,
  Layers,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  SquareTerminal,
  Terminal,
  Timer,
  Zap,
} from 'lucide-react';
import {
  ASCII_BLUEPRINT_COMPACT,
  buildSemanticMatches,
  type BookItem,
  type HabitTrack,
  type HeatmapDay,
} from '../lib/hub-data';
import {
  certifications,
  education,
  experience,
  skillGroups,
  spokenLanguages,
} from '../lib/portfolio';
import type { Note } from '../lib/vault';
import type { ProjectItem } from '../lib/projects';
import { UNAVAILABLE_GITHUB, type GitHubSnapshot } from '../lib/github';
import { useHub } from './hub-provider';
import CpuVisualizer from './cpu-visualizer';
import { WeeklyReviewCard } from './weekly-review-card';

const RADAR_DOMAINS = [
  { label: 'Graphs', topics: ['Graphs'] },
  { label: 'Dynamic Prog.', topics: ['Dynamic Programming'] },
  { label: 'Trees', topics: ['Trees'] },
  { label: 'Sliding Window', topics: ['Sliding Window'] },
  { label: 'Binary Search', topics: ['Binary Search'] },
  { label: 'Systems & ML', topics: ['DBMS & SQL', 'NLP & ML', 'Java Concurrency'] },
];

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65S8.93 17.38 9 18v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

export default function OverviewWorkspace({
  liveNotes,
  isSampleMode,
  liveProjects = [],
  initialGitHub = UNAVAILABLE_GITHUB,
  initialBooks,
  initialHabits,
  initialHeatmap,
}: {
  liveNotes: Note[] | null;
  isSampleMode: boolean;
  liveProjects?: ProjectItem[];
  initialGitHub?: GitHubSnapshot;
  initialBooks?: BookItem[];
  initialHabits?: HabitTrack[];
  initialHeatmap?: HeatmapDay[];
}) {
  const {
    isOwner,
    dsaEntries,
    books: ctxBooks,
    habits: ctxHabits,
    heatmapData: ctxHeatmapData,
    libraryHydrated,
    setBriefOpen,
    setArchModal,
    setResumeOpen,
    setAdminModal,
    setActiveBookId,
    copyToClipboard,
    showToast,
    navigateToTarget,
  } = useHub();

  const books = libraryHydrated ? ctxBooks : (initialBooks ?? ctxBooks);
  const habits = libraryHydrated ? ctxHabits : (initialHabits ?? ctxHabits);
  const heatmapData = libraryHydrated ? ctxHeatmapData : (initialHeatmap ?? ctxHeatmapData);

  const [inlineQuery, setInlineQuery] = useState('');
  const [github, setGithub] = useState<GitHubSnapshot>(initialGitHub);
  const [refreshingGithub, setRefreshingGithub] = useState(false);
  const [showInlineAscii, setShowInlineAscii] = useState(false);

  async function handleRefreshGithub() {
    if (!isOwner) {
      showToast('Sign in as Owner to force-refresh the GitHub snapshot');
      return;
    }
    setRefreshingGithub(true);
    try {
      const res = await fetch('/api/owner/github/refresh', { method: 'POST' });
      if (!res.ok) {
        showToast(`GitHub refresh failed (${res.status})`);
        return;
      }
      const next = (await res.json()) as GitHubSnapshot;
      setGithub(next);
      showToast(
        next.status === 'LIVE'
          ? 'GitHub snapshot refreshed from GitHub API'
          : 'Upstream unavailable — serving cached GitHub snapshot'
      );
    } catch {
      showToast('Could not reach Spring API to refresh GitHub snapshot');
    } finally {
      setRefreshingGithub(false);
    }
  }

  const publishedNotesCount = liveNotes?.length ?? 0;
  const uniqueVaultTopics = useMemo(() => new Set(dsaEntries.map((d) => d.topic)).size, [dsaEntries]);
  const difficultySplit = useMemo(() => {
    const total = Math.max(1, dsaEntries.length);
    const easy = Math.round((dsaEntries.filter((d) => d.difficulty === 'Easy').length / total) * 100);
    const medium = Math.round((dsaEntries.filter((d) => d.difficulty === 'Medium').length / total) * 100);
    const hard = Math.max(0, 100 - easy - medium);
    return { easy, medium, hard };
  }, [dsaEntries]);

  const radarAxes = useMemo(() => {
    const counts = RADAR_DOMAINS.map((dom) => ({
      label: dom.label,
      count: dsaEntries.filter((e) => dom.topics.includes(e.topic)).length,
    }));
    const maxCount = Math.max(1, ...counts.map((c) => c.count));
    return counts.map((c) => ({
      label: c.label,
      count: c.count,
      val: Math.max(0.25, c.count / maxCount),
    }));
  }, [dsaEntries]);

  const activeReadingBooks = useMemo(
    () =>
      books
        .filter((b) => b.status !== 'Completed' && b.currentPage < b.totalPages)
        .sort((a, b) => (a.status === 'Reading' ? 0 : 1) - (b.status === 'Reading' ? 0 : 1))
        .slice(0, 4),
    [books]
  );
  const ddiaBook = activeReadingBooks.find((b) => b.id === 'ddia') ?? activeReadingBooks[0] ?? books[0] ?? null;
  const ddiaPct =
    ddiaBook && ddiaBook.totalPages > 0
      ? Math.min(100, Math.round((ddiaBook.currentPage / ddiaBook.totalPages) * 100))
      : 0;
  const maxStreak = habits.length > 0 ? Math.max(...habits.map((h) => h.streak)) : 0;
  const totalDeepHours = useMemo(() => {
    const mins = heatmapData.reduce((acc, d) => acc + d.dsa + d.reading + d.hobbies, 0);
    return Math.round(mins / 60);
  }, [heatmapData]);
  const weeklyPct = useMemo(() => {
    const actual = habits.reduce((acc, h) => acc + h.weeklyActualMins, 0);
    const target = habits.reduce((acc, h) => acc + h.weeklyTargetMins, 0);
    return Math.min(100, Math.round((actual / target) * 100));
  }, [habits]);

  const inlineMatches = useMemo(
    () => (inlineQuery.trim() ? buildSemanticMatches(inlineQuery, dsaEntries, books, isOwner).slice(0, 4) : []),
    [inlineQuery, dsaEntries, books, isOwner]
  );

  const recent112 = useMemo(() => heatmapData.slice(-112), [heatmapData]);
  const recent48 = useMemo(() => heatmapData.slice(-48), [heatmapData]);

  // Radar SVG geometry
  const radarGeometry = useMemo(() => {
    const cx = 170;
    const cy = 132;
    const maxR = 85;
    const n = radarAxes.length;
    const pt = (idx: number, ratio: number) => {
      const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
      return {
        x: cx + maxR * ratio * Math.cos(angle),
        y: cy + maxR * ratio * Math.sin(angle),
      };
    };
    const rings = [0.25, 0.5, 0.75, 1.0].map((lvl) =>
      radarAxes.map((_, i) => {
        const p = pt(i, lvl);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }).join(' ')
    );
    const dataPoly = radarAxes.map((ax, i) => {
      const p = pt(i, ax.val);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');
    const points = radarAxes.map((ax, i) => ({
      ax,
      outer: pt(i, 1.0),
      lbl: pt(i, 1.25),
      data: pt(i, ax.val),
    }));
    return { cx, cy, rings, dataPoly, points };
  }, [radarAxes]);

  function scrollToCard(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('border-brand');
    setTimeout(() => el.classList.remove('border-brand'), 1500);
  }

  return (
    <section className="animate-view space-y-6">
      {/* OWNER-ONLY WEEKLY REVIEW & STREAKS AT RISK */}
      <WeeklyReviewCard compact />

      {/* 1. UPGRADED 2-COLUMN BENTO HERO */}
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        {/* Left Column (7 cols): Identity, Stack, CTAs & Contact */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-hairline bg-surface p-6 sm:p-7 lg:col-span-7">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-brand/10 opacity-25 blur-3xl" />

          <div>
            {/* Status Pill Row */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-mastery/35 bg-mastery/10 px-3 py-1 text-xs font-semibold text-mastery">
                <span className="h-2 w-2 rounded-full bg-mastery" />
                2+ YRS JAVA ENGINEER @ TCS
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-progress/30 bg-progress/10 px-2.5 py-1 text-[11px] font-medium text-progress">
                🏆 2× TCS Award Winner
              </span>
            </div>

            {/* Name, Role & Concise Summary */}
            <div className="mt-4">
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                Hrishikesh Bharti
              </h1>
              <p className="mt-1 text-sm font-medium text-brand sm:text-base">
                Software Developer • Java &amp; Spring Boot Backend Engineer
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Java Software Engineer with 2+ years at Tata Consultancy Services, focused on backend development with
                Java and Spring Boot. I write clean, scalable Java code, work confidently with SQL and Linux, and handle
                DevOps automation and CI/CD pipelines using Jenkins and Docker for reliable releases. I also bring a
                working knowledge of AI and ML to build smarter, future-ready solutions.
              </p>
            </div>

            {/* Core Stack Pills */}
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="rounded-md border border-brand/35 bg-brand/15 px-2.5 py-1 text-[11px] font-semibold text-brand">
                Java 21
              </span>
              <span className="rounded-md border border-mastery/30 bg-mastery/10 px-2.5 py-1 text-[11px] font-medium text-mastery">
                Spring Boot
              </span>
              <span className="rounded-md border border-hairline bg-obsidian px-2.5 py-1 text-[11px] text-ink">
                PostgreSQL / MySQL
              </span>
              <span className="rounded-md border border-hairline bg-obsidian px-2.5 py-1 text-[11px] text-ink">
                Docker / Jenkins
              </span>
              <span className="rounded-md border border-progress/30 bg-progress/10 px-2.5 py-1 text-[11px] font-medium text-progress">
                Auth0 / OIDC
              </span>
            </div>

            {/* Primary Hero CTAs */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setArchModal('topology')}
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-brandInk shadow-sm transition hover:bg-brandHover hover:text-white active:scale-[0.99]"
              >
                <Cpu className="h-4 w-4" />
                View System Architecture
              </button>

              <button
                type="button"
                onClick={() => setBriefOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-brand/40 bg-brand/15 px-4 py-2.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
              >
                <Zap className="h-4 w-4" />
                Quick introduction
              </button>

              <button
                type="button"
                onClick={() => setResumeOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-obsidian px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-mastery/60 hover:bg-surfaceHover"
              >
                <FileText className="h-4 w-4 text-mastery" />
                Resume / CV
              </button>

              {isOwner && (
                <Link
                  href="/vault"
                  className="inline-flex items-center gap-2 rounded-xl border border-mastery/40 bg-mastery/10 px-4 py-2.5 text-xs font-semibold text-mastery transition hover:bg-mastery hover:text-obsidian"
                >
                  <Code2 className="h-4 w-4" />
                  Explore DSA Vault
                </Link>
              )}
            </div>
          </div>

          {/* Contact & Social Pills */}
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-hairline pt-4 text-xs">
            <button
              type="button"
              onClick={() => copyToClipboard('+91-7209739906', 'Phone number copied: +91-7209739906')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-[11px] text-ink transition hover:border-brand/50 hover:text-brand"
            >
              <Phone className="h-3.5 w-3.5 text-mastery" />
              +91-7209739906
              <Copy className="h-3 w-3 text-muted" />
            </button>

            <button
              type="button"
              onClick={() =>
                copyToClipboard('hrishikesh.bharti.dev@gmail.com', 'Email copied: hrishikesh.bharti.dev@gmail.com')
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-[11px] text-ink transition hover:border-brand/50 hover:text-brand"
            >
              <Mail className="h-3.5 w-3.5 text-brand" />
              hrishikesh.bharti.dev@gmail.com
              <Copy className="h-3 w-3 text-muted" />
            </button>

            <a
              href="https://github.com/hkbharti"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-[11px] text-muted transition hover:border-brand/50 hover:text-ink"
            >
              <GithubIcon className="h-3.5 w-3.5 text-ink" />
              github.com/hkbharti
            </a>

            <a
              href="https://linkedin.com/in/rishikesh-bharti"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-[11px] text-muted transition hover:border-brand/50 hover:text-ink"
            >
              <LinkedinIcon className="h-3.5 w-3.5 text-brand" />
              linkedin.com/in/rishikesh-bharti
            </a>
          </div>
        </div>

        {/* Right Column (5 cols): Live System Status & Telemetry Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-5">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-brand/30 bg-brand/15 text-brand">
                  <Activity className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-bold text-ink">Live System Telemetry</h2>
                  <p className="text-[10px] text-muted">Spring Boot 4 • Actuator /health</p>
                </div>
              </div>
              <span
                className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${
                  isOwner
                    ? 'border-mastery/40 bg-mastery/15 text-mastery'
                    : 'border-brand/35 bg-brand/15 text-brand'
                }`}
              >
                {isOwner ? 'FULL ADMIN OIDC' : 'PUBLIC OVERVIEW DTO'}
              </span>
            </div>

            {/* RBAC Context */}
            <div className="rounded-xl border border-hairline bg-obsidian/90 p-3.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="uppercase tracking-wider text-muted">RBAC Security Context</span>
                <span className={`font-semibold ${isOwner ? 'text-mastery' : 'text-brand'}`}>
                  {isOwner ? 'ROLE_ADMIN: FULL WORKSPACE' : 'ROLE_GUEST: PUBLIC OVERVIEW'}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {isOwner
                  ? 'Full owner access granted via Auth0 / OIDC. Knowledge Vault, Study Hub, Bookshelf, Habits, Review & Journal unlocked.'
                  : 'Serving sanitized public overview DTOs. Private code vaults, book chapters & habit logs require Owner Login.'}
              </p>
            </div>

            {/* Reading Focus + Active Streak */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  if (isOwner) setActiveBookId('ddia');
                  else scrollToCard('overview-books-card');
                }}
                className="group rounded-xl border border-hairline bg-obsidian/90 p-3.5 text-left transition hover:border-progress/60"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-wider text-progress">Current Focus</span>
                  <BookOpen className="h-3.5 w-3.5 text-progress" />
                </div>
                <div className="mt-1 text-sm font-bold text-ink tabular-nums">DDIA — {ddiaPct}%</div>
                <div className="mt-0.5 truncate text-[11px] text-muted">Designing Data-Intensive Apps</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isOwner) navigateToTarget('dsa', dsaEntries[0].id);
                  else scrollToCard('overview-habits-card');
                }}
                className="group rounded-xl border border-hairline bg-obsidian/90 p-3.5 text-left transition hover:border-mastery/60"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-wider text-mastery">Active Streak</span>
                  <span className="text-xs">🔥</span>
                </div>
                <div className="mt-1 text-sm font-bold text-mastery tabular-nums">{maxStreak} Days</div>
                <div className="mt-0.5 text-[11px] text-muted">Daily Java / DSA &amp; Deep Work</div>
              </button>
            </div>

            {/* Workspace & Data Inventory */}
            <div className="rounded-xl border border-hairline bg-obsidian/90 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wider text-muted">Workspace Inventory</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-mastery">
                  <span className="h-1.5 w-1.5 rounded-full bg-mastery" />
                  {isSampleMode ? 'Local Mode' : 'PostgreSQL Live'}
                </span>
              </div>
              <div className="mt-1.5 text-xs font-semibold text-ink tabular-nums">
                {liveProjects.length} Projects • {publishedNotesCount} Published Notes • {dsaEntries.length} Vault Entries
              </div>
              <div className="mt-1 text-[10px] text-muted">
                Flyway V1–V15 • 7 GIN FTS Indexes • GHCR + Render Live
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="rounded border border-hairline bg-obsidian px-2 py-0.5 text-[10px] text-ink">Java 21</span>
              <span className="rounded border border-hairline bg-obsidian px-2 py-0.5 text-[10px] text-mastery">
                Spring Boot 4
              </span>
              <span className="rounded border border-hairline bg-obsidian px-2 py-0.5 text-[10px] text-muted">
                PostgreSQL 16
              </span>
              <span className="rounded border border-hairline bg-obsidian px-2 py-0.5 text-[10px] text-muted">
                Auth0 OIDC
              </span>
              <span className="rounded border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10px] text-mastery">
                GIN FTS + PWA
              </span>
            </div>
          </div>

          <div className="mt-3.5 flex items-center justify-between border-t border-hairline pt-3 text-[10.5px] text-muted">
            <span>
              Shortcut: <kbd className="rounded border border-hairline bg-obsidian px-1 py-0.5 font-mono text-ink">⌘⇧L</kbd> {isOwner ? 'Projects' : 'Owner Login'}
            </span>
            {isOwner ? (
              <Link href="/projects" className="font-semibold text-mastery hover:underline">
                Manage Projects →
              </Link>
            ) : (
              <Link href="/login" className="font-semibold text-brand hover:underline">
                Unlock Owner Mode →
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* 2. OWNER-ONLY QUICK-CAPTURE COMMAND BAR */}
      {isOwner && (
        <div className="animate-view rounded-2xl border border-mastery/35 bg-surface p-3.5 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-mastery/15 text-mastery">
                <Terminal className="h-4 w-4" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded border border-mastery/40 bg-mastery/15 px-2 py-0.5 text-[10px] font-bold text-mastery">
                    ADMIN MODE
                  </span>
                  <span className="text-xs font-bold text-ink">OWNER QUICK-CAPTURE</span>
                </div>
                <p className="text-[11px] text-muted">
                  Authenticated via Auth0 OIDC + Spring Security • All owner tabs &amp; write controls unlocked
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAdminModal('project')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-mastery/40 bg-mastery/15 px-3 py-1.5 text-xs font-semibold text-mastery transition hover:bg-mastery hover:text-obsidian"
              >
                <Layers className="h-3.5 w-3.5" />+ Add Project
              </button>
              <button
                type="button"
                onClick={() => setAdminModal('dsa')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-brand/40 bg-brand/15 px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
              >
                <Code2 className="h-3.5 w-3.5" />+ Log DSA Note
              </button>
              <button
                type="button"
                onClick={() => setAdminModal('book')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-progress/40 bg-progress/15 px-3 py-1.5 text-xs font-semibold text-progress transition hover:bg-progress hover:text-obsidian"
              >
                <BookMarked className="h-3.5 w-3.5" />+ Add Book Takeaway
              </button>
              <button
                type="button"
                onClick={() => setAdminModal('habit')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-mastery/40 bg-mastery/15 px-3 py-1.5 text-xs font-semibold text-mastery transition hover:bg-mastery hover:text-obsidian"
              >
                <Timer className="h-3.5 w-3.5" />+ Log Habit Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. INLINE ML-POWERED "ASK MY KNOWLEDGE BASE" BAR */}
      <div className="space-y-3.5 rounded-2xl border border-brand/35 bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand" />
            <h2 className="font-display text-sm font-bold text-ink">
              Search My Knowledge Base — Instant Keyword Search
            </h2>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[10.5px] font-semibold ${
              isOwner
                ? 'border-mastery/35 bg-mastery/15 text-mastery'
                : 'border-brand/30 bg-brand/10 text-brand'
            }`}
          >
            {isOwner ? 'FULL PRIVATE VAULT SCOPE' : 'PUBLIC OVERVIEW SCOPE'}
          </span>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" />
          <input
            type="text"
            value={inlineQuery}
            onChange={(e) => setInlineQuery(e.target.value)}
            placeholder="Ask about Spring Boot & Jenkins CI/CD, TCS 99% reliability, DSA mastery, or System design books..."
            className="w-full rounded-xl border border-hairline bg-obsidian py-3 pl-10 pr-24 text-xs text-ink placeholder-muted focus:border-brand focus:outline-none sm:text-sm"
          />
          {inlineQuery && (
            <button
              type="button"
              onClick={() => setInlineQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-hairline bg-surface px-2 py-1 text-[10px] text-muted hover:text-ink"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="mr-1 text-muted">Try query:</span>
          {['Spring Boot & Jenkins CI/CD', 'TCS 99% reliability', 'DSA mastery', 'System design books'].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setInlineQuery(q)}
              className="rounded-lg border border-hairline bg-obsidian px-2.5 py-1 text-muted transition hover:border-brand/60 hover:text-ink"
            >
              {q}
            </button>
          ))}
        </div>

        {inlineQuery.trim() && (
          <div className="animate-view space-y-2 border-t border-hairline pt-3.5">
            {inlineMatches.length === 0 ? (
              <div className="rounded-xl border border-hairline bg-obsidian p-4 text-center text-xs text-muted">
                No vector matches found for &ldquo;<span className="text-ink">{inlineQuery}</span>&rdquo;.
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between px-1 text-[10.5px] text-muted">
                  <span>Top {inlineMatches.length} keyword matches (pgvector semantic search planned)</span>
                  <span className={isOwner ? 'text-mastery' : 'text-brand'}>
                    {isOwner ? 'Full Private Access' : 'Public Overview Snippets Only'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {inlineMatches.map((m) => (
                    <button
                      key={`${m.type}-${m.id}`}
                      type="button"
                      onClick={() => navigateToTarget(m.type, m.id)}
                      className="group rounded-xl border border-hairline bg-obsidian p-3.5 text-left transition hover:border-brand/60 hover:bg-surfaceHover"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${
                            m.type === 'book'
                              ? 'bg-progress/15 text-progress'
                              : m.type === 'resume'
                              ? 'bg-mastery/15 text-mastery'
                              : 'bg-brand/15 text-brand'
                          }`}
                        >
                          {m.badge}
                        </span>
                        <span className="rounded border border-mastery/30 bg-mastery/10 px-1.5 py-0.5 text-[10px] font-semibold text-mastery tabular-nums">
                          {m.score.toFixed(2)} match
                        </span>
                      </div>
                      <div className="mt-1.5 font-display text-xs font-bold text-ink transition group-hover:text-brand">
                        {m.title}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted">{m.snippet}</p>
                      <div className="mt-2 flex items-center justify-between text-[10px] text-muted">
                        <span>{m.meta}</span>
                        <span className="text-brand">{isOwner ? 'Open full note →' : 'View overview →'}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* 4. PRODUCTION IMPACT KPI BENTO ROW (4 CARDS) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-muted">Production Reliability</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-mastery/10 text-mastery">
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-3xl font-bold text-mastery tabular-nums">99%</div>
          <p className="mt-1 text-xs text-muted">Java services optimized for performance &amp; scalability at TCS</p>
        </div>

        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-muted">Deployment Effort</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand/10 text-brand">
              <Terminal className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-3xl font-bold text-ink tabular-nums">-40%</div>
          <p className="mt-1 text-xs text-muted">Manual deployment effort eliminated via Bash scripting automation</p>
        </div>

        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-muted">Release Velocity</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-progress/10 text-progress">
              <Rocket className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-3xl font-bold text-progress tabular-nums">+30%</div>
          <p className="mt-1 text-xs text-muted">Faster release cycles via zero-downtime Jenkins &amp; Docker CI/CD</p>
        </div>

        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-muted">Env Setup Time</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand/10 text-brand">
              <FlaskConical className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-3xl font-bold text-ink tabular-nums">-40%</div>
          <p className="mt-1 text-xs text-muted">Cut test setup overhead building full-stack testing at MetaBrix Labs</p>
        </div>
      </div>

      {/* 5. LIVE ENGINEERING PULSE BENTO GRID */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Real GitHub Activity Pulse Card (7 cols) */}
        <div className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GithubIcon className="h-4 w-4 text-ink" />
                <h2 className="font-display text-base font-bold text-ink">GitHub Activity Pulse</h2>
                <a
                  href={github.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-brand hover:underline"
                >
                  @{github.username}
                </a>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10.5px] font-medium tabular-nums ${
                    github.status === 'UNAVAILABLE'
                      ? 'border-hairline bg-obsidian text-muted'
                      : github.status === 'STALE_CACHE'
                      ? 'border-progress/30 bg-progress/10 text-progress'
                      : 'border-mastery/30 bg-mastery/10 text-mastery'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      refreshingGithub
                        ? 'bg-progress'
                        : github.status === 'UNAVAILABLE'
                        ? 'bg-muted'
                        : 'bg-mastery'
                    }`}
                  />
                  {refreshingGithub
                    ? 'REFRESHING...'
                    : github.status === 'LIVE'
                    ? 'SPRING CACHE • LIVE'
                    : github.status === 'CACHED'
                    ? `SPRING CACHE • ${Math.max(1, Math.round(github.ttlSeconds / 60))}m TTL`
                    : github.status === 'STALE_CACHE'
                    ? 'CACHED SNAPSHOT'
                    : 'GITHUB OFFLINE'}
                </span>
                {isOwner && (
                  <button
                    type="button"
                    disabled={refreshingGithub}
                    onClick={handleRefreshGithub}
                    className="inline-flex items-center gap-1 rounded-md border border-hairline bg-obsidian px-2.5 py-1 text-[10.5px] text-muted transition hover:border-brand/50 hover:text-ink disabled:opacity-50"
                    title="Refresh GitHub snapshot via Spring Boot"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Refresh
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-hairline bg-obsidian p-3">
                <span className="text-[11px] text-muted">Public Repos</span>
                <div className="mt-0.5 text-lg font-bold text-ink tabular-nums">
                  {github.status === 'UNAVAILABLE' ? '—' : github.publicRepos}
                </div>
                <span className="text-[10px] text-brand">
                  {github.topLanguages.length > 0 ? github.topLanguages.slice(0, 3).join(' • ') : 'GitHub REST API'}
                </span>
              </div>
              <div className="rounded-xl border border-hairline bg-obsidian p-3">
                <span className="text-[11px] text-muted">Total Stars</span>
                <div className="mt-0.5 text-lg font-bold text-ink tabular-nums">
                  {github.status === 'UNAVAILABLE' ? '—' : github.totalStars}
                </div>
                <span className="text-[10px] text-mastery">Across public repos</span>
              </div>
              <div className="rounded-xl border border-hairline bg-obsidian p-3">
                <span className="text-[11px] text-muted">Followers</span>
                <div className="mt-0.5 text-lg font-bold text-ink tabular-nums">
                  {github.status === 'UNAVAILABLE' ? '—' : github.followers}
                </div>
                <span className="text-[10px] text-progress">
                  {github.fetchedAt ? `Synced ${new Date(github.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Live when online'}
                </span>
              </div>
            </div>

            {/* Recently Updated Public Repos (when live) */}
            {github.recentRepos.length > 0 && (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {github.recentRepos.map((repo) => (
                  <a
                    key={repo.name}
                    href={repo.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl border border-hairline bg-obsidian p-2.5 text-xs transition hover:border-brand/50"
                  >
                    <div className="truncate font-semibold text-ink">{repo.name}</div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-muted">
                      <span className="text-brand">{repo.language}</span>
                      <span>★ {repo.stars}</span>
                    </div>
                  </a>
                ))}
              </div>
            )}

            {/* 16-Week Practice Matrix */}
            <div className="mt-4 rounded-xl border border-hairline bg-obsidian p-3.5">
              <div className="mb-2 flex items-center justify-between text-[11px] text-muted">
                <span>16-Week Practice &amp; Study Matrix</span>
                <span className="text-[10px]">Sample tracker • DB persistence planned</span>
              </div>
              <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}>
                {recent112.map((day) => {
                  const total = day.dsa + day.reading + day.hobbies;
                  let bg = 'bg-surface border-hairline';
                  if (total > 0 && total <= 40) bg = 'bg-mastery/25 border-mastery/30';
                  else if (total > 40 && total <= 80) bg = 'bg-mastery/50 border-mastery/50';
                  else if (total > 80 && total <= 115) bg = 'bg-mastery/75 border-mastery/70';
                  else if (total > 115) bg = 'bg-mastery border-emerald-400';
                  return (
                    <div
                      key={day.date}
                      className={`h-3.5 w-full rounded-[3px] border ${bg}`}
                      title={`${day.date}: ${total} mins activity`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-hairline pt-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => navigateToTarget('dsa', 'merge-intervals')}
              className="group rounded-xl border border-hairline bg-obsidian p-3 text-left transition hover:border-brand/60 hover:bg-surfaceHover"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wider text-brand">Latest Solved DSA</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand" />
              </div>
              <div className="mt-1 truncate text-xs font-semibold text-ink">Merge Overlapping Intervals</div>
              <div className="mt-0.5 text-[10.5px] text-mastery tabular-nums">Time: O(N log N) • Space: O(N)</div>
            </button>

            <button
              type="button"
              onClick={() => navigateToTarget('book', 'ddia')}
              className="group rounded-xl border border-hairline bg-obsidian p-3 text-left transition hover:border-progress/60 hover:bg-surfaceHover"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wider text-progress">Latest Book Takeaway</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-progress" />
              </div>
              <div className="mt-1 truncate text-xs font-semibold text-ink">DDIA Ch. 3 • LSM-Trees &amp; SSTables</div>
              <div className="mt-0.5 text-[10.5px] text-muted">Storage Engines &amp; WAL Compaction</div>
            </button>
          </div>
        </div>

        {/* 6-Axis DSA & Systems Coverage SVG Radar Chart (5 cols) */}
        <div className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-ink">Vault Domain Coverage</h2>
              <p className="mt-0.5 text-xs text-muted">Distribution of curated entries across 6 engineering domains</p>
            </div>
            {isOwner && (
              <Link
                href="/vault"
                className="rounded-lg border border-hairline bg-obsidian px-2.5 py-1 text-[11px] text-brand transition hover:border-brand/50"
              >
                Vault →
              </Link>
            )}
          </div>

          <div className="my-2 flex items-center justify-center">
            <svg viewBox="0 0 340 265" className="w-full max-w-[330px] select-none overflow-visible" role="img" aria-label="6-axis DSA and Systems Pattern Mastery radar chart">
              {radarGeometry.rings.map((pts, i) => (
                <polygon key={i} points={pts} fill="none" stroke="var(--t-hairline)" strokeWidth={1} />
              ))}
              {radarGeometry.points.map(({ ax, outer, lbl }) => {
                const anchor =
                  lbl.x < radarGeometry.cx - 14 ? 'end' : lbl.x > radarGeometry.cx + 14 ? 'start' : 'middle';
                return (
                  <g key={ax.label}>
                    <line
                      x1={radarGeometry.cx}
                      y1={radarGeometry.cy}
                      x2={outer.x.toFixed(1)}
                      y2={outer.y.toFixed(1)}
                      stroke="var(--t-hairline)"
                      strokeWidth={1}
                    />
                    <text
                      x={lbl.x.toFixed(1)}
                      y={lbl.y.toFixed(1)}
                      textAnchor={anchor}
                      fill="var(--t-ink)"
                      fontSize="10.5"
                      fontWeight="600"
                    >
                      {ax.label}
                    </text>
                    <text
                      x={lbl.x.toFixed(1)}
                      y={(lbl.y + 12).toFixed(1)}
                      textAnchor={anchor}
                      fill="var(--t-muted)"
                      fontSize="9.5"
                    >
                      {ax.count} {ax.count === 1 ? 'entry' : 'entries'}
                    </text>
                  </g>
                );
              })}
              <polygon
                points={radarGeometry.dataPoly}
                fill="rgba(99, 102, 241, 0.24)"
                stroke="#6366F1"
                strokeWidth={2}
              />
              {radarGeometry.points.map(({ ax, data }) => (
                <circle
                  key={ax.label}
                  cx={data.x.toFixed(1)}
                  cy={data.y.toFixed(1)}
                  r={3.5}
                  fill="#10B981"
                  stroke="var(--t-obsidian)"
                  strokeWidth={1.5}
                />
              ))}
            </svg>
          </div>

          <div className="flex items-center justify-between border-t border-hairline pt-3 text-[11px] text-muted tabular-nums">
            <span>{dsaEntries.length} Curated Vault Entries</span>
            <span className="text-mastery font-semibold">{publishedNotesCount} Published Notes</span>
          </div>
        </div>
      </div>

      {/* 5.5 UNIFIED KNOWLEDGE & CONSISTENCY OVERVIEW BENTO */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Knowledge Vault, Bookshelf &amp; Consistency Overview
            </h2>
            <p className="text-xs text-muted">
              Consolidated public summary of algorithmic mastery, technical reading, and daily engineering discipline
            </p>
          </div>
          <span
            className={`rounded-md border px-2.5 py-1 text-[10.5px] font-semibold ${
              isOwner
                ? 'border-mastery/35 bg-mastery/15 text-mastery'
                : 'border-brand/30 bg-brand/10 text-brand'
            }`}
          >
            {isOwner ? 'FULL WORKSPACE LINKED' : 'CURATED PUBLIC SUMMARY'}
          </span>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-3">
          {/* Card A: DSA & Coding Vault Overview */}
          <div
            id="overview-dsa-card"
            className="flex flex-col justify-between space-y-4 rounded-2xl border border-hairline bg-surface p-5 transition"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand/35 bg-brand/15 text-brand">
                    <Code2 className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-sm font-bold text-ink">DSA &amp; Coding Vault</h3>
                    <p className="text-[10.5px] text-muted">
                      {dsaEntries.length} Entries • {uniqueVaultTopics} Domains
                    </p>
                  </div>
                </div>
                <span className="rounded border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10px] font-semibold text-mastery tabular-nums">
                  {publishedNotesCount} Live
                </span>
              </div>

              <div className="space-y-2 rounded-xl border border-hairline bg-obsidian p-3">
                <div className="flex items-center justify-between text-[10px] tabular-nums">
                  <span className="text-mastery">Easy {difficultySplit.easy}%</span>
                  <span className="text-progress">Medium {difficultySplit.medium}%</span>
                  <span className="text-rose-400">Hard {difficultySplit.hard}%</span>
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface">
                  <div className="bg-mastery" style={{ width: `${difficultySplit.easy}%` }} />
                  <div className="bg-progress" style={{ width: `${difficultySplit.medium}%` }} />
                  <div className="bg-rose-500" style={{ width: `${difficultySplit.hard}%` }} />
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] uppercase tracking-wider text-muted">Curated Showcase Highlights</div>
                {[
                  { title: 'Merge Overlapping Intervals', time: 'O(N log N)', topic: 'Sliding Window', space: 'O(N)' },
                  {
                    title: 'B-Tree Composite Indexing & Window Deduplication',
                    time: 'O(log N)',
                    topic: 'DBMS & SQL',
                    space: 'O(N)',
                  },
                  {
                    title: 'Java 21 Virtual Threads & CompletableFuture Fan-Out',
                    time: 'O(1) Park',
                    topic: 'Java Concurrency',
                    space: 'O(KB)',
                  },
                ].map((item) => (
                  <div key={item.title} className="rounded-xl border border-hairline bg-obsidian p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-ink">{item.title}</span>
                      <span className="shrink-0 text-[10px] font-semibold text-mastery tabular-nums">{item.time}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-muted">
                      <span className="text-brand">{item.topic}</span>
                      <span>Space: {item.space}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-hairline pt-3">
              <span className="text-[10.5px] text-muted">Java 21 &amp; Python 3</span>
              {isOwner ? (
                <Link href="/vault" className="text-[11px] font-semibold text-brand hover:underline">
                  Open Full Vault →
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] text-muted">
                  <Lock className="h-3 w-3" />
                  Full Code in Owner View
                </span>
              )}
            </div>
          </div>

          {/* Card B: Digital Bookshelf Overview */}
          <div
            id="overview-books-card"
            className="flex flex-col justify-between space-y-4 rounded-2xl border border-hairline bg-surface p-5 transition"
          >
            <div className="space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-progress/35 bg-progress/15 text-progress">
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-sm font-bold text-ink">Digital Bookshelf</h3>
                    <p className="text-[10.5px] text-muted">
                      {activeReadingBooks.length} Currently Reading • {books.length} Total
                    </p>
                  </div>
                </div>
                <span className="rounded border border-progress/30 bg-progress/10 px-2 py-0.5 text-[10px] font-semibold text-progress">
                  Active Queue
                </span>
              </div>

              <div className="space-y-2.5">
                {activeReadingBooks.length === 0 ? (
                  <div className="rounded-xl border border-hairline bg-obsidian p-3 text-xs text-muted">
                    All books in your library are completed. Open the Bookshelf to queue your next read.
                  </div>
                ) : (
                  activeReadingBooks.map((book) => {
                    const pct = Math.min(100, Math.round((book.currentPage / book.totalPages) * 100));
                    const barColor = pct === 100 ? '#10B981' : book.accentColor;
                    return (
                      <button
                        key={book.id}
                        type="button"
                        onClick={() => setActiveBookId(book.id)}
                        className="w-full rounded-xl border border-hairline bg-obsidian p-2.5 text-left transition hover:border-brand/50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-ink">{book.title}</span>
                          <span className="shrink-0 text-[10px] font-semibold tabular-nums" style={{ color: barColor }}>
                            {pct}%
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
                            <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                          </div>
                          <span className="text-[10px] leading-none text-progress">{'★'.repeat(book.rating)}</span>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-muted">{book.publicTakeaway}</p>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-hairline pt-3">
              <span className="text-[10.5px] text-muted">1-Line Core Takeaways</span>
              {isOwner ? (
                <Link href="/books" className="text-[11px] font-semibold text-progress hover:underline">
                  Open Full Bookshelf →
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] text-muted">
                  <Lock className="h-3 w-3" />
                  Chapter Notes in Owner View
                </span>
              )}
            </div>
          </div>

          {/* Card C: Habits & Consistency Overview */}
          <div
            id="overview-habits-card"
            className="flex flex-col justify-between space-y-4 rounded-2xl border border-hairline bg-surface p-5 transition"
          >
            <div className="space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-mastery/35 bg-mastery/15 text-mastery">
                    <Flame className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-sm font-bold text-ink">Habits &amp; Consistency</h3>
                    <p className="text-[10.5px] text-muted">52-Week Engineering Discipline</p>
                  </div>
                </div>
                <span className="rounded border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10px] font-semibold text-mastery tabular-nums">
                  🔥 {maxStreak}d
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-hairline bg-obsidian p-2.5 text-center">
                  <div className="text-[9.5px] uppercase text-muted">Streak</div>
                  <div className="mt-0.5 text-xs font-bold text-mastery tabular-nums">{maxStreak} Days</div>
                </div>
                <div className="rounded-xl border border-hairline bg-obsidian p-2.5 text-center">
                  <div className="text-[9.5px] uppercase text-muted">Deep Work</div>
                  <div className="mt-0.5 text-xs font-bold text-ink tabular-nums">{totalDeepHours} hrs</div>
                </div>
                <div className="rounded-xl border border-hairline bg-obsidian p-2.5 text-center">
                  <div className="text-[9.5px] uppercase text-muted">Weekly</div>
                  <div className="mt-0.5 text-xs font-bold text-progress tabular-nums">{weeklyPct}%</div>
                </div>
              </div>

              <div className="space-y-2">
                {habits.map((h) => {
                  const pct = Math.min(100, Math.round((h.weeklyActualMins / h.weeklyTargetMins) * 100));
                  return (
                    <div key={h.id} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="truncate pr-2 text-ink">{h.name}</span>
                        <span className="text-[10px] text-muted tabular-nums">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-obsidian">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: h.accentColor }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-hairline bg-obsidian p-2.5">
                <div className="mb-1.5 flex items-center justify-between text-[9.5px] text-muted">
                  <span>12-Week Consistency Spark-Grid</span>
                  <span className="text-mastery font-semibold">Live</span>
                </div>
                <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>
                  {recent48.map((day) => {
                    const total = day.dsa + day.reading + day.hobbies;
                    let bg = 'bg-surface border-hairline';
                    if (total > 0 && total <= 45) bg = 'bg-brand/35 border-brand/40';
                    else if (total > 45 && total <= 95) bg = 'bg-brand/75 border-brand';
                    else if (total > 95) bg = 'bg-mastery border-emerald-400';
                    return (
                      <div
                        key={day.date}
                        className={`h-2.5 w-full rounded-[2px] border ${bg}`}
                        title={`${day.date}: ${total}m`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-hairline pt-3">
              <span className="text-[10.5px] text-muted">4 Active Tracks</span>
              {isOwner ? (
                <Link href="/habits" className="text-[11px] font-semibold text-mastery hover:underline">
                  Open Full Habits →
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] text-muted">
                  <Lock className="h-3 w-3" />
                  Daily Logs in Owner View
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 6. EXPERIENCE, TECHNICAL SKILLS, EDUCATION, CERTIFICATIONS & LANGUAGES */}
      <div id="overview-experience-section" className="space-y-4 transition">
        <div>
          <h2 className="font-display text-lg font-bold text-ink">Experience, Technical Stack &amp; Credentials</h2>
          <p className="text-xs text-muted">
            Production backend engineering track record at Tata Consultancy Services &amp; MetaBrix Labs
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Experience Timeline (7 cols) */}
          <div className="space-y-4 rounded-2xl border border-hairline bg-surface p-6 lg:col-span-7">
            <div className="flex items-center gap-2 border-b border-hairline pb-3">
              <Briefcase className="h-4 w-4 text-brand" />
              <h3 className="font-display text-sm font-bold text-ink">Work Experience &amp; Recognition</h3>
            </div>

            <div className="space-y-4">
              {experience.map((job) => (
                <article key={job.company} className="rounded-xl border border-hairline bg-obsidian p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="font-display text-sm font-bold text-ink">{job.role}</h4>
                      <div className="text-xs font-semibold text-brand">{job.company}</div>
                    </div>
                    <div className="text-right text-[11px] text-muted">
                      <div>{job.dates}</div>
                      <div>{job.location}</div>
                    </div>
                  </div>
                  <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-muted">
                    {job.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                  {job.awards && (
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-hairline/70 pt-3">
                      {job.awards.map((award) => (
                        <span
                          key={award}
                          className="inline-flex items-center gap-1 rounded-md border border-progress/30 bg-progress/10 px-2.5 py-0.5 text-[11px] font-medium text-progress"
                        >
                          🏆 {award}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>

          {/* Technical Skills + Education + Certifications + Languages (5 cols) */}
          <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
            {/* Skills */}
            <div className="space-y-3 rounded-2xl border border-hairline bg-surface p-5">
              <div className="flex items-center gap-2 border-b border-hairline pb-2.5">
                <Layers className="h-4 w-4 text-mastery" />
                <h3 className="font-display text-sm font-bold text-ink">Technical Skills</h3>
              </div>
              <div className="space-y-2.5">
                {skillGroups.map((group) => (
                  <div key={group.name}>
                    <div className="text-[10.5px] uppercase tracking-wider text-muted">{group.name}</div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {group.items.map((item) => (
                        <span
                          key={item}
                          className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 text-[11px] text-ink"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Education */}
            <div className="space-y-2 rounded-2xl border border-hairline bg-surface p-5">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-brand" />
                <h3 className="font-display text-sm font-bold text-ink">Education</h3>
              </div>
              <div className="rounded-xl border border-hairline bg-obsidian p-3.5 text-xs">
                <div className="font-semibold text-ink">{education.institution}</div>
                <div className="text-brand">{education.degree}</div>
                <div className="mt-1 text-muted">{education.details}</div>
                <div className="mt-0.5 text-[11px] text-muted">{education.coursework}</div>
              </div>
            </div>

            {/* Certifications + Languages */}
            <div className="space-y-3 rounded-2xl border border-hairline bg-surface p-5">
              <div className="space-y-2 rounded-xl border border-hairline bg-obsidian p-4">
                <div className="text-[10.5px] uppercase tracking-wider text-muted">Certifications</div>
                <ul className="space-y-1.5 text-xs text-ink">
                  {certifications.map((cert, i) => (
                    <li key={cert} className="flex items-center gap-2">
                      <Award
                        className={`h-3.5 w-3.5 shrink-0 ${
                          i === 0 ? 'text-brand' : i === 1 ? 'text-mastery' : 'text-progress'
                        }`}
                      />
                      <span>{cert}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-hairline bg-obsidian px-4 py-3 text-xs">
                <span className="text-[11px] uppercase tracking-wider text-muted">Languages</span>
                <div className="flex items-center gap-2 font-medium text-ink">
                  {spokenLanguages.map((lang) => (
                    <span key={lang} className="rounded border border-hairline bg-surface px-2 py-0.5">
                      {lang}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 7. PUBLISHED NOTES FROM SPRING / POSTGRESQL (when live) */}
      {liveNotes && liveNotes.length > 0 && (
        <div className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <h2 className="font-display text-base font-bold text-ink">Published Knowledge Vault Notes</h2>
              <p className="text-xs text-muted">
                {isSampleMode ? 'Local example notes (HUB_API_URL unset)' : 'Live published notes served from Spring Boot & PostgreSQL'}
              </p>
            </div>
            <Link href="/vault" className="text-xs font-semibold text-brand hover:underline">
              Browse Vault →
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {liveNotes.slice(0, 3).map((note) => (
              <Link
                key={note.slug}
                href={`/vault/${note.slug}`}
                className="group rounded-xl border border-hairline bg-obsidian p-3.5 transition hover:border-brand/60 hover:bg-surfaceHover"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded border border-brand/30 bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand">
                    {note.topic}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted transition group-hover:text-brand" />
                </div>
                <div className="mt-2 font-display text-xs font-bold text-ink group-hover:text-brand">
                  {note.title}
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] text-muted">{note.body}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 8. PROJECTS & LIVE SIMULATORS */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Featured Engineering Projects &amp; Live Simulators</h2>
            <p className="text-xs text-muted">
              Curated Java, Spring Boot, SQL, DevOps &amp; Python ML projects aligned with core CV skills
            </p>
          </div>
          {isOwner ? (
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand/35 bg-brand/10 px-3.5 py-2 text-xs font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
            >
              Manage Projects →
            </Link>
          ) : (
            <a
              href="https://github.com/hkbharti"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand/35 bg-brand/10 px-3.5 py-2 text-xs font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
            >
              View GitHub Profile ↗
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          {/* Project 1: Flagship Architecture (5 cols) */}
          <div className="flex h-full flex-col justify-between space-y-4 rounded-2xl border border-brand/40 bg-surface p-5 sm:p-6 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md border border-brand/30 bg-brand/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-brand">
                  FLAGSHIP BACKEND SYSTEM
                </span>
                <span className="text-[11px] font-medium text-mastery tabular-nums">Live on Render • PG16 + OIDC</span>
              </div>

              <div>
                <h3 className="font-display text-lg font-bold text-ink">
                  TheLifeLibrary — Java / Spring Boot Portfolio &amp; Knowledge OS
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  Production backend system built with <strong className="text-ink">Java 21 &amp; Spring Boot 4</strong>{' '}
                  REST APIs, <strong className="text-ink">PostgreSQL 16 + Flyway</strong> (16 versioned migrations), and{' '}
                  <strong className="text-ink">Auth0 / OIDC</strong> RBAC — deployed via automated{' '}
                  <strong className="text-ink">Docker → GHCR → Render</strong> CI/CD pipelines.
                </p>
              </div>

              {/* CV-Aligned Engineering Highlights (balances height cleanly with CPU Visualizer) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-hairline bg-obsidian p-3">
                  <div className="text-[10px] uppercase tracking-wider text-muted">Backend &amp; API</div>
                  <div className="mt-0.5 text-xs font-bold text-ink">Java 21 • Spring Boot 4</div>
                  <div className="mt-0.5 text-[10.5px] text-muted">REST APIs, JUnit &amp; EmbeddedPostgres</div>
                </div>
                <div className="rounded-xl border border-hairline bg-obsidian p-3">
                  <div className="text-[10px] uppercase tracking-wider text-muted">SQL &amp; Search</div>
                  <div className="mt-0.5 text-xs font-bold text-mastery">PostgreSQL 16 + GIN</div>
                  <div className="mt-0.5 text-[10.5px] text-muted">Flyway V1–V16, ts_rank &amp; row locking</div>
                </div>
                <div className="rounded-xl border border-hairline bg-obsidian p-3">
                  <div className="text-[10px] uppercase tracking-wider text-muted">DevOps &amp; CI/CD</div>
                  <div className="mt-0.5 text-xs font-bold text-progress">Docker • Jenkins • GHCR</div>
                  <div className="mt-0.5 text-[10.5px] text-muted">3-container smoke tests &amp; auto-deploy</div>
                </div>
                <div className="rounded-xl border border-hairline bg-obsidian p-3">
                  <div className="text-[10px] uppercase tracking-wider text-muted">Security &amp; RBAC</div>
                  <div className="mt-0.5 text-xs font-bold text-brand">Auth0 / OIDC Proxy</div>
                  <div className="mt-0.5 text-[10.5px] text-muted">HttpOnly sessions &amp; strict SQL isolation</div>
                </div>
              </div>

              <ul className="space-y-1.5 rounded-xl border border-hairline bg-obsidian/70 p-3.5 text-[11.5px] text-muted">
                <li className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-mastery" />
                  <span>
                    <strong className="text-ink">Transactional Integrity:</strong> Row-level locking on reading sessions,
                    optimistic locking on vault revisions, and flat 2-query habit metrics.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                  <span>
                    <strong className="text-ink">Indexed Full-Text Search:</strong> PostgreSQL{' '}
                    <code className="font-mono text-[10.5px] text-ink">GIN to_tsvector</code> + Gzip compression across
                    vault notes, projects, study guides &amp; journals.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-progress" />
                  <span>
                    <strong className="text-ink">Verified Releases:</strong> Automated JUnit integration suite +
                    container smoke tests before publishing immutable GHCR images.
                  </span>
                </li>
              </ul>

              <div className="flex flex-wrap gap-1.5">
                <span className="rounded border border-hairline bg-obsidian px-2 py-0.5 text-[10.5px] text-ink">Java 21</span>
                <span className="rounded border border-hairline bg-obsidian px-2 py-0.5 text-[10.5px] text-ink">
                  Spring Boot 4
                </span>
                <span className="rounded border border-hairline bg-obsidian px-2 py-0.5 text-[10.5px] text-ink">
                  JUnit 5
                </span>
                <span className="rounded border border-hairline bg-obsidian px-2 py-0.5 text-[10.5px] text-mastery">
                  PostgreSQL 16 / SQL
                </span>
                <span className="rounded border border-hairline bg-obsidian px-2 py-0.5 text-[10.5px] text-brand">
                  REST API &amp; OIDC
                </span>
                <span className="rounded border border-hairline bg-obsidian px-2 py-0.5 text-[10.5px] text-progress">
                  Docker • Jenkins • CI/CD
                </span>
              </div>
            </div>

            <div className="space-y-3 border-t border-hairline pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setArchModal('topology')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white"
                >
                  <Cpu className="h-3.5 w-3.5" />
                  System Architecture
                </button>

                <button
                  type="button"
                  onClick={() => setShowInlineAscii((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-obsidian px-3 py-2 text-xs text-ink transition hover:border-brand/50"
                >
                  <SquareTerminal className="h-3.5 w-3.5 text-mastery" />
                  ASCII Blueprint
                </button>

                <Link
                  href="/projects/personal-knowledge-hub"
                  className="inline-flex items-center gap-1 rounded-xl border border-hairline bg-obsidian px-3 py-2 text-xs font-medium text-muted transition hover:border-brand/50 hover:text-brand"
                >
                  Deep Dive
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {showInlineAscii && (
                <div className="animate-view rounded-xl border border-hairline bg-obsidian p-3.5">
                  <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-wider text-brand">
                    <span>Inline ASCII Topology</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(ASCII_BLUEPRINT_COMPACT, 'ASCII Topology copied')}
                      className="text-muted hover:text-ink"
                    >
                      Copy
                    </button>
                  </div>
                  <pre className="overflow-x-auto font-mono text-[10.5px] leading-snug text-ink">
                    {ASCII_BLUEPRINT_COMPACT}
                  </pre>
                </div>
              )}
            </div>
          </div>

          {/* Project 2: CPU Scheduling Algorithms Visualizer (7 cols) */}
          <div className="lg:col-span-7">
            <CpuVisualizer />
          </div>
        </div>

        {/* Additional Published Projects from PostgreSQL */}
        {liveProjects.filter(
          (p) => p.slug !== 'personal-knowledge-hub' && p.slug !== 'cpu-scheduling-visualizer'
        ).length > 0 && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {liveProjects
              .filter((p) => p.slug !== 'personal-knowledge-hub' && p.slug !== 'cpu-scheduling-visualizer')
              .map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.slug}`}
                  className="group flex flex-col justify-between space-y-3 rounded-2xl border border-hairline bg-surface p-5 transition hover:border-brand/60"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md border border-brand/30 bg-brand/15 px-2 py-0.5 text-[10px] font-semibold text-brand">
                        {project.category}
                      </span>
                      {project.metricBadge && (
                        <span className="text-[11px] font-semibold text-mastery">{project.metricBadge}</span>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-base font-bold text-ink transition group-hover:text-brand">
                      {project.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{project.summary}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {project.techStack.slice(0, 4).map((t) => (
                        <span
                          key={t}
                          className="rounded border border-hairline bg-obsidian px-2 py-0.5 text-[10px] text-ink"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
                      View Details
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
          </div>
        )}
      </div>
    </section>
  );
}
