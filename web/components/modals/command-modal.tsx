'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Cpu, FileText, Sparkles, Zap } from 'lucide-react';
import type { SearchHit } from '../../lib/search';
import { useHub } from '../hub-provider';
import { ModalDialog } from './modal-dialog';

export function CommandModal() {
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
    <ModalDialog
      open={commandOpen}
      onClose={() => setCommandOpen(false)}
      label="Global Command and Knowledge Hub Search"
      initialFocusRef={inputRef}
      backdropClassName="fixed inset-0 z-50 flex items-start justify-center bg-black/80 px-4 pt-16 sm:pt-24 backdrop-blur-sm"
      panelClassName="w-full max-w-2xl overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal animate-view"
    >
      <div className="flex items-center gap-3 border-b border-hairline px-4 py-3.5">
        <Sparkles className="h-4 w-4 shrink-0 text-brand" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onInputKeyDown}
          aria-label="Search Knowledge Hub"
          placeholder={
            isOwner
              ? 'Search projects, vault notes, study hub, journal, books, or habits...'
              : 'Search PostgreSQL projects, vault notes, books, or habits...'
          }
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
          aria-label="Close search dialog"
        >
          ESC
        </button>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-hairline bg-obsidian/60 px-4 py-2 text-[11px]">
        <span className="shrink-0 text-muted">Try:</span>
        {(isOwner ? ['java', 'kafka', 'rate limiter', 'ddia', 'sql'] : ['java', 'spring boot', 'ddia', 'cpu']).map(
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
                  <div className="text-[11px] text-muted">Java 21 • Auth0 OIDC • Flyway V1–V15 • GHCR + Render</div>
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
    </ModalDialog>
  );
}
