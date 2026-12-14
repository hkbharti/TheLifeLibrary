'use client';

import { useState } from 'react';
import { Eye, FileText, Lock } from 'lucide-react';
import { useHub } from '../../components/hub-provider';

export default function BooksPage() {
  const { books, isOwner, setActiveBookId, incrementBookPages } = useHub();
  const [filter, setFilter] = useState<'All' | 'Reading' | 'Completed'>('All');

  const filtered = books.filter((b) => filter === 'All' || b.status === filter);

  return (
    <section className="animate-view space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-hairline bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-lg font-bold text-ink">Digital Bookshelf &amp; Core Takeaways</h1>
            <span
              className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                isOwner
                  ? 'border-mastery/35 bg-mastery/15 text-mastery'
                  : 'border-brand/30 bg-brand/10 text-brand'
              }`}
            >
              {isOwner ? 'OWNER FULL NOTES' : 'OVERVIEW ONLY'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            {isOwner
              ? 'Log reading progress live (+15 pages updates your Hero telemetry) and inspect full chapter notes & vector-linked DSA entries.'
              : 'Public reading progress and 1-line core takeaways. Full chapter-by-chapter personal notes are private to Owner Mode.'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 self-start rounded-xl border border-hairline bg-obsidian p-1 sm:self-auto">
          {(
            [
              ['All', `All (${books.length})`],
              ['Reading', 'Reading'],
              ['Completed', 'Completed'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                filter === key ? 'bg-brand text-brandInk font-semibold' : 'text-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((book) => {
          const pct = Math.min(100, Math.round((book.currentPage / book.totalPages) * 100));
          const isDone = book.status === 'Completed' || pct === 100;

          return (
            <div
              key={book.id}
              className="group flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 transition hover:border-brand/40"
            >
              <div>
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveBookId(book.id)}
                    className="relative flex h-32 w-24 shrink-0 flex-col justify-between overflow-hidden rounded-xl border border-hairline bg-obsidian p-2.5 text-left shadow-md transition group-hover:scale-[1.02]"
                  >
                    <div className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: book.accentColor }} />
                    <span className="pl-1.5 text-[9px] uppercase tracking-wider text-muted">{book.category}</span>
                    <div className="line-clamp-3 pl-1.5 font-display text-[11px] font-bold leading-tight text-ink">
                      {book.title}
                    </div>
                    <div className="pl-1.5 text-[9px] text-muted tabular-nums">{pct}%</div>
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          isDone
                            ? 'border-mastery/30 bg-mastery/10 text-mastery'
                            : 'border-progress/30 bg-progress/10 text-progress'
                        }`}
                      >
                        {isDone ? 'Completed' : 'Currently Reading'}
                      </span>
                      <span className="text-xs text-progress">{'★'.repeat(book.rating)}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveBookId(book.id)}
                      className="mt-1.5 block text-left font-display text-base font-bold text-ink transition hover:text-brand"
                    >
                      {book.title}
                    </button>
                    <p className="text-xs text-muted">{book.author}</p>

                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11px] tabular-nums">
                        <span className="text-muted">
                          {book.currentPage} / {book.totalPages} pages
                        </span>
                        <span className="font-semibold text-ink">{pct}%</span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-obsidian">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: isDone ? '#10B981' : book.accentColor }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 1-Line Core Public Takeaway */}
                <div className="mt-3.5 rounded-xl border border-hairline bg-obsidian px-3.5 py-2.5 text-xs text-muted">
                  <span className="text-[10px] uppercase tracking-wider text-brand">Core Takeaway:</span>
                  <p className="mt-0.5 text-ink/90">{book.publicTakeaway}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3.5">
                {isOwner ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveBookId(book.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Chapter Takeaways ({book.chapters.length})
                    </button>
                    {!isDone ? (
                      <button
                        type="button"
                        onClick={() => incrementBookPages(book.id, 15)}
                        className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-obsidian px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-mastery/60 hover:text-mastery"
                      >
                        +15 Pages
                      </button>
                    ) : (
                      <span className="text-[11px] text-mastery">✓ Completed &amp; Indexed</span>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveBookId(book.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
                    >
                      <Eye className="h-3.5 w-3.5 text-brand" />
                      View Public Summary
                    </button>
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-300">
                      <Lock className="h-3 w-3" />
                      Owner-Only Notes
                    </span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
