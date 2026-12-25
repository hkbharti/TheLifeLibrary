'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Calendar,
  Code2,
  Flame,
  FolderKanban,
  GraduationCap,
  NotebookPen,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import type { SearchHit, SearchResponse } from '../lib/search';
import { useHub } from './hub-provider';

const PUBLIC_FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'project', label: 'Projects' },
  { key: 'note', label: 'Vault Notes' },
  { key: 'book', label: 'Books' },
  { key: 'habit', label: 'Habits' },
] as const;

const OWNER_EXTRA_TABS = [
  { key: 'study', label: 'Study Hub' },
  { key: 'journal', label: 'Journal' },
] as const;

const SUGGESTIONS = [
  'cpu scheduling round robin',
  'lsm tree storage',
  'rate limiter',
  'mvcc isolation',
  'idempotency retry',
  'virtual threads pinning',
  'transactional outbox',
];

function localIsoOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function HitIcon({ type }: { type: SearchHit['type'] }) {
  if (type === 'project') return <FolderKanban className="h-4 w-4 text-brand" />;
  if (type === 'note') return <Code2 className="h-4 w-4 text-mastery" />;
  if (type === 'book') return <BookOpen className="h-4 w-4 text-progress" />;
  if (type === 'study') return <GraduationCap className="h-4 w-4 text-brand" />;
  if (type === 'journal') return <NotebookPen className="h-4 w-4 text-progress" />;
  return <Flame className="h-4 w-4 text-mastery" />;
}

