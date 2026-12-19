'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Cpu,
  Download,
  FileText,
  Lock,
  Mail,
  Pencil,
  Phone,
  Printer,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  ARCH_NODE_SPECS,
  ASCII_BLUEPRINT_FULL,
  HABIT_CATEGORY_PRESETS,
  HABIT_ICON_OPTIONS,
  HABIT_MOODS,
  type HabitIconName,
  type HabitTrackingType,
} from '../lib/hub-data';
import type { SearchHit } from '../lib/search';
import { useHub } from './hub-provider';

export default function HubModals() {
  const { briefOpen, commandOpen, archModal, resumeOpen, adminModal, activeBookId } = useHub();
  const anyModalOpen =
    briefOpen || commandOpen || Boolean(archModal) || resumeOpen || Boolean(adminModal) || Boolean(activeBookId);

  useEffect(() => {
    if (!anyModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [anyModalOpen]);

  return (
    <>
      <BriefDrawer />
      <ArchModal />
      <CommandModal />
      <BookDetailModal />
      <AdminLogModal />
      <ResumeModal />
      <ToastStack />
    </>
  );
}

/* =========================================================================
   1. 30-SECOND RECRUITER BRIEF SLIDE-OVER DRAWER
   ========================================================================= */
function BriefDrawer() {
  const { briefOpen, setBriefOpen, setResumeOpen, copyToClipboard } = useHub();
  if (!briefOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) setBriefOpen(false);
      }}
    >
      <aside className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-hairline bg-surface p-6 shadow-modal animate-drawer">
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-hairline pb-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/35 bg-brand/15 px-2.5 py-0.5 text-[10px] font-semibold text-brand">
                <Zap className="h-3 w-3" />
                30-SECOND EXECUTIVE BRIEF
              </span>
              <h2 className="mt-2 font-display text-xl font-extrabold text-ink">Hrishikesh Bharti</h2>
              <p className="text-xs text-muted">Backend Java &amp; Spring Boot Engineer • TCS</p>
            </div>
            <button
              type="button"
              onClick={() => setBriefOpen(false)}
              className="rounded-lg border border-hairline bg-obsidian p-1.5 text-muted hover:text-ink"
              aria-label="Close introduction drawer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-hairline bg-obsidian p-3">
              <span className="text-[10px] uppercase text-muted">Experience</span>
              <div className="mt-0.5 text-lg font-bold text-ink tabular-nums">2+ Years</div>
              <span className="text-[11px] text-brand">TCS + MetaBrix</span>
            </div>
            <div className="rounded-xl border border-hairline bg-obsidian p-3">
              <span className="text-[10px] uppercase text-muted">Reliability</span>
              <div className="mt-0.5 text-lg font-bold text-mastery tabular-nums">99%</div>
              <span className="text-[11px] text-muted">Prod Java Services</span>
            </div>
            <div className="rounded-xl border border-hairline bg-obsidian p-3">
              <span className="text-[10px] uppercase text-muted">Deploy Effort</span>
              <div className="mt-0.5 text-lg font-bold text-ink tabular-nums">-40%</div>
              <span className="text-[11px] text-muted">Bash Automation</span>
            </div>
            <div className="rounded-xl border border-hairline bg-obsidian p-3">
              <span className="text-[10px] uppercase text-muted">Release Speed</span>
              <div className="mt-0.5 text-lg font-bold text-progress tabular-nums">+30%</div>
              <span className="text-[11px] text-muted">Jenkins &amp; Docker</span>
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl border border-progress/30 bg-progress/10 p-3.5">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-progress">
              Verified Recognition @ TCS
            </div>
            <div className="text-xs font-semibold text-ink">🏆 Team of the Year - QA</div>
            <div className="text-xs font-semibold text-ink">🏆 Delivery Team of the Year</div>
          </div>

          <div className="space-y-2">
            <div className="text-[10.5px] uppercase tracking-wider text-muted">Core Production Stack</div>
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-md border border-brand/35 bg-brand/15 px-2.5 py-1 text-[11px] font-semibold text-brand">
                Java (Primary)
              </span>
              <span className="rounded-md border border-mastery/30 bg-mastery/10 px-2.5 py-1 text-[11px] text-mastery">
                Spring Boot
              </span>
              {['REST APIs & JUnit', 'MySQL / Oracle DB', 'Jenkins & Docker', 'Linux & Bash', 'Python / NLP / LLM'].map(
                (item) => (
                  <span
                    key={item}
                    className="rounded-md border border-hairline bg-obsidian px-2.5 py-1 text-[11px] text-ink"
                  >
                    {item}
                  </span>
                )
              )}
            </div>
          </div>

          <div className="rounded-xl border border-hairline bg-obsidian p-3.5 text-xs">
            <div className="text-[10px] uppercase tracking-wider text-muted">Education</div>
            <div className="mt-1 font-semibold text-ink">B.Tech Computer Science — LPU (2020–2024)</div>
            <div className="mt-0.5 text-muted">GPA: 7.89 / 10 • ML, AI, DBMS • Certifications: DSA, NLP, DBMS</div>
          </div>
        </div>

        <div className="mt-6 space-y-2 border-t border-hairline pt-4">
          <button
            type="button"
            onClick={() => {
              setBriefOpen(false);
              setResumeOpen(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white"
          >
            <Printer className="h-4 w-4" />
            View / Print Resume PDF
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                copyToClipboard('hrishikesh.bharti.dev@gmail.com', 'Email copied: hrishikesh.bharti.dev@gmail.com')
              }
              className="flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-obsidian px-3 py-2 text-[11px] text-ink transition hover:border-brand/50"
            >
              <Mail className="h-3.5 w-3.5 text-brand" />
              Copy Email
            </button>
            <button
              type="button"
              onClick={() => copyToClipboard('+91-7209739906', 'Phone copied: +91-7209739906')}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-obsidian px-3 py-2 text-[11px] text-ink transition hover:border-mastery/50"
            >
              <Phone className="h-3.5 w-3.5 text-mastery" />
              Copy Phone
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

/* =========================================================================
   2. SYSTEM ARCHITECTURE MODAL (4-TIER + ASCII)
   ========================================================================= */
function ArchModal() {
  const { archModal, setArchModal, copyToClipboard } = useHub();
  const [selectedNode, setSelectedNode] = useState<keyof typeof ARCH_NODE_SPECS>('backend');

  if (!archModal) return null;
  const spec = ARCH_NODE_SPECS[selectedNode];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) setArchModal(null);
      }}
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-hairline bg-surface p-6 shadow-modal animate-view">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-brand">System Architecture Blueprint</span>
            <h3 className="mt-0.5 font-display text-lg font-bold text-ink">
              Hrishikesh Bharti — Modular Java Monolith + Python ML Inference
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-hairline bg-obsidian p-1">
              <button
                type="button"
                onClick={() => setArchModal('topology')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  archModal === 'topology' ? 'bg-brand text-brandInk' : 'text-muted hover:text-ink'
                }`}
              >
                Interactive 4-Tier Topology
              </button>
              <button
                type="button"
                onClick={() => setArchModal('ascii')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  archModal === 'ascii' ? 'bg-brand text-brandInk' : 'text-muted hover:text-ink'
                }`}
              >
                ASCII System Blueprint
              </button>
            </div>
            <button
              type="button"
              onClick={() => setArchModal(null)}
              className="rounded-lg border border-hairline bg-obsidian p-1.5 text-muted hover:text-ink"
              aria-label="Close architecture modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {archModal === 'topology' ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-hairline bg-obsidian p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between text-[10.5px] text-muted">
                <span>CLICK ANY ARCHITECTURAL LAYER TO INSPECT PROTOCOLS &amp; LATENCY BUDGETS</span>
                <span className="text-mastery font-semibold">4 ACTIVE TIERS</span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {(
                  [
                    {
                      key: 'client',
                      tier: '01 // Client Layer',
                      badge: 'LIVE',
                      color: 'text-brand',
                      badgeBg: 'bg-mastery/15 text-mastery',
                      title: 'Next.js 16 (App Router)',
                      desc: 'TypeScript, Tailwind CSS, Role-Aware Views, Cmd+K Search Palette.',
                    },
                    {
                      key: 'backend',
                      tier: '02 // API Gateway & Core Backend',
                      badge: 'LIVE • Java 21',
                      color: 'text-mastery',
                      badgeBg: 'bg-mastery/15 text-mastery',
                      title: 'Spring Boot 4',
                      desc: 'Spring Security OIDC/JWT RBAC, Projects & Vault APIs, GitHub Snapshot Cache.',
                    },
                    {
                      key: 'ml',
                      tier: '03 // ML Inference Service',
                      badge: 'PLANNED',
                      color: 'text-progress',
                      badgeBg: 'bg-progress/15 text-progress',
                      title: 'Python FastAPI + all-MiniLM-L6-v2',
                      desc: 'Planned ONNX Runtime semantic embeddings with keyword fallback.',
                    },
                    {
                      key: 'data',
                      tier: '04 // Data & Vector Layer',
                      badge: 'PG LIVE • Vector PLANNED',
                      color: 'text-brand',
                      badgeBg: 'bg-brand/15 text-brand',
                      title: 'PostgreSQL 16 + Flyway (pgvector/Redis Planned)',
                      desc: 'Transactional SQL live today; pgvector HNSW & Redis caching planned.',
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSelectedNode(item.key)}
                    className={`rounded-xl border bg-surface p-4 text-left transition hover:border-brand ${
                      selectedNode === item.key ? 'border-brand' : 'border-hairline'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-semibold uppercase ${item.color}`}>{item.tier}</span>
                      <span className={`rounded px-2 py-0.5 text-[10px] ${item.badgeBg}`}>{item.badge}</span>
                    </div>
                    <div className="mt-1.5 font-display text-sm font-bold text-ink">{item.title}</div>
                    <p className="mt-1 text-xs text-muted">{item.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-hairline bg-obsidian p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-sm font-bold text-ink">{spec.title}</h4>
                <span className="rounded-md border border-brand/30 bg-brand/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-brand">
                  {spec.badge}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-mastery tabular-nums">
                <span>Interface: {spec.endpoint}</span>
                <span>•</span>
                <span>SLA / Budget: {spec.latency}</span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-muted">{spec.summary}</p>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted">End-to-End Request &amp; RBAC Vector Indexing Topology</span>
              <button
                type="button"
                onClick={() => copyToClipboard(ASCII_BLUEPRINT_FULL, 'ASCII System Architecture diagram copied')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink transition hover:border-brand/50 hover:text-brand"
              >
                <Copy className="h-3.5 w-3.5 text-brand" />
                Copy ASCII Diagram
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl border border-hairline bg-obsidian p-4 font-mono text-xs leading-relaxed text-ink">
              {ASCII_BLUEPRINT_FULL}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   3. GLOBAL CMD+K LIVE POSTGRESQL SEARCH PALETTE
   ========================================================================= */
function CommandModal() {
  const router = useRouter();
  const {
    commandOpen,
    setCommandOpen,
    isOwner,
    dsaEntries,
    setBriefOpen,
    setArchModal,
    setResumeOpen,
    navigateToTarget,
  } = useHub();
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandOpen) {
      setQuery('');
      setHits([]);
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [commandOpen]);

  useEffect(() => {
    if (!commandOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setHits([]);
      setLoading(false);
      setActiveIndex(0);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { hits?: SearchHit[] };
          setHits(Array.isArray(data.hits) ? data.hits : []);
          setActiveIndex(0);
        }
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 140);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [commandOpen, query]);

  if (!commandOpen) return null;

  function openHit(hit: SearchHit) {
    setCommandOpen(false);
    router.push(hit.href);
  }

  function onInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!query.trim() || hits.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % hits.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + hits.length) % hits.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = hits[activeIndex] ?? hits[0];
      if (selected) openHit(selected);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 px-4 pt-16 sm:pt-24 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) setCommandOpen(false);
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal animate-view">
        <div className="flex items-center gap-3 border-b border-hairline px-4 py-3.5">
          <Sparkles className="h-4 w-4 shrink-0 text-brand" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Search PostgreSQL projects, vault notes, books, or habits..."
            className="w-full bg-transparent text-sm text-ink placeholder-muted focus:outline-none"
          />
          <span
            className={`hidden sm:inline-flex shrink-0 items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold ${
              isOwner
                ? 'border-mastery/35 bg-mastery/15 text-mastery'
                : 'border-brand/30 bg-brand/10 text-brand'
            }`}
          >
            {isOwner ? 'OWNER FULL INDEX' : 'PUBLIC INDEX'}
          </span>
          <button
            type="button"
            onClick={() => setCommandOpen(false)}
            className="rounded-md border border-hairline bg-obsidian px-1.5 py-0.5 font-mono text-[10px] text-muted hover:text-ink"
          >
            ESC
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-hairline bg-obsidian/60 px-4 py-2 text-[11px]">
          <span className="shrink-0 text-muted">Try:</span>
          {['java', 'spring boot', 'ddia', 'cpu'].map(
            (chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setQuery(chip)}
                className="shrink-0 rounded-md border border-hairline bg-surface px-2 py-0.5 text-muted hover:border-brand/50 hover:text-ink"
              >
                {chip}
              </button>
            )
          )}
        </div>

        <div className="max-h-[60vh] space-y-1 overflow-y-auto p-2">
          {!query.trim() ? (
            <>
              <div className="px-2 py-1 text-[10px] uppercase tracking-wider text-muted">
                Quick Navigation &amp; Actions
              </div>
              <button
                type="button"
                onClick={() => {
                  setCommandOpen(false);
                  setBriefOpen(true);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-obsidian"
              >
                <div className="flex items-center gap-3">
                  <Zap className="h-4 w-4 text-brand" />
                  <div>
                    <div className="text-xs font-semibold text-ink">30-Second Recruiter Brief</div>
                    <div className="text-[11px] text-muted">Executive snapshot • TCS Impact &amp; Awards</div>
                  </div>
                </div>
                <span className="text-[10px] text-brand">Drawer</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCommandOpen(false);
                  setArchModal('topology');
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-obsidian"
              >
                <div className="flex items-center gap-3">
                  <Cpu className="h-4 w-4 text-brand" />
                  <div>
                    <div className="text-xs font-semibold text-ink">View System Architecture (4-Tier + ASCII)</div>
                    <div className="text-[11px] text-muted">Spring Boot 4 • PostgreSQL Live • pgvector Planned</div>
                  </div>
                </div>
                <span className="text-[10px] text-brand">Modal</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCommandOpen(false);
                  setResumeOpen(true);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-obsidian"
              >
                <div className="flex items-center gap-3">
                  <FileText className="h-4 w-4 text-mastery" />
                  <div>
                    <div className="text-xs font-semibold text-ink">Resume / CV — Hrishikesh Bharti</div>
                    <div className="text-[11px] text-muted">TCS (2+ Yrs) • Team of the Year Awards • LPU</div>
                  </div>
                </div>
                <span className="text-[10px] text-mastery">Print PDF</span>
              </button>
              {dsaEntries.slice(0, 3).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setCommandOpen(false);
                    navigateToTarget('dsa', d.id);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-obsidian"
                >
                  <div>
                    <div className="text-xs font-medium text-ink">{d.title}</div>
                    <div className="text-[10px] text-muted">
                      {d.topic} • {d.timeComplexity}
                    </div>
                  </div>
                  <span className="rounded bg-brand/15 px-2 py-0.5 text-[10px] text-brand">
                    {isOwner ? 'DSA Code' : 'DSA Overview'}
                  </span>
                </button>
              ))}
            </>
          ) : loading ? (
            <div className="p-8 text-center text-xs text-muted">
              Searching PostgreSQL for &ldquo;<span className="text-ink">{query.trim()}</span>&rdquo;...
            </div>
          ) : hits.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted">
              No PostgreSQL matches found for &ldquo;<span className="text-ink">{query.trim()}</span>&rdquo;.
            </div>
          ) : (
            hits.map((hit, idx) => (
              <button
                key={`${hit.type}-${hit.id}`}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => openHit(hit)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  idx === activeIndex ? 'bg-obsidian ring-1 ring-brand/40' : 'hover:bg-obsidian'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase ${
                        hit.type === 'book' || hit.type === 'journal'
                          ? 'bg-progress/15 text-progress'
                          : hit.type === 'note' || hit.type === 'habit'
                          ? 'bg-mastery/15 text-mastery'
                          : 'bg-brand/15 text-brand'
                      }`}
                    >
                      {hit.type}
                    </span>
                    <span className="truncate text-xs font-semibold text-ink">{hit.title}</span>
                    {!hit.published && (
                      <span className="rounded border border-progress/35 bg-progress/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-progress">
                        DRAFT
                      </span>
                    )}
                  </div>
                  <div className="mt-1 truncate text-[11px] text-muted">
                    {hit.subtitle}
                    {hit.snippet ? ` — ${hit.snippet}` : ''}
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted" />
              </button>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-obsidian px-4 py-2 text-[11px] text-muted">
          <div className="flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-mastery" />
            <span>
              PostgreSQL Live • <kbd className="font-mono text-ink">↑↓</kbd> navigate ·{' '}
              <kbd className="font-mono text-ink">↵</kbd> open
            </span>
          </div>
          <Link
            href={query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : '/search'}
            onClick={() => setCommandOpen(false)}
            className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
          >
            Open full /search page
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   4. BOOK DETAIL MODAL (ROLE-AWARE)
   ========================================================================= */
function BookDetailModal() {
  const {
    activeBookId,
    setActiveBookId,
    books,
    habits,
    dsaEntries,
    isOwner,
    navigateToTarget,
    addBookTakeaway,
    updateBookTakeaway,
    deleteBookTakeaway,
    logBookSession,
    deleteBookSession,
    logHabitSession,
  } = useHub();
  const [editingChapterId, setEditingChapterId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editNoteSlug, setEditNoteSlug] = useState('');
  const [editProjectSlug, setEditProjectSlug] = useState('');
  const [savingChapter, setSavingChapter] = useState(false);
  const [confirmDeleteChapterId, setConfirmDeleteChapterId] = useState<number | null>(null);

  const [showAddChapter, setShowAddChapter] = useState(false);
  const [newChapTitle, setNewChapTitle] = useState('');
  const [newChapSummary, setNewChapSummary] = useState('');
  const [addingChapter, setAddingChapter] = useState(false);

  const isoOffset = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };

  const [sessionDate, setSessionDate] = useState(() => isoOffset(0));
  const [sessionPagesStr, setSessionPagesStr] = useState('20');
  const [sessionMinsStr, setSessionMinsStr] = useState('30');
  const [sessionNote, setSessionNote] = useState('');
  const [syncToReadingHabit, setSyncToReadingHabit] = useState(true);
  const [savingSession, setSavingSession] = useState(false);

  const readingHabit = habits.find(
    (h) => h.category.trim().toLowerCase() === 'reading' || h.icon === 'book-open'
  );

  useEffect(() => {
    setEditingChapterId(null);
    setConfirmDeleteChapterId(null);
    setShowAddChapter(false);
    setNewChapTitle('');
    setNewChapSummary('');
  }, [activeBookId]);

  if (!activeBookId) return null;

  const book = books.find((b) => b.id === activeBookId);
  if (!book) return null;

  const pct = Math.round((book.currentPage / book.totalPages) * 100);
  const linkedDsa = book.linkedDsaIds
    .map((id) => dsaEntries.find((d) => d.id === id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) setActiveBookId(null);
      }}
    >
      <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-hairline bg-surface p-6 shadow-modal animate-view">
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 text-[11px] text-brand">
                  {book.category}
                </span>
                <span className="text-xs text-muted tabular-nums">
                  {book.currentPage}/{book.totalPages} pages ({pct}%)
                </span>
              </div>
              <h2 className="mt-2 font-display text-xl font-bold text-ink">{book.title}</h2>
              <p className="text-xs text-muted">by {book.author}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveBookId(null)}
              className="rounded-lg border border-hairline bg-obsidian p-1.5 text-muted hover:text-ink"
              aria-label="Close book modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="rounded-xl border border-hairline bg-obsidian p-4">
            <div className="text-[10.5px] uppercase tracking-wider text-brand">Core Public Takeaway</div>
            <p className="mt-1 text-sm text-ink">{book.publicTakeaway}</p>
          </div>

          {book.quote && (
            <blockquote className="rounded-xl border-l-2 border-brand bg-obsidian p-4 text-xs italic leading-relaxed text-ink">
              {book.quote}
            </blockquote>
          )}

          {isOwner ? (
            <>
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-muted">
                    Chapter Takeaways ({book.chapters.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddChapter((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg bg-progress px-2.5 py-1 text-[11px] font-semibold text-obsidian transition hover:opacity-90"
                  >
                    {showAddChapter ? 'Close Form' : '+ Add Chapter Takeaway'}
                  </button>
                </div>

                {(showAddChapter || book.chapters.length === 0) && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!newChapTitle.trim() || !newChapSummary.trim()) return;
                      setAddingChapter(true);
                      const ok = await addBookTakeaway(book.id, newChapTitle.trim(), newChapSummary.trim());
                      setAddingChapter(false);
                      if (ok) {
                        setNewChapTitle('');
                        setNewChapSummary('');
                        setShowAddChapter(false);
                      }
                    }}
                    className="space-y-2.5 rounded-xl border border-progress/35 bg-obsidian p-3.5"
                  >
                    <div className="text-[11px] font-semibold text-progress">
                      New Chapter Takeaway for &ldquo;{book.title}&rdquo;
                    </div>
                    <div>
                      <label className="mb-1 block text-[10.5px] font-medium text-muted">
                        Chapter / Section Heading *
                      </label>
                      <input
                        required
                        type="text"
                        value={newChapTitle}
                        onChange={(e) => setNewChapTitle(e.target.value)}
                        placeholder="e.g., Ch. 1 — The Lovers / Key Lesson"
                        className="w-full rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10.5px] font-medium text-muted">
                        Takeaway Summary *
                      </label>
                      <textarea
                        required
                        rows={2}
                        value={newChapSummary}
                        onChange={(e) => setNewChapSummary(e.target.value)}
                        placeholder="Write the core insight, quote, or lesson from this chapter..."
                        className="w-full rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      {book.chapters.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowAddChapter(false)}
                          className="rounded-lg border border-hairline bg-surface px-3 py-1 text-[11px] text-muted hover:text-ink"
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={addingChapter}
                        className="rounded-lg bg-progress px-3.5 py-1.5 text-[11px] font-semibold text-obsidian hover:opacity-90 disabled:opacity-60"
                      >
                        {addingChapter ? 'Saving...' : 'Save Chapter Takeaway'}
                      </button>
                    </div>
                  </form>
                )}
                {book.chapters.map((ch, idx) => {
                  const isEditing = ch.id !== undefined && editingChapterId === ch.id;
                  return (
                    <div key={ch.id ?? `${ch.title}-${idx}`} className="rounded-xl border border-hairline bg-obsidian p-4">
                      {isEditing && ch.id !== undefined ? (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!editTitle.trim() || !editSummary.trim()) return;
                            setSavingChapter(true);
                            const ok = await updateBookTakeaway(book, ch.id!, editTitle.trim(), editSummary.trim(), {
                              linkedNoteSlug: editNoteSlug,
                              linkedProjectSlug: editProjectSlug,
                            });
                            setSavingChapter(false);
                            if (ok) setEditingChapterId(null);
                          }}
                          className="space-y-2.5"
                        >
                          <input
                            required
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                          />
                          <textarea
                            required
                            rows={3}
                            value={editSummary}
                            onChange={(e) => setEditSummary(e.target.value)}
                            className="w-full rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                          />
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <input
                              type="text"
                              value={editNoteSlug}
                              onChange={(e) => setEditNoteSlug(e.target.value)}
                              placeholder="Link Vault note slug (optional)"
                              className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 font-mono text-[11px] text-ink focus:border-brand focus:outline-none"
                            />
                            <input
                              type="text"
                              value={editProjectSlug}
                              onChange={(e) => setEditProjectSlug(e.target.value)}
                              placeholder="Link Project slug (optional)"
                              className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 font-mono text-[11px] text-ink focus:border-brand focus:outline-none"
                            />
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              disabled={savingChapter}
                              onClick={() => setEditingChapterId(null)}
                              className="rounded-lg border border-hairline bg-surface px-3 py-1 text-[11px] font-medium text-muted hover:text-ink"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={savingChapter}
                              className="rounded-lg bg-brand px-3 py-1 text-[11px] font-semibold text-brandInk hover:bg-brandHover hover:text-white disabled:opacity-60"
                            >
                              {savingChapter ? 'Saving...' : 'Save'}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-display text-sm font-bold text-ink">{ch.title}</div>
                            {book.dbId && ch.id !== undefined && (
                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmDeleteChapterId(null);
                                    setEditingChapterId(ch.id!);
                                    setEditTitle(ch.title);
                                    setEditSummary(ch.summary);
                                    setEditNoteSlug(ch.linkedNoteSlug ?? '');
                                    setEditProjectSlug(ch.linkedProjectSlug ?? '');
                                  }}
                                  className="rounded-md border border-hairline bg-surface p-1 text-muted transition hover:border-brand/60 hover:text-brand"
                                  title="Edit chapter takeaway"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                {confirmDeleteChapterId === ch.id ? (
                                  <div className="flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/10 px-1.5 py-0.5">
                                    <span className="text-[10px] font-medium text-rose-400">Delete?</span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConfirmDeleteChapterId(null);
                                        deleteBookTakeaway(book, ch.id!);
                                      }}
                                      className="rounded bg-rose-500 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-rose-600"
                                    >
                                      Yes
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteChapterId(null)}
                                      className="rounded px-1 py-0.5 text-[10px] text-muted hover:text-ink"
                                    >
                                      No
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteChapterId(ch.id!)}
                                    className="rounded-md border border-hairline bg-surface p-1 text-muted transition hover:border-rose-500/50 hover:text-rose-400"
                                    title="Delete chapter takeaway"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-muted">{ch.summary}</p>
                          {(ch.linkedNoteSlug || ch.linkedProjectSlug) && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                              {ch.linkedNoteSlug && (
                                <Link
                                  href={`/vault/${ch.linkedNoteSlug}`}
                                  onClick={() => setActiveBookId(null)}
                                  className="inline-flex items-center gap-1 rounded-md border border-brand/35 bg-brand/10 px-2 py-0.5 font-mono text-[10px] font-medium text-brand hover:bg-brand hover:text-brandInk"
                                >
                                  Vault: /{ch.linkedNoteSlug}
                                </Link>
                              )}
                              {ch.linkedProjectSlug && (
                                <Link
                                  href={`/projects/${ch.linkedProjectSlug}`}
                                  onClick={() => setActiveBookId(null)}
                                  className="inline-flex items-center gap-1 rounded-md border border-mastery/35 bg-mastery/10 px-2 py-0.5 font-mono text-[10px] font-medium text-mastery hover:bg-mastery hover:text-obsidian"
                                >
                                  Project: /{ch.linkedProjectSlug}
                                </Link>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Reading Journal: Dated Sessions (Owner Only) */}
              {book.dbId && (
                <div className="space-y-3 border-t border-hairline pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-xs font-bold uppercase tracking-wider text-muted">
                      Reading Journal — Dated Sessions ({book.sessions?.length ?? 0})
                    </h3>
                    {book.completedAt && (
                      <span className="rounded-md border border-mastery/35 bg-mastery/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-mastery">
                        Completed on {book.completedAt}
                      </span>
                    )}
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const pages = Math.max(1, parseInt(sessionPagesStr, 10) || 1);
                      const mins = Math.max(1, parseInt(sessionMinsStr, 10) || 15);
                      setSavingSession(true);
                      const ok = await logBookSession(book, {
                        sessionDate,
                        pagesRead: pages,
                        minutes: mins,
                        note: sessionNote.trim(),
                      });
                      if (ok && syncToReadingHabit && readingHabit) {
                        const habitSummary = `Read +${pages}p of "${book.title}"${
                          sessionNote.trim() ? ` — ${sessionNote.trim()}` : ''
                        }`;
                        await logHabitSession(readingHabit.id, mins, habitSummary, {
                          sessionDate,
                        });
                      }
                      setSavingSession(false);
                      if (ok) setSessionNote('');
                    }}
                    className="space-y-3 rounded-xl border border-hairline bg-obsidian p-3.5"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-4">
                        <div className="mb-1 flex items-center justify-between">
                          <label className="text-[10.5px] font-medium text-muted">Session Date</label>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => setSessionDate(isoOffset(0))}
                              className={`rounded px-1.5 py-0.5 text-[9.5px] font-medium ${
                                sessionDate === isoOffset(0)
                                  ? 'bg-brand/20 text-brand'
                                  : 'bg-surface text-muted hover:text-ink'
                              }`}
                            >
                              Today
                            </button>
                            <button
                              type="button"
                              onClick={() => setSessionDate(isoOffset(-1))}
                              className={`rounded px-1.5 py-0.5 text-[9.5px] font-medium ${
                                sessionDate === isoOffset(-1)
                                  ? 'bg-brand/20 text-brand'
                                  : 'bg-surface text-muted hover:text-ink'
                              }`}
                            >
                              Yest.
                            </button>
                          </div>
                        </div>
                        <input
                          type="date"
                          required
                          value={sessionDate}
                          onChange={(e) => setSessionDate(e.target.value)}
                          className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <div className="mb-1 flex items-center justify-between">
                          <label className="text-[10.5px] font-medium text-muted">Pages Read</label>
                          <div className="flex gap-1">
                            {['10', '20', '30'].map((p) => (
                              <button
                                key={p}
                                type="button"
                                onClick={() => setSessionPagesStr(p)}
                                className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] ${
                                  sessionPagesStr === p
                                    ? 'bg-mastery text-obsidian font-semibold'
                                    : 'bg-surface text-muted hover:text-ink'
                                }`}
                              >
                                +{p}p
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={2000}
                          required
                          value={sessionPagesStr}
                          onChange={(e) => setSessionPagesStr(e.target.value)}
                          placeholder="e.g. 20"
                          className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 font-mono text-xs text-ink tabular-nums focus:border-brand focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <div className="mb-1 flex items-center justify-between">
                          <label className="text-[10.5px] font-medium text-muted">Minutes Spent</label>
                          <div className="flex gap-1">
                            {['15', '30', '45'].map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => setSessionMinsStr(m)}
                                className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] ${
                                  sessionMinsStr === m
                                    ? 'bg-brand text-brandInk font-semibold'
                                    : 'bg-surface text-muted hover:text-ink'
                                }`}
                              >
                                {m}m
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={600}
                          required
                          value={sessionMinsStr}
                          onChange={(e) => setSessionMinsStr(e.target.value)}
                          placeholder="e.g. 30"
                          className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 font-mono text-xs text-ink tabular-nums focus:border-brand focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                      <div className="flex-1">
                        <label className="mb-1 block text-[10.5px] font-medium text-muted">
                          Reading Note (optional)
                        </label>
                        <input
                          type="text"
                          value={sessionNote}
                          onChange={(e) => setSessionNote(e.target.value)}
                          placeholder="e.g., Finished Ch. 2 — loved the café rule twist"
                          className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={savingSession}
                        className="shrink-0 rounded-lg bg-brand px-4 py-1.5 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white disabled:opacity-60"
                      >
                        {savingSession
                          ? 'Saving...'
                          : `+ Log (${book.currentPage} → ${Math.min(
                              book.totalPages,
                              book.currentPage + (parseInt(sessionPagesStr, 10) || 0)
                            )}/${book.totalPages}p)`}
                      </button>
                    </div>

                    {readingHabit && (
                      <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-hairline bg-surface/70 px-3 py-2 text-[11px]">
                        <span className="text-muted">
                          ⚡ Also log <strong className="text-ink">{parseInt(sessionMinsStr, 10) || 30}m</strong> to{' '}
                          <strong className="text-mastery">{readingHabit.name}</strong> habit &amp; heatmap
                        </span>
                        <input
                          type="checkbox"
                          checked={syncToReadingHabit}
                          onChange={(e) => setSyncToReadingHabit(e.target.checked)}
                          className="h-3.5 w-3.5 shrink-0 accent-brand"
                        />
                      </label>
                    )}
                  </form>

                  {book.sessions && book.sessions.length > 0 && (
                    <div className="space-y-1.5">
                      {book.sessions.slice(0, 8).map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-hairline bg-obsidian px-3 py-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <span className="font-mono font-semibold text-brand">{s.sessionDate}</span>
                            <span className="mx-1.5 text-muted">•</span>
                            <span className="font-semibold text-mastery tabular-nums">+{s.pagesRead}p</span>
                            <span className="mx-1 text-muted">({s.minutes}m)</span>
                            {s.note && <span className="ml-1.5 text-muted">— {s.note}</span>}
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteBookSession(book, s.id)}
                            className="shrink-0 rounded p-1 text-muted hover:text-rose-400"
                            title="Delete reading session"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {linkedDsa.length > 0 && (
                <div className="border-t border-hairline pt-4">
                  <div className="flex items-center gap-1.5 text-[11px] text-mastery">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Linked DSA &amp; Tech Vault Entries (pgvector Cosine Match)</span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {linkedDsa.map((dsa) => (
                      <button
                        key={dsa.id}
                        type="button"
                        onClick={() => {
                          setActiveBookId(null);
                          navigateToTarget('dsa', dsa.id);
                        }}
                        className="flex items-center justify-between rounded-xl border border-hairline bg-obsidian p-3 text-left transition hover:border-brand"
                      >
                        <div>
                          <div className="text-xs font-semibold text-ink">{dsa.title}</div>
                          <div className="text-[10px] text-muted">
                            {dsa.topic} • {dsa.timeComplexity}
                          </div>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-brand" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-progress/35 bg-obsidian p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-progress" />
                <div>
                  <div className="text-xs font-bold text-ink">Chapter-by-Chapter Personal Notes Locked</div>
                  <p className="mt-0.5 text-[11px] text-muted">
                    Full personal reflections, chapter highlights ({book.chapters.length} entries), and linked DSA code
                    vaults are private to Owner Mode.
                  </p>
                </div>
              </div>
              <Link
                href="/login"
                onClick={() => setActiveBookId(null)}
                className="shrink-0 rounded-lg bg-brand px-3.5 py-2 text-center text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white"
              >
                Owner Login
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   5. + LOG ENTRY OWNER MODAL
   ========================================================================= */
function AdminLogModal() {
  const router = useRouter();
  const {
    adminModal,
    setAdminModal,
    isOwner,
    books,
    habits,
    addDsaEntry,
    createBook,
    addBookTakeaway,
    createHabit,
    logHabitSession,
    setActiveBookId,
    showToast,
  } = useHub();

  const [projTitle, setProjTitle] = useState('');
  const [projCategory, setProjCategory] = useState('BACKEND SYSTEM');
  const [projStatus, setProjStatus] = useState('ACTIVE');
  const [projTimeframe, setProjTimeframe] = useState('2026');
  const [projSummary, setProjSummary] = useState('');
  const [projStack, setProjStack] = useState('Java 21, Spring Boot 4, PostgreSQL');
  const [projRepo, setProjRepo] = useState('');
  const [projDemo, setProjDemo] = useState('');
  const [projPublished, setProjPublished] = useState(true);
  const [projSaving, setProjSaving] = useState(false);
  const [projError, setProjError] = useState<string | null>(null);

  const [dsaTitle, setDsaTitle] = useState('');
  const [dsaTopic, setDsaTopic] = useState('Dynamic Programming');
  const [dsaTags, setDsaTags] = useState('');
  const [dsaPublished, setDsaPublished] = useState(true);
  const [dsaDiff, setDsaDiff] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [dsaTime, setDsaTime] = useState('O(N)');
  const [dsaSpace, setDsaSpace] = useState('O(1)');
  const [dsaApproach, setDsaApproach] = useState('');
  const [dsaJava, setDsaJava] = useState('');

  const [bookMode, setBookMode] = useState<'takeaway' | 'new'>('takeaway');
  const [bookId, setBookId] = useState(books[0]?.id ?? 'ddia');
  const [bookChapter, setBookChapter] = useState('');
  const [bookSummary, setBookSummary] = useState('');
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookAuthor, setNewBookAuthor] = useState('');
  const [newBookCategory, setNewBookCategory] = useState('Distributed Systems');
  const [newBookTotalPages, setNewBookTotalPages] = useState('350');
  const [newBookTakeaway, setNewBookTakeaway] = useState('');
  const [bookSaving, setBookSaving] = useState(false);

  const isoOffset = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };

  const [habitMode, setHabitMode] = useState<'session' | 'new'>('session');
  const [habitId, setHabitId] = useState(habits[0]?.id ?? 'habit-dsa');
  const [habitDate, setHabitDate] = useState(() => isoOffset(0));
  const [habitAmount, setHabitAmount] = useState('30');
  const [habitMood, setHabitMood] = useState<string>('');
  const [habitStatus, setHabitStatus] = useState<'done' | 'slip'>('done');
  const [habitNote, setHabitNote] = useState('');

  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState('Fitness');
  const [newHabitType, setNewHabitType] = useState<HabitTrackingType>('duration');
  const [newHabitUnit, setNewHabitUnit] = useState('mins');
  const [newHabitTarget, setNewHabitTarget] = useState('180');
  const [newHabitIcon, setNewHabitIcon] = useState<HabitIconName>('code-2');
  const [newHabitColor, setNewHabitColor] = useState('#10B981');
  const [newHabitPrivate, setNewHabitPrivate] = useState(false);
  const [habitSaving, setHabitSaving] = useState(false);

  const [studyTopic, setStudyTopic] = useState('System Design');
  const [studyKind, setStudyKind] = useState<'concept' | 'interview' | 'cheatsheet'>('interview');
  const [studyTitle, setStudyTitle] = useState('');
  const [studySummary, setStudySummary] = useState('');
  const [studyContent, setStudyContent] = useState('');
  const [studySaving, setStudySaving] = useState(false);

  const [journalDate, setJournalDate] = useState(() => isoOffset(0));
  const [journalTitle, setJournalTitle] = useState('');
  const [journalMood, setJournalMood] = useState('Deep Focus');
  const [journalCategory, setJournalCategory] = useState('Daily Log');
  const [journalHighlights, setJournalHighlights] = useState('');
  const [journalBody, setJournalBody] = useState('');
  const [journalSaving, setJournalSaving] = useState(false);

  const selectedHabit = habits.find((h) => h.id === habitId) ?? habits[0];
  const selectedHabitType: HabitTrackingType = selectedHabit?.trackingType ?? 'duration';
  const selectedHabitUnit = selectedHabit?.unitLabel ?? (selectedHabitType === 'count' ? 'reps' : 'mins');

  useEffect(() => {
    if (habits.length > 0 && !habits.some((h) => h.id === habitId)) {
      setHabitId(habits[0].id);
    }
  }, [habits, habitId]);

  if (!adminModal || !isOwner) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) setAdminModal(null);
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal animate-view">
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-mastery/20 text-mastery">
              <ShieldCheck className="h-3.5 w-3.5" />
            </span>
            <h3 className="font-display text-sm font-bold text-ink">Owner Workspace • Log New Entry</h3>
          </div>
          <button
            type="button"
            onClick={() => setAdminModal(null)}
            className="rounded-lg p-1 text-muted hover:bg-obsidian hover:text-ink"
            aria-label="Close log entry modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 border-b border-hairline bg-obsidian p-1.5 sm:grid-cols-6">
          {(
            [
              ['habit', '+ Habit'],
              ['journal', '+ Journal'],
              ['study', '+ Study'],
              ['book', '+ Book'],
              ['dsa', '+ Vault'],
              ['project', '+ Project'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setAdminModal(key)}
              className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                adminModal === key ? 'bg-brand text-brandInk' : 'text-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {adminModal === 'project' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!projTitle.trim() || !projSummary.trim()) return;
              setProjError(null);
              setProjSaving(true);
              try {
                const res = await fetch('/api/owner/projects', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    slug: '',
                    title: projTitle.trim(),
                    tagline: '',
                    category: projCategory.trim() || 'ENGINEERING PROJECT',
                    statusLabel: projStatus,
                    timeframe: projTimeframe.trim(),
                    metricBadge: '',
                    summary: projSummary.trim(),
                    problem: '',
                    architecture: '',
                    outcomes: [],
                    techStack: projStack
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                    previewType: 'showcase',
                    previewSnippet: null,
                    repoUrl: projRepo.trim() || null,
                    demoUrl: projDemo.trim() || null,
                    featured: false,
                    sortOrder: 50,
                    published: projPublished,
                  }),
                });
                if (!res.ok) {
                  setProjError(`Failed to save project (${res.status})`);
                  return;
                }
                const saved = await res.json();
                setProjTitle('');
                setProjSummary('');
                setProjRepo('');
                setProjDemo('');
                setAdminModal(null);
                showToast(`Created "${saved.title}" in PostgreSQL`);
                router.push('/projects');
                router.refresh();
              } catch {
                setProjError('Network error while saving project.');
              } finally {
                setProjSaving(false);
              }
            }}
            className="space-y-3.5 overflow-y-auto p-5"
          >
            {projError && (
              <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
                {projError}
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Project Title *</label>
                <input
                  required
                  type="text"
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  placeholder="e.g., Distributed Rate Limiter"
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Timeframe</label>
                <input
                  type="text"
                  value={projTimeframe}
                  onChange={(e) => setProjTimeframe(e.target.value)}
                  placeholder="e.g., 2026 – Present"
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Status</label>
              <div className="flex flex-wrap gap-1.5">
                {['ACTIVE', 'IN PROGRESS', 'LIVE ON RENDER', 'COMPLETED', 'IDEA'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setProjStatus(st)}
                    className={`rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
                      projStatus === st
                        ? 'bg-mastery text-obsidian'
                        : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Category (pick or type custom)</label>
              <div className="mb-1.5 flex flex-wrap gap-1">
                {['BACKEND SYSTEM', 'FULL-STACK APP', 'OS SIMULATOR', 'AI / ML', 'DEVOPS / CI-CD'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setProjCategory(cat)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                      projCategory === cat
                        ? 'bg-brand text-brandInk font-semibold'
                        : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={projCategory}
                onChange={(e) => setProjCategory(e.target.value)}
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Tech Stack (comma-separated)</label>
              <input
                type="text"
                value={projStack}
                onChange={(e) => setProjStack(e.target.value)}
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Summary *</label>
              <textarea
                required
                rows={2}
                value={projSummary}
                onChange={(e) => setProjSummary(e.target.value)}
                placeholder="Describe what the project solves, its architecture, and impact..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">GitHub URL (optional)</label>
                <input
                  type="text"
                  value={projRepo}
                  onChange={(e) => setProjRepo(e.target.value)}
                  placeholder="https://github.com/hkbharti/..."
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Live Demo URL (optional)</label>
                <input
                  type="text"
                  value={projDemo}
                  onChange={(e) => setProjDemo(e.target.value)}
                  placeholder="https://...onrender.com"
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-hairline bg-obsidian px-3.5 py-2 text-xs">
              <span className="text-muted">
                Visibility: <strong className="text-ink">{projPublished ? 'Public on Portfolio' : 'Private Draft'}</strong>
              </span>
              <input
                type="checkbox"
                checked={projPublished}
                onChange={(e) => setProjPublished(e.target.checked)}
                className="h-4 w-4 accent-brand"
              />
            </label>
            <div className="flex items-center justify-between pt-1">
              <Link
                href="/projects"
                onClick={() => setAdminModal(null)}
                className="text-xs font-medium text-brand hover:underline"
              >
                Open full project editor →
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAdminModal(null)}
                  className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={projSaving}
                  className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white disabled:opacity-60"
                >
                  {projSaving ? 'Saving...' : 'Save to PostgreSQL'}
                </button>
              </div>
            </div>
          </form>
        )}

        {adminModal === 'dsa' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!dsaTitle.trim() || !dsaApproach.trim()) return;
              try {
                const res = await fetch('/api/owner/notes', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    slug: '',
                    title: dsaTitle.trim(),
                    topic: dsaTopic.trim() || 'Engineering',
                    body: dsaApproach.trim(),
                    code: dsaJava.trim() || null,
                    pythonCode: null,
                    difficulty: dsaDiff,
                    timeComplexity: dsaTime.trim() || 'O(N)',
                    spaceComplexity: dsaSpace.trim() || 'O(1)',
                    edgeCases: '',
                    tags: dsaTags
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean),
                    published: dsaPublished,
                  }),
                });
                if (!res.ok) {
                  showToast(`Could not save note to PostgreSQL (${res.status})`);
                  return;
                }
              } catch {
                showToast('Network error while saving note to PostgreSQL');
                return;
              }
              addDsaEntry({
                id: 'dsa-' + Date.now(),
                title: dsaTitle.trim(),
                platform: 'PostgreSQL Vault',
                difficulty: dsaDiff,
                topic: dsaTopic.trim() || 'Engineering',
                timeComplexity: dsaTime.trim() || 'O(N)',
                spaceComplexity: dsaSpace.trim() || 'O(1)',
                publicSummary: dsaApproach.length > 110 ? dsaApproach.slice(0, 107) + '...' : dsaApproach,
                keywords: dsaTitle.toLowerCase().split(/\W+/).concat(dsaTopic.toLowerCase()),
                approach: dsaApproach.trim(),
                edgeCases: 'Validate boundary inputs and integer overflow constraints.',
                javaCode: dsaJava,
                pythonCode: `# Python 3 implementation for ${dsaTitle.trim()}\ndef solve(data):\n    pass`,
                semanticLinks: [
                  { targetType: 'dsa', targetId: 'merge-intervals', title: 'Merge Overlapping Intervals', score: '0.85' },
                  { targetType: 'book', targetId: 'ddia', title: 'DDIA Ch. 3: Storage & Retrieval', score: '0.82' },
                ],
              });
              setDsaTitle('');
              setDsaApproach('');
              setDsaJava('');
              setDsaTags('');
              setAdminModal(null);
              router.push('/vault');
              router.refresh();
            }}
            className="space-y-3.5 overflow-y-auto p-5"
          >
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Problem / Note Title *</label>
              <input
                required
                type="text"
                value={dsaTitle}
                onChange={(e) => setDsaTitle(e.target.value)}
                placeholder="e.g., Dijkstra Shortest Path or Spring Security Filter Chain"
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Topic / Domain (pick or type custom)</label>
              <div className="mb-1.5 flex flex-wrap gap-1">
                {[
                  'Dynamic Programming',
                  'Graphs',
                  'Trees',
                  'Sliding Window',
                  'Binary Search',
                  'DBMS & SQL',
                  'System Design',
                  'Java & Spring',
                ].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setDsaTopic(t)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                      dsaTopic === t
                        ? 'bg-brand text-brandInk font-semibold'
                        : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={dsaTopic}
                onChange={(e) => setDsaTopic(e.target.value)}
                placeholder="Or type any custom topic..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Difficulty</label>
                <select
                  value={dsaDiff}
                  onChange={(e) => setDsaDiff(e.target.value as 'Easy' | 'Medium' | 'Hard')}
                  className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Time Big-O</label>
                <input
                  type="text"
                  value={dsaTime}
                  onChange={(e) => setDsaTime(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Space Big-O</label>
                <input
                  type="text"
                  value={dsaSpace}
                  onChange={(e) => setDsaSpace(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Tags (comma-separated, optional)</label>
              <input
                type="text"
                value={dsaTags}
                onChange={(e) => setDsaTags(e.target.value)}
                placeholder="e.g., dp, java, interview, caching"
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Structured Intuition &amp; Notes *</label>
              <textarea
                required
                rows={2}
                value={dsaApproach}
                onChange={(e) => setDsaApproach(e.target.value)}
                placeholder="Supports Markdown & [[slug]] backlinks to other Vault notes..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Code Implementation (optional)</label>
              <textarea
                rows={3}
                value={dsaJava}
                onChange={(e) => setDsaJava(e.target.value)}
                placeholder="Paste Java, Python, or SQL snippet (leave blank for pure notes)..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-hairline bg-obsidian px-3.5 py-2 text-xs">
              <span className="text-muted">
                Visibility: <strong className="text-ink">{dsaPublished ? 'Published to Public Vault' : 'Private Draft'}</strong>
              </span>
              <input
                type="checkbox"
                checked={dsaPublished}
                onChange={(e) => setDsaPublished(e.target.checked)}
                className="h-4 w-4 accent-brand"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAdminModal(null)}
                className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white"
              >
                <Cpu className="h-3.5 w-3.5" />
                Save to PostgreSQL
              </button>
            </div>
          </form>
        )}

        {adminModal === 'book' && (
          <div className="space-y-4 p-5">
            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-hairline bg-obsidian p-1">
              <button
                type="button"
                onClick={() => setBookMode('takeaway')}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  bookMode === 'takeaway' ? 'bg-progress text-obsidian' : 'text-muted hover:text-ink'
                }`}
              >
                Add Takeaway to Book
              </button>
              <button
                type="button"
                onClick={() => setBookMode('new')}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  bookMode === 'new' ? 'bg-progress text-obsidian' : 'text-muted hover:text-ink'
                }`}
              >
                + Add New Book
              </button>
            </div>

            {bookMode === 'takeaway' ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!bookChapter.trim() || !bookSummary.trim()) return;
                  setBookSaving(true);
                  const ok = await addBookTakeaway(bookId, bookChapter.trim(), bookSummary.trim());
                  setBookSaving(false);
                  if (ok) {
                    setBookChapter('');
                    setBookSummary('');
                    setAdminModal(null);
                    setActiveBookId(bookId);
                  }
                }}
                className="space-y-3.5"
              >
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Select Book</label>
                  <select
                    value={bookId}
                    onChange={(e) => setBookId(e.target.value)}
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  >
                    {books.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Chapter / Section Heading *</label>
                  <input
                    required
                    type="text"
                    value={bookChapter}
                    onChange={(e) => setBookChapter(e.target.value)}
                    placeholder="e.g., Ch. 9 — Linearizability & Raft Consensus"
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Key Takeaway Summary *</label>
                  <textarea
                    required
                    rows={3}
                    value={bookSummary}
                    onChange={(e) => setBookSummary(e.target.value)}
                    placeholder="Summarize architectural insights to save to PostgreSQL..."
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setAdminModal(null)}
                    className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={bookSaving}
                    className="rounded-lg bg-progress px-4 py-2 text-xs font-semibold text-obsidian hover:opacity-90 disabled:opacity-60"
                  >
                    {bookSaving ? 'Saving...' : 'Save Takeaway'}
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newBookTitle.trim() || !newBookAuthor.trim()) return;
                  setBookSaving(true);
                  const ok = await createBook({
                    title: newBookTitle.trim(),
                    author: newBookAuthor.trim(),
                    category: newBookCategory.trim() || 'Engineering',
                    status: 'Reading',
                    currentPage: 0,
                    totalPages: Math.max(1, parseInt(newBookTotalPages, 10) || 300),
                    rating: 5,
                    accentColor: '#6366F1',
                    publicTakeaway: newBookTakeaway.trim(),
                    quote: '',
                  });
                  setBookSaving(false);
                  if (ok) {
                    setNewBookTitle('');
                    setNewBookAuthor('');
                    setNewBookTakeaway('');
                    setAdminModal(null);
                    router.push('/books');
                  }
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Book Title *</label>
                    <input
                      required
                      type="text"
                      value={newBookTitle}
                      onChange={(e) => setNewBookTitle(e.target.value)}
                      placeholder="e.g., System Design Interview"
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Author *</label>
                    <input
                      required
                      type="text"
                      value={newBookAuthor}
                      onChange={(e) => setNewBookAuthor(e.target.value)}
                      placeholder="e.g., Alex Xu"
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Category</label>
                    <input
                      type="text"
                      value={newBookCategory}
                      onChange={(e) => setNewBookCategory(e.target.value)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Total Pages</label>
                    <input
                      type="number"
                      min={1}
                      max={3000}
                      value={newBookTotalPages}
                      onChange={(e) => setNewBookTotalPages(e.target.value)}
                      placeholder="300"
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">1-Line Core Takeaway</label>
                  <textarea
                    rows={2}
                    value={newBookTakeaway}
                    onChange={(e) => setNewBookTakeaway(e.target.value)}
                    placeholder="High-level takeaway visible on the bookshelf..."
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setAdminModal(null)}
                    className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={bookSaving}
                    className="rounded-lg bg-progress px-4 py-2 text-xs font-semibold text-obsidian hover:opacity-90 disabled:opacity-60"
                  >
                    {bookSaving ? 'Saving...' : 'Add Book to PostgreSQL'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {adminModal === 'habit' && (
          <div className="space-y-4 overflow-y-auto p-5">
            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-hairline bg-obsidian p-1">
              <button
                type="button"
                onClick={() => setHabitMode('session')}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  habitMode === 'session' ? 'bg-mastery text-obsidian' : 'text-muted hover:text-ink'
                }`}
              >
                Log Entry
              </button>
              <button
                type="button"
                onClick={() => setHabitMode('new')}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  habitMode === 'new' ? 'bg-mastery text-obsidian' : 'text-muted hover:text-ink'
                }`}
              >
                + Create New Habit
              </button>
            </div>

            {habitMode === 'session' ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!selectedHabit) return;
                  const parsedAmount =
                    selectedHabitType === 'check' || selectedHabitType === 'quit'
                      ? habitStatus === 'slip'
                        ? 0
                        : 1
                      : Math.max(1, parseInt(habitAmount, 10) || (selectedHabitType === 'count' ? 1 : 30));
                  setHabitSaving(true);
                  const ok = await logHabitSession(selectedHabit.id, parsedAmount, habitNote.trim() || undefined, {
                    sessionDate: habitDate,
                    mood: habitMood,
                    status: selectedHabitType === 'quit' ? habitStatus : 'done',
                  });
                  setHabitSaving(false);
                  if (ok) {
                    setHabitNote('');
                    setHabitMood('');
                    setHabitStatus('done');
                    setAdminModal(null);
                  }
                }}
                className="space-y-3.5"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-7">
                    <label className="mb-1 block text-[11px] font-medium text-muted">Habit / Activity Track</label>
                    <select
                      value={selectedHabit?.id ?? ''}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setHabitId(nextId);
                        setHabitStatus('done');
                        const next = habits.find((h) => h.id === nextId);
                        if (next?.trackingType === 'count') setHabitAmount('1');
                        else if (next?.trackingType === 'duration' || !next?.trackingType) setHabitAmount('30');
                      }}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    >
                      {habits.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} {h.isPrivate ? '🔒' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-5">
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-[11px] font-medium text-muted">Date</label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setHabitDate(isoOffset(0))}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition ${
                            habitDate === isoOffset(0)
                              ? 'bg-brand/20 text-brand'
                              : 'bg-obsidian text-muted hover:text-ink'
                          }`}
                        >
                          Today
                        </button>
                        <button
                          type="button"
                          onClick={() => setHabitDate(isoOffset(-1))}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition ${
                            habitDate === isoOffset(-1)
                              ? 'bg-brand/20 text-brand'
                              : 'bg-obsidian text-muted hover:text-ink'
                          }`}
                        >
                          Yesterday
                        </button>
                      </div>
                    </div>
                    <input
                      type="date"
                      required
                      value={habitDate}
                      onChange={(e) => setHabitDate(e.target.value)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                {selectedHabitType === 'quit' ? (
                  <div className="space-y-2">
                    <label className="block text-[11px] font-medium text-muted">How did this day go?</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setHabitStatus('done')}
                        className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                          habitStatus === 'done'
                            ? 'border-mastery bg-mastery/15 text-mastery'
                            : 'border-hairline bg-obsidian text-muted hover:text-ink'
                        }`}
                      >
                        🛡️ Stayed Clean
                        <span className="mt-0.5 block text-[10px] font-normal text-muted">
                          Counts toward your clean-day streak
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setHabitStatus('slip')}
                        className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                          habitStatus === 'slip'
                            ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                            : 'border-hairline bg-obsidian text-muted hover:text-ink'
                        }`}
                      >
                        ↻ Log a Slip
                        <span className="mt-0.5 block text-[10px] font-normal text-muted">
                          Honest reset • keeps best streak
                        </span>
                      </button>
                    </div>
                  </div>
                ) : selectedHabitType === 'check' ? (
                  <div className="rounded-xl border border-mastery/30 bg-mastery/10 px-3.5 py-2.5 text-xs text-mastery">
                    ✅ <strong>1-Tap Daily Check-In</strong> — no duration required. Just add an optional note or mood and save!
                  </div>
                ) : (
                  <div>
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[11px] font-medium text-muted">
                        {selectedHabitType === 'count' ? `Amount (${selectedHabitUnit})` : 'Duration (Minutes)'}
                      </label>
                      <div className="flex flex-wrap items-center gap-1">
                        {(selectedHabitType === 'count' ? ['1', '5', '10', '20', '50'] : ['10', '15', '30', '45', '60', '90']).map(
                          (preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setHabitAmount(preset)}
                              className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
                                habitAmount === preset
                                  ? 'bg-mastery text-obsidian'
                                  : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                              }`}
                            >
                              {selectedHabitType === 'count' ? `+${preset}` : `${preset}m`}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={selectedHabitType === 'count' ? 10000 : 1440}
                      required
                      value={habitAmount}
                      onChange={(e) => setHabitAmount(e.target.value)}
                      placeholder={selectedHabitType === 'count' ? 'Enter count...' : 'Enter minutes...'}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">How did it feel? (optional)</label>
                  <div className="flex flex-wrap gap-1.5">
                    {HABIT_MOODS.map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setHabitMood((prev) => (prev === m.key ? '' : m.key))}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                          habitMood === m.key
                            ? 'border-brand bg-brand/15 text-brand'
                            : 'border-hairline bg-obsidian text-muted hover:text-ink'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Note / Reflection (optional)</label>
                  <input
                    type="text"
                    value={habitNote}
                    onChange={(e) => setHabitNote(e.target.value)}
                    placeholder={
                      selectedHabitType === 'quit'
                        ? habitStatus === 'slip'
                          ? 'What triggered the slip? (helps you spot patterns)'
                          : 'e.g., Skipped evening craving with a walk'
                        : 'e.g., Completed 2 DP problems or 45m push-pull workout'
                    }
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setAdminModal(null)}
                    className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={habitSaving}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                      selectedHabitType === 'quit' && habitStatus === 'slip'
                        ? 'bg-rose-500 text-white hover:bg-rose-600'
                        : 'bg-mastery text-obsidian hover:opacity-90'
                    }`}
                  >
                    {habitSaving
                      ? 'Saving...'
                      : selectedHabitType === 'quit'
                        ? habitStatus === 'slip'
                          ? 'Record Slip & Reset'
                          : 'Log Clean Day 🛡️'
                        : selectedHabitType === 'check'
                          ? 'Mark Done ✓'
                          : 'Log Session & Bump Streak'}
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newHabitName.trim()) return;
                  const defaultGoal =
                    newHabitType === 'check' || newHabitType === 'quit' ? 7 : newHabitType === 'count' ? 50 : 180;
                  const parsedTarget = Math.max(1, parseInt(newHabitTarget, 10) || defaultGoal);
                  setHabitSaving(true);
                  const ok = await createHabit({
                    name: newHabitName.trim(),
                    category: newHabitCategory.trim() || 'Personal',
                    trackingType: newHabitType,
                    unitLabel:
                      newHabitType === 'duration'
                        ? 'mins'
                        : newHabitType === 'count'
                          ? newHabitUnit.trim() || 'reps'
                          : 'days',
                    isPrivate: newHabitPrivate,
                    weeklyTargetMins:
                      newHabitType === 'check' || newHabitType === 'quit'
                        ? Math.min(7, parsedTarget)
                        : parsedTarget,
                    accentColor: newHabitColor,
                    icon: newHabitIcon,
                  });
                  setHabitSaving(false);
                  if (ok) {
                    setNewHabitName('');
                    setAdminModal(null);
                    router.push('/habits');
                  }
                }}
                className="space-y-3.5"
              >
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Habit Name *</label>
                  <input
                    required
                    type="text"
                    value={newHabitName}
                    onChange={(e) => setNewHabitName(e.target.value)}
                    placeholder="e.g., Stop Smoking, Morning Workout, LeetCode Daily"
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-medium text-muted">Tracking Style</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ['duration', '⏱️ Time (Minutes)', 'Coding, Reading, Running', 'mins', '180', 'code-2', false],
                        ['check', '✅ Daily Check-In', 'Workout, Vitamins, Sleep', 'days', '5', 'dumbbell', false],
                        ['quit', '🛡️ Quit / Clean Streak', 'Stop Smoking, No Sugar', 'days', '7', 'shield', true],
                        ['count', '🔢 Count / Reps', 'Pushups, Water, Problems', 'reps', '50', 'flame', false],
                      ] as const
                    ).map(([type, title, desc, defUnit, defTarget, defIcon, defPriv]) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setNewHabitType(type);
                          setNewHabitUnit(defUnit);
                          setNewHabitTarget(defTarget);
                          setNewHabitIcon(defIcon);
                          setNewHabitPrivate(defPriv);
                          if (type === 'quit') setNewHabitCategory('Health & Quit');
                          else if (type === 'check') setNewHabitCategory('Fitness');
                        }}
                        className={`rounded-xl border px-3 py-2 text-left transition ${
                          newHabitType === type
                            ? 'border-mastery bg-mastery/10 text-ink'
                            : 'border-hairline bg-obsidian text-muted hover:text-ink'
                        }`}
                      >
                        <div className="text-xs font-semibold">{title}</div>
                        <div className="text-[10px] text-muted">{desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Category (pick or type any)</label>
                  <div className="mb-1.5 flex flex-wrap gap-1">
                    {HABIT_CATEGORY_PRESETS.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setNewHabitCategory(cat)}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                          newHabitCategory === cat
                            ? 'bg-brand text-brandInk font-semibold'
                            : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={newHabitCategory}
                    onChange={(e) => setNewHabitCategory(e.target.value)}
                    placeholder="Or type your own category..."
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      {newHabitType === 'check' || newHabitType === 'quit'
                        ? 'Weekly Goal (days)'
                        : newHabitType === 'count'
                          ? `Weekly Goal (${newHabitUnit || 'reps'})`
                          : 'Weekly Goal (mins)'}
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={newHabitType === 'check' || newHabitType === 'quit' ? 7 : 10000}
                      value={newHabitTarget}
                      onChange={(e) => setNewHabitTarget(e.target.value)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  {newHabitType === 'count' && (
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">Unit Label</label>
                      <input
                        type="text"
                        value={newHabitUnit}
                        onChange={(e) => setNewHabitUnit(e.target.value)}
                        placeholder="reps, glasses, km..."
                        className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Icon</label>
                    <select
                      value={newHabitIcon}
                      onChange={(e) => setNewHabitIcon(e.target.value as HabitIconName)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    >
                      {HABIT_ICON_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={newHabitType === 'count' ? 'col-span-2 sm:col-span-3' : ''}>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Accent Color</label>
                    <div className="flex items-center gap-1.5 pt-1">
                      {['#10B981', '#6366F1', '#F59E0B', '#EC4899', '#06B6D4', '#8B5CF6'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setNewHabitColor(c)}
                          className={`h-6 w-6 rounded-full border-2 transition ${
                            newHabitColor === c ? 'scale-110 border-white' : 'border-transparent opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: c }}
                          aria-label={`Color ${c}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-hairline bg-obsidian px-3.5 py-2.5">
                  <div>
                    <div className="text-xs font-semibold text-ink">🔒 Private (Owner-Only)</div>
                    <div className="text-[10px] text-muted">
                      Hide this habit &amp; its logs from public visitors (great for personal goals like Stop Smoking)
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={newHabitPrivate}
                    onChange={(e) => setNewHabitPrivate(e.target.checked)}
                    className="h-4 w-4 accent-brand"
                  />
                </label>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setAdminModal(null)}
                    className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={habitSaving}
                    className="rounded-lg bg-mastery px-4 py-2 text-xs font-semibold text-obsidian hover:opacity-90 disabled:opacity-60"
                  >
                    {habitSaving ? 'Saving...' : 'Create Habit in PostgreSQL'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {adminModal === 'study' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!studyTopic.trim() || !studyTitle.trim() || !studyContent.trim()) return;
              setStudySaving(true);
              try {
                const res = await fetch('/api/owner/study', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    topic: studyTopic.trim(),
                    kind: studyKind,
                    title: studyTitle.trim(),
                    summary: studySummary.trim(),
                    content: studyContent.trim(),
                    difficulty: 'Core',
                    status: 'To Revise',
                    tags: [],
                  }),
                });
                if (!res.ok) {
                  showToast(`Failed to save study note (${res.status})`);
                  return;
                }
                setStudyTitle('');
                setStudySummary('');
                setStudyContent('');
                setAdminModal(null);
                showToast(`Saved to Study Hub (${studyTopic.trim()})`);
                router.push('/study');
                router.refresh();
              } catch {
                showToast('Network error while saving study note');
              } finally {
                setStudySaving(false);
              }
            }}
            className="space-y-3.5 overflow-y-auto p-5"
          >
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Topic (pick or type custom) *</label>
              <div className="mb-1.5 flex flex-wrap gap-1">
                {['System Design', 'REST API', 'SQL & Databases', 'Java & Spring Boot', 'Microservices & Kafka', 'Docker & CI/CD'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setStudyTopic(t)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                      studyTopic === t
                        ? 'bg-brand text-brandInk font-semibold'
                        : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <input
                required
                type="text"
                value={studyTopic}
                onChange={(e) => setStudyTopic(e.target.value)}
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Section Type</label>
                <select
                  value={studyKind}
                  onChange={(e) => setStudyKind(e.target.value as 'concept' | 'interview' | 'cheatsheet')}
                  className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                >
                  <option value="concept">Important Points</option>
                  <option value="interview">Interview Q&amp;A</option>
                  <option value="cheatsheet">Cheat Sheet</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-muted">
                  {studyKind === 'interview' ? 'Interview Question *' : 'Title *'}
                </label>
                <input
                  required
                  type="text"
                  value={studyTitle}
                  onChange={(e) => setStudyTitle(e.target.value)}
                  placeholder="e.g., How does Consistent Hashing work?"
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">1-Line Summary (optional)</label>
              <input
                type="text"
                value={studySummary}
                onChange={(e) => setStudySummary(e.target.value)}
                placeholder="Quick recall cue..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Notes / Answer (Markdown) *</label>
              <textarea
                required
                rows={4}
                value={studyContent}
                onChange={(e) => setStudyContent(e.target.value)}
                placeholder="Key points, trade-offs, SQL/code snippets..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAdminModal(null)}
                className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={studySaving}
                className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white disabled:opacity-60"
              >
                {studySaving ? 'Saving...' : 'Save to Study Hub'}
              </button>
            </div>
          </form>
        )}

        {adminModal === 'journal' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!journalBody.trim()) return;
              setJournalSaving(true);
              try {
                const res = await fetch('/api/owner/journal', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    entryDate: journalDate,
                    title: journalTitle.trim(),
                    mood: journalMood,
                    category: journalCategory.trim() || 'Daily Log',
                    highlights: journalHighlights.trim(),
                    body: journalBody.trim(),
                    nextFocus: '',
                    tags: [],
                  }),
                });
                if (!res.ok) {
                  showToast(`Failed to save journal (${res.status})`);
                  return;
                }
                setJournalTitle('');
                setJournalHighlights('');
                setJournalBody('');
                setAdminModal(null);
                showToast(`Saved private journal for ${journalDate}`);
                router.push('/journal');
                router.refresh();
              } catch {
                showToast('Network error while saving journal');
              } finally {
                setJournalSaving(false);
              }
            }}
            className="space-y-3.5 overflow-y-auto p-5"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] font-medium text-muted">Date</label>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setJournalDate(isoOffset(0))}
                      className="rounded bg-obsidian px-1.5 py-0.5 text-[10px] text-muted hover:text-brand"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setJournalDate(isoOffset(-1))}
                      className="rounded bg-obsidian px-1.5 py-0.5 text-[10px] text-muted hover:text-brand"
                    >
                      Yest.
                    </button>
                  </div>
                </div>
                <input
                  type="date"
                  required
                  value={journalDate}
                  onChange={(e) => setJournalDate(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div className="sm:col-span-7">
                <label className="mb-1 block text-[11px] font-medium text-muted">Headline (optional)</label>
                <input
                  type="text"
                  value={journalTitle}
                  onChange={(e) => setJournalTitle(e.target.value)}
                  placeholder="e.g., Great deep work session today"
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Mood</label>
                <select
                  value={journalMood}
                  onChange={(e) => setJournalMood(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                >
                  <option value="Deep Focus">🎯 Deep Focus</option>
                  <option value="Energized">🔥 Energized</option>
                  <option value="Steady">🙂 Steady</option>
                  <option value="Reflective">🤔 Reflective</option>
                  <option value="Tough">😅 Tough</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Category</label>
                <input
                  type="text"
                  value={journalCategory}
                  onChange={(e) => setJournalCategory(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Highlight / Win (optional)</label>
              <input
                type="text"
                value={journalHighlights}
                onChange={(e) => setJournalHighlights(e.target.value)}
                placeholder="One win from today..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Journal Entry (Markdown) *</label>
              <textarea
                required
                rows={4}
                value={journalBody}
                onChange={(e) => setJournalBody(e.target.value)}
                placeholder="Reflections, lessons learned, or personal thoughts..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAdminModal(null)}
                className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={journalSaving}
                className="rounded-lg bg-progress px-4 py-2 text-xs font-semibold text-obsidian hover:opacity-90 disabled:opacity-60"
              >
                {journalSaving ? 'Saving...' : 'Save Private Journal'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   6. PRINT-READY RESUME / CV MODAL
   ========================================================================= */
function ResumeModal() {
  const { resumeOpen, setResumeOpen, copyToClipboard } = useHub();
  const printableRef = useRef<HTMLDivElement>(null);

  if (!resumeOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) setResumeOpen(false);
      }}
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-hairline bg-surface p-6 shadow-modal animate-view">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
          <div>
            <h3 className="font-display text-base font-bold text-ink">Hrishikesh Bharti — Formatted Curriculum Vitae</h3>
            <p className="text-xs text-muted">Print-ready A4 layout • Save as PDF or copy plain text</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/hrishikesh-bharti-resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink hover:border-mastery/50"
            >
              <Download className="h-3.5 w-3.5 text-mastery" />
              PDF File
            </a>
            <button
              type="button"
              onClick={() => {
                if (printableRef.current) {
                  copyToClipboard(printableRef.current.innerText, 'Full Resume text copied to clipboard');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink hover:border-brand/50"
            >
              <Copy className="h-3.5 w-3.5 text-brand" />
              Copy Text
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={() => setResumeOpen(false)}
              className="rounded-lg p-1.5 text-muted hover:bg-obsidian hover:text-ink"
              aria-label="Close resume modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          id="resume-printable"
          ref={printableRef}
          className="mt-4 space-y-4 rounded-xl border border-hairline bg-obsidian p-6 text-xs leading-relaxed text-muted"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <h2 className="font-display text-xl font-extrabold text-ink">HRISHIKESH BHARTI</h2>
              <div className="text-xs font-semibold text-brand">SOFTWARE DEVELOPER</div>
            </div>
            <div className="space-y-0.5 text-[11px] sm:text-right">
              <div>+91-7209739906 | hrishikesh.bharti.dev@gmail.com</div>
              <div>linkedin.com/in/rishikesh-bharti | github.com/hkbharti</div>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Summary</div>
            <p className="mt-1">
              Java Software Engineer with 2+ years at Tata Consultancy Services, focused on backend development with Java
              and Spring Boot. I write clean, scalable Java code, work confidently with SQL and Linux, and handle DevOps
              automation and CI/CD pipelines using Jenkins and Docker for reliable releases. I also bring a working
              knowledge of AI and ML to build smarter, future-ready solutions.
            </p>
          </div>

          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Technical Skills</div>
            <div className="mt-1 space-y-0.5">
              <div>
                <strong className="text-ink">Languages:</strong> Java (Primary), SQL, Python, Bash
              </div>
              <div>
                <strong className="text-ink">Frameworks:</strong> Spring Boot, JUnit, REST API Development
              </div>
              <div>
                <strong className="text-ink">Developer Tools:</strong> Git, Jenkins, Docker, Linux, CI/CD Pipelines
              </div>
              <div>
                <strong className="text-ink">Databases:</strong> MySQL, Oracle DB, DBMS Concepts
              </div>
              <div>
                <strong className="text-ink">AI/ML Concepts:</strong> Gen AI, LLM, NLP, ML Models
              </div>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Experience</div>
            <div className="mt-2 space-y-3">
              <div>
                <div className="flex flex-wrap justify-between font-semibold text-ink">
                  <span>Associate Software Engineer — Tata Consultancy Services</span>
                  <span className="text-[11px] text-muted">Aug 2024 – Present | Gurugram, India</span>
                </div>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  <li>Optimized Java services for performance and scalability, reaching 99% reliability in production.</li>
                  <li>Developed archival features for a client-side application, improving long-term data retention.</li>
                  <li>Built and integrated automation jobs in Jenkins to run tests and verify bug fixes automatically.</li>
                  <li>Automated deployment workflows with Bash scripting, cutting manual effort by 40%.</li>
                  <li>Accelerated release cycles by 30% through streamlined CI/CD practices.</li>
                  <li>Maintained zero-downtime CI/CD pipelines using Jenkins and Docker.</li>
                  <li>Partnered with QA and DevOps teams to keep production deployments stable and predictable.</li>
                  <li>Monitored automation logs and reporting to catch and resolve issues early.</li>
                  <li>Recognized with &ldquo;Team of the Year - QA&rdquo; and &ldquo;Delivery Team of the Year&rdquo; awards.</li>
                </ul>
              </div>

              <div>
                <div className="flex flex-wrap justify-between font-semibold text-ink">
                  <span>Software Development Intern — MetaBrix Labs</span>
                  <span className="text-[11px] text-muted">Nov 2023 – Mar 2024 | Hyderabad, India</span>
                </div>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  <li>Built full-stack web testing solutions from scratch, cutting environment setup time by 40%.</li>
                  <li>Expanded automated test coverage to catch more issues before release.</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-hairline pt-3 sm:grid-cols-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Education</div>
              <div className="mt-1 font-semibold text-ink">Lovely Professional University (2020–2024)</div>
              <div>B.Tech — Computer Science • GPA: 7.89/10 • Jalandhar, India</div>
              <div>Coursework: Machine Learning, Artificial Intelligence, DBMS</div>
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Projects &amp; Certifications</div>
              <div className="mt-1">
                <strong className="text-ink">CPU Scheduling Algorithms Visualizer:</strong> Java, OOP, Algorithm Design
                (Mar 2023 – Jun 2023)
              </div>
              <div>
                <strong className="text-ink">Certifications:</strong> DSA (Self-Paced), NLP, DBMS •{' '}
                <strong className="text-ink">Languages:</strong> English, Hindi
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   7. TOAST NOTIFICATION STACK
   ========================================================================= */
function ToastStack() {
  const { toasts } = useHub();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-center gap-2 rounded-xl border border-brand/40 bg-surface px-4 py-2.5 text-xs font-medium text-ink shadow-modal animate-view"
        >
          <span className="h-2 w-2 rounded-full bg-mastery" />
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
