'use client';

import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Lock, MessageSquareQuote, Search } from 'lucide-react';
import type { InterviewQaItem } from '../lib/project-interview-qa.server';

export function ProjectInterviewPrep({
  projectTitle,
  items,
}: {
  projectTitle: string;
  items: InterviewQaItem[];
}) {
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>(() =>
    items[0] ? { [items[0].id]: true } : {}
  );

  if (items.length === 0) return null;

  const categories = ['All', ...Array.from(new Set(items.map((i) => i.category)))];

  const filtered = items.filter((item) => {
    const matchCat = category === 'All' || item.category === category;
    if (!matchCat) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      item.question.toLowerCase().includes(q) ||
      item.answer.toLowerCase().includes(q) ||
      item.followUpTrap.toLowerCase().includes(q)
    );
  });

  const allExpanded = filtered.length > 0 && filtered.every((i) => openIds[i.id]);

  function toggleAll() {
    if (allExpanded) {
      setOpenIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const i of filtered) next[i.id] = true;
      setOpenIds(next);
    }
  }

  function diffColor(diff: InterviewQaItem['difficulty']) {
    if (diff === 'Grill-Me') return 'border-rose-500/35 bg-rose-500/10 text-rose-400';
    if (diff === 'Senior') return 'border-progress/35 bg-progress/10 text-progress';
    return 'border-mastery/35 bg-mastery/10 text-mastery';
  }

  return (
    <section className="space-y-4 rounded-2xl border border-progress/40 bg-surface p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-progress/40 bg-progress/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-progress">
            <Lock className="h-3 w-3" />
            OWNER-ONLY PRIVATE INTERVIEW PREP
          </div>
          <h2 className="mt-2 font-display text-base font-bold text-ink">
            Real-Life Interviewer Questions &amp; Candidate Answers — {projectTitle}
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Visible only in authenticated Owner Mode (never sent to public visitors or bundled publicly). Practice
            strong technical answers and anticipate senior follow-up traps.
          </p>
        </div>

        <button
          type="button"
          onClick={toggleAll}
          className="shrink-0 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink transition hover:border-brand/50 hover:text-brand"
        >
          {allExpanded ? 'Collapse All' : `Expand All (${filtered.length})`}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                category === cat
                  ? 'border-brand bg-brand text-brandInk font-semibold'
                  : 'border-hairline bg-obsidian text-muted hover:text-ink'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter Q&As..."
            className="w-48 rounded-lg border border-hairline bg-obsidian py-1 pl-8 pr-3 text-xs text-ink focus:border-brand focus:outline-none"
          />
        </div>
      </div>

      {/* Collapsible Q&A Cards */}
      <div className="space-y-3">
        {filtered.map((item, idx) => {
          const isOpen = Boolean(openIds[item.id]);
          return (
            <div key={item.id} className="overflow-hidden rounded-xl border border-hairline bg-obsidian">
              <button
                type="button"
                onClick={() => setOpenIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                aria-expanded={isOpen}
                className="flex w-full items-start justify-between gap-3 p-4 text-left transition hover:bg-surface/40"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10.5px] font-bold text-brand">
                      Q{String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="rounded border border-hairline bg-surface px-2 py-0.5 text-[10px] font-medium text-muted">
                      {item.category}
                    </span>
                    <span className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${diffColor(item.difficulty)}`}>
                      {item.difficulty}
                    </span>
                  </div>
                  <div className="font-display text-sm font-bold leading-snug text-ink">{item.question}</div>
                </div>
                <span className="mt-1 shrink-0 rounded-md border border-hairline bg-surface p-1 text-muted">
                  {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </span>
              </button>

              {isOpen && (
                <div className="space-y-3 border-t border-hairline/80 bg-surface/30 p-4">
                  <div className="rounded-xl border border-mastery/25 bg-obsidian p-3.5">
                    <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-mastery">
                      <MessageSquareQuote className="h-3.5 w-3.5" />
                      Candidate Answer
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink/95">{item.answer}</p>
                  </div>

                  <div className="rounded-xl border border-progress/25 bg-progress/5 p-3">
                    <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-progress">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Follow-Up Trap to Watch Out For
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{item.followUpTrap}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