export default function SearchWorkspace({
  initialResult,
  initialType,
  initialTopic = '',
  initialTag = '',
  initialStatus = 'all',
  initialFrom = '',
  initialTo = '',
}: {
  initialResult: SearchResponse;
  initialType: string;
  initialTopic?: string;
  initialTag?: string;
  initialStatus?: string;
  initialFrom?: string;
  initialTo?: string;
}) {
  const { isOwner } = useHub();
  const [query, setQuery] = useState(initialResult.query);
  const [type, setType] = useState(initialType || 'all');
  const [topic, setTopic] = useState(initialTopic);
  const [tag, setTag] = useState(initialTag);
  const [status, setStatus] = useState(initialStatus || 'all');
  const [fromDate, setFromDate] = useState(initialFrom);
  const [toDate, setToDate] = useState(initialTo);
  const [result, setResult] = useState<SearchResponse>(initialResult);
  const [loading, setLoading] = useState(false);

  const hasActiveFilter = Boolean(
    topic.trim() ||
      tag.trim() ||
      fromDate.trim() ||
      toDate.trim() ||
      type !== 'all' ||
      (isOwner && status !== 'all')
  );

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed && !hasActiveFilter) {
      setResult({ query: '', scope: isOwner ? 'owner' : 'public', total: 0, hits: [] });
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ q: trimmed, type });
        if (topic.trim()) params.set('topic', topic.trim());
        if (tag.trim()) params.set('tag', tag.trim());
        if (fromDate.trim()) params.set('from', fromDate.trim());
        if (toDate.trim()) params.set('to', toDate.trim());
        if (isOwner && status !== 'all') params.set('status', status);
        const res = await fetch(`/api/search?${params}`, { signal: controller.signal });
        if (res.ok) {
          setResult((await res.json()) as SearchResponse);
        }
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, type, topic, tag, status, fromDate, toDate, isOwner, hasActiveFilter]);

  function applyDatePreset(daysBack: number | null) {
    if (daysBack === null) {
      setFromDate('');
      setToDate('');
      return;
    }
    setFromDate(localIsoOffset(-daysBack));
    setToDate(localIsoOffset(0));
  }

  function clearFilters() {
    setType('all');
    setTopic('');
    setTag('');
    setStatus('all');
    setFromDate('');
    setToDate('');
  }

  return (
    <section className="animate-view space-y-5">
      <header className="space-y-4 rounded-2xl border border-hairline bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-brand/30 bg-brand/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-brand">
                <Sparkles className="h-3 w-3" />
                POSTGRESQL GLOBAL SEARCH
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                  isOwner
                    ? 'border-mastery/35 bg-mastery/15 text-mastery'
                    : 'border-hairline bg-obsidian text-muted'
                }`}
              >
                {isOwner ? 'OWNER FULL INDEX (INCLUDES DRAFTS, STUDY & JOURNAL)' : 'PUBLIC INDEX ONLY'}
              </span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-ink">
              Search Across Projects, Vault, Bookshelf &amp; Habits
            </h1>
            <p className="mt-1 text-xs text-muted">
              Live parameterized PostgreSQL full-text search with type, tag, topic, and date range filters.
            </p>
          </div>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-xs font-medium text-muted transition hover:border-brand/50 hover:text-ink"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Filters
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects, DSA notes, study sheets, journal, books, or habits..."
              autoFocus
              className="w-full rounded-xl border border-hairline bg-obsidian py-2.5 pl-10 pr-4 text-sm text-ink placeholder-muted focus:border-brand focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-hairline bg-obsidian p-1">
            {(isOwner ? [...PUBLIC_FILTER_TABS, ...OWNER_EXTRA_TABS] : PUBLIC_FILTER_TABS).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setType(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  type === tab.key ? 'bg-brand text-brandInk font-semibold' : 'text-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Topic, Tag & Status Filters */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            aria-label="Filter by topic or category"
            placeholder="Filter by topic / category (e.g., System Design)"
            className="rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink placeholder-muted focus:border-brand focus:outline-none"
          />
          <input
            type="text"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            aria-label="Filter by tag or tech stack"
            placeholder="Filter by tag / stack (e.g., java, kafka, sql)"
            className="rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink placeholder-muted focus:border-brand focus:outline-none"
          />
          {isOwner ? (
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter by publication status"
              className="rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
            >
              <option value="all">Status: All (Published + Drafts)</option>
              <option value="published">Status: Published Only</option>
              <option value="draft">Status: Drafts Only</option>
            </select>
          ) : (
            <div className="flex items-center rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-[11px] text-muted">
              Ranking: PostgreSQL <code className="mx-1 font-mono text-brand">ts_rank</code> + title boost
            </div>
          )}
        </div>

        {/* Date Range Filter Row */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-obsidian/70 px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
            <Calendar className="h-3.5 w-3.5 text-brand" />
            Date:
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {[
              { label: 'Any', days: null },
              { label: '7d', days: 6 },
              { label: '30d', days: 29 },
              { label: '90d', days: 89 },
            ].map((p) => {
              const active =
                p.days === null
                  ? !fromDate && !toDate
                  : fromDate === localIsoOffset(-p.days) && toDate === localIsoOffset(0);
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyDatePreset(p.days)}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                    active ? 'bg-brand text-brandInk font-semibold' : 'border border-hairline bg-surface text-muted hover:text-ink'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
            <label className="text-[11px] text-muted">
              From
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="ml-1.5 rounded-md border border-hairline bg-surface px-2 py-0.5 text-[11px] text-ink focus:border-brand focus:outline-none"
              />
            </label>
            <label className="text-[11px] text-muted">
              To
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="ml-1.5 rounded-md border border-hairline bg-surface px-2 py-0.5 text-[11px] text-ink focus:border-brand focus:outline-none"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-muted">Quick queries:</span>
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setQuery(s)}
              className="rounded-md border border-hairline bg-obsidian px-2.5 py-0.5 text-muted transition hover:border-brand/50 hover:text-ink"
            >
              {s}
            </button>
          ))}
        </div>
      </header>

      {!query.trim() && !hasActiveFilter ? (
        <div className="rounded-2xl border border-hairline bg-surface p-10 text-center">
          <p className="text-sm font-semibold text-ink">Start typing or pick a filter to search PostgreSQL live</p>
          <p className="mt-1 text-xs text-muted">
            Combine keywords with type, topic, tag, or date range filters across your workspace.
          </p>
        </div>
      ) : loading ? (
        <div className="rounded-2xl border border-hairline bg-surface p-8 text-center text-xs text-muted">
          Searching PostgreSQL index{query.trim() ? ` for "${query.trim()}"` : ''}...
        </div>
      ) : result.hits.length === 0 ? (
        <div className="rounded-2xl border border-hairline bg-surface p-10 text-center">
          <p className="text-sm font-semibold text-ink">
            No results{query.trim() ? ` for "${query.trim()}"` : ' matching the active filters'}
          </p>
          <p className="mt-1 text-xs text-muted">Try a broader keyword, clear the date range, or switch type back to All.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1 text-xs text-muted">
            <span>
              Found <strong className="text-ink tabular-nums">{result.total}</strong> result
              {result.total === 1 ? '' : 's'}
              {result.query ? ` for "${result.query}"` : ''}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {result.hits.map((hit) => (
              <Link
                key={`${hit.type}-${hit.id}`}
                href={hit.href}
                className="group flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 transition hover:border-brand/50"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-hairline bg-obsidian">
                        <HitIcon type={hit.type} />
                      </span>
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-brand">
                        {hit.type}
                      </span>
                      {hit.date && (
                        <span className="rounded border border-hairline bg-obsidian px-1.5 py-0.5 font-mono text-[9.5px] text-muted">
                          {hit.date}
                        </span>
                      )}
                      {!hit.published && (
                        <span className="rounded border border-progress/35 bg-progress/10 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-progress">
                          DRAFT
                        </span>
                      )}
                      {hit.matchReason && (
                        <span className="rounded border border-hairline bg-obsidian px-1.5 py-0.5 font-mono text-[9.5px] text-muted">
                          {hit.matchReason} • {hit.score}
                        </span>
                      )}
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-muted transition group-hover:text-brand" />
                  </div>

                  <h2 className="mt-2.5 font-display text-base font-bold text-ink transition group-hover:text-brand">
                    {hit.title}
                  </h2>
                  <p className="text-[11px] font-medium text-muted">{hit.subtitle}</p>
                  {hit.snippet && <p className="mt-2 text-xs leading-relaxed text-muted">{hit.snippet}</p>}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
