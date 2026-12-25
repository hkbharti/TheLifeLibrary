'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Code2,
  Download,
  Flame,
  GraduationCap,
  Lock,
  NotebookPen,
  Sparkles,
  Target,
} from 'lucide-react';
import type { WeeklyReviewData } from '../lib/weekly-review';
import { ApiOutageBanner } from './api-outage-banner';

function formatDuration(mins: number): string {
  if (mins <= 0) return '0m';
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${h}h` : `${h}h ${rem}m`;
}

function formatShortDate(iso: string | null): string {
  if (!iso) return 'Draft';
  return iso.slice(0, 10);
}

export default function WeeklyReviewWorkspace({
  initialReview,
  apiUnavailable = false,
}: {
  initialReview: WeeklyReviewData | null;
  apiUnavailable?: boolean;
}) {
  const [review, setReview] = useState<WeeklyReviewData | null>(initialReview);
  const [days, setDays] = useState<number>(initialReview?.days ?? 7);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function switchWindow(nextDays: number) {
    setDays(nextDays);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/owner/weekly-review?days=${nextDays}`, { cache: 'no-store' });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? `Failed to load weekly review (${res.status})`);
        return;
      }
      const next = (await res.json()) as WeeklyReviewData;
      setReview(next);
    } catch {
      setError('Network error while refreshing Weekly Review.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="animate-view space-y-5">
      {apiUnavailable && <ApiOutageBanner section="Weekly Review" />}

      {/* Header + Window Selector */}
      <div className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand/35 bg-brand/15 text-brand">
                <Sparkles className="h-4 w-4" />
              </span>
              <h1 className="font-display text-lg font-bold text-ink">Owner Weekly Review</h1>
              {review && (
                <span className="inline-flex items-center gap-1 rounded-md border border-hairline bg-obsidian px-2 py-0.5 font-mono text-[10px] text-muted">
                  <Calendar className="h-3 w-3 text-brand" />
                  {review.startDate} → {review.endDate} ({review.timezone})
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-muted">
              Reading time, habit goal completion, published Vault notes, Study Hub reviews, and Journal logs in one
              owner dashboard — click any record to jump straight to it.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-xl border border-hairline bg-obsidian p-1 text-xs">
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={loading}
                  onClick={() => switchWindow(d)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    days === d ? 'bg-brand text-brandInk' : 'text-muted hover:text-ink'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
            <a
              href="/api/owner/export/workspace"
              download
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand/35 bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
              title="Download portable Markdown notes + CSV reading and habit sessions (.zip)"
            >
              <Download className="h-3.5 w-3.5" />
              Workspace .zip
            </a>
            <a
              href="/api/owner/export"
              download
              className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink transition hover:border-brand/50 hover:text-brand"
            >
              <Download className="h-3.5 w-3.5 text-brand" />
              Backup JSON
            </a>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-400">
            {error}
          </div>
        )}

        {/* Top 4 KPI Tiles */}
        {review && (
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-hairline bg-obsidian p-4">
              <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider text-muted">
                <BookOpen className="h-3.5 w-3.5 text-progress" />
                Reading Time ({days}d)
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-ink tabular-nums">
                  {formatDuration(review.reading.totalMinutes)}
                </span>
                <span className="text-xs font-semibold text-progress tabular-nums">
                  {review.reading.totalPages} pages
                </span>
              </div>
              <div className="mt-1 text-[11px] text-muted">
                {review.reading.sessionCount} sessions across {review.reading.booksTouched}{' '}
                {review.reading.booksTouched === 1 ? 'book' : 'books'}
              </div>
            </div>

            <div className="rounded-xl border border-hairline bg-obsidian p-4">
              <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider text-muted">
                <Target className="h-3.5 w-3.5 text-mastery" />
                Habit Goal Completion
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-mastery tabular-nums">
                  {review.habits.averageGoalCompletionPct}%
                </span>
                <span className="text-xs text-muted tabular-nums">
                  ({review.habits.goalsMetCount}/{review.habits.totalTracks} met)
                </span>
              </div>
              <div className="mt-1 text-[11px] text-muted">
                {review.habits.activeDays}/{days} active days · {formatDuration(review.habits.totalLoggedMinutes)} timed
              </div>
            </div>

            <div className="rounded-xl border border-hairline bg-obsidian p-4">
              <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider text-muted">
                <Code2 className="h-3.5 w-3.5 text-brand" />
                Vault Notes Published
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-brand tabular-nums">
                  {review.vault.publishedInWindowCount}
                </span>
                <span className="text-xs text-muted tabular-nums">
                  ({review.vault.updatedInWindowCount} updated)
                </span>
              </div>
              <div className="mt-1 text-[11px] text-muted">
                {review.vault.draftCount} private {review.vault.draftCount === 1 ? 'draft' : 'drafts'} in queue
              </div>
            </div>

            <div className="rounded-xl border border-hairline bg-obsidian p-4">
              <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider text-muted">
                <GraduationCap className="h-3.5 w-3.5 text-brand" />
                Study &amp; Journal
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-ink tabular-nums">
                  {review.studyAndJournal.studyReviewedCount}
                </span>
                <span className="text-xs text-muted">cards revised</span>
              </div>
              <div className="mt-1 text-[11px] text-muted">
                {review.studyAndJournal.journalEntries.length} journal logs · {review.studyAndJournal.studyDueCount}{' '}
                study due
              </div>
            </div>
          </div>
        )}
      </div>

      {!review ? (
        <div className="rounded-2xl border border-hairline bg-surface p-10 text-center text-xs text-muted">
          No weekly review snapshot available yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* 1. Habit Goal Completion */}
          <div className="rounded-2xl border border-hairline bg-surface p-5">
            <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-mastery" />
                <h2 className="font-display text-sm font-bold text-ink">Habit Goal Completion</h2>
              </div>
              <Link href="/habits" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                Open Habits
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {review.habits.tracks.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted">No habit tracks configured yet.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {review.habits.tracks.map((h) => {
                  const unit =
                    h.trackingType === 'check' || h.trackingType === 'quit'
                      ? 'days'
                      : h.trackingType === 'duration'
                        ? 'mins'
                        : h.unitLabel || 'units';
                  return (
                    <Link
                      key={h.id}
                      href="/habits"
                      className="block rounded-xl border border-hairline bg-obsidian p-3.5 transition hover:border-brand/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-ink">{h.name}</span>
                          {h.isPrivate && <Lock className="h-3 w-3 shrink-0 text-muted" aria-label="Private habit" />}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-mastery tabular-nums">
                            {h.completionPct}%
                          </span>
                          {h.currentStreak > 0 && (
                            <span className="rounded bg-progress/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-progress">
                              🔥 {h.currentStreak}d
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                        <div
                          className={`h-full rounded-full transition-all ${
                            h.completionPct >= 100 ? 'bg-mastery' : 'bg-brand'
                          }`}
                          style={{ width: `${Math.min(100, h.completionPct)}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted tabular-nums">
                        <span>
                          {h.loggedAmount} / {h.targetAmount} {unit}
                        </span>
                        <span>
                          {h.category} · {h.activeDaysInWindow} active {h.activeDaysInWindow === 1 ? 'day' : 'days'}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Reading Time & Sessions */}
          <div className="rounded-2xl border border-hairline bg-surface p-5">
            <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-progress" />
                <h2 className="font-display text-sm font-bold text-ink">Reading Log ({days}d)</h2>
              </div>
              <Link href="/books" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                Open Bookshelf
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {review.reading.sessions.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-xs font-medium text-ink">No reading sessions logged in the last {days} days.</p>
                <Link href="/books" className="mt-2 inline-block text-xs font-semibold text-brand hover:underline">
                  Log a reading session →
                </Link>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {review.reading.sessions.map((s) => {
                  const pct = s.totalPages > 0 ? Math.min(100, Math.round((s.currentPage / s.totalPages) * 100)) : 0;
                  return (
                    <Link
                      key={s.id}
                      href="/books"
                      className="block rounded-xl border border-hairline bg-obsidian p-3.5 transition hover:border-progress/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-ink">{s.bookTitle}</div>
                          <div className="mt-0.5 text-[11px] text-muted">
                            {s.sessionDate} · {s.currentPage}/{s.totalPages}p ({pct}%)
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md border border-progress/30 bg-progress/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-progress tabular-nums">
                          +{s.pagesRead}p · {s.minutes}m
                        </span>
                      </div>
                      {s.note && <p className="mt-1.5 text-[11px] text-muted">&ldquo;{s.note}&rdquo;</p>}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. Vault Notes Published & Recently Updated */}
          <div className="rounded-2xl border border-hairline bg-surface p-5">
            <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-brand" />
                <h2 className="font-display text-sm font-bold text-ink">Vault Notes Published &amp; Updated</h2>
              </div>
              <Link href="/vault" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                Open Vault
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {review.vault.publishedNotes.length === 0 && review.vault.recentlyUpdatedNotes.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-xs font-medium text-ink">No Vault notes published or edited in the last {days} days.</p>
                <Link href="/vault" className="mt-2 inline-block text-xs font-semibold text-brand hover:underline">
                  Write or publish a note →
                </Link>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {(review.vault.publishedNotes.length > 0
                  ? review.vault.publishedNotes
                  : review.vault.recentlyUpdatedNotes
                ).map((n) => (
                  <Link
                    key={n.id}
                    href={`/vault/${n.slug}`}
                    className="flex items-start justify-between gap-3 rounded-xl border border-hairline bg-obsidian p-3.5 transition hover:border-brand/50"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-ink">{n.title}</span>
                        {n.published ? (
                          <span className="inline-flex items-center gap-0.5 rounded bg-mastery/15 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-mastery">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            PUBLISHED
                          </span>
                        ) : (
                          <span className="rounded bg-progress/15 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-progress">
                            DRAFT
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                        <span>{n.topic}</span>
                        <span>•</span>
                        <span>{n.published ? `Published ${formatShortDate(n.publishedAt)}` : `Updated ${formatShortDate(n.updatedAt)}`}</span>
                        {n.tags.slice(0, 3).map((tag) => (
                          <span key={tag} className="font-mono text-[10px] text-brand">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* 4. Journal Reflections & Study Reviews */}
          <div className="rounded-2xl border border-hairline bg-surface p-5">
            <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
              <div className="flex items-center gap-2">
                <NotebookPen className="h-4 w-4 text-brand" />
                <h2 className="font-display text-sm font-bold text-ink">Journal &amp; Study Activity</h2>
              </div>
              <div className="flex items-center gap-3">
                <Link href="/study" className="text-xs font-semibold text-brand hover:underline">
                  Study ({review.studyAndJournal.studyDueCount} due)
                </Link>
                <Link href="/journal" className="text-xs font-semibold text-brand hover:underline">
                  Journal →
                </Link>
              </div>
            </div>

            <div className="mt-3 space-y-3">
              {review.studyAndJournal.journalEntries.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                    Journal Logs ({review.studyAndJournal.journalEntries.length})
                  </div>
                  {review.studyAndJournal.journalEntries.map((j) => (
                    <Link
                      key={j.id}
                      href="/journal"
                      className="block rounded-xl border border-hairline bg-obsidian p-3 transition hover:border-brand/50"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono font-semibold text-brand">{j.entryDate}</span>
                        <span className="text-muted">
                          {j.mood} · {j.category}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-semibold text-ink">{j.title}</div>
                      {j.highlights && <p className="mt-0.5 truncate text-[11px] text-mastery">{j.highlights}</p>}
                    </Link>
                  ))}
                </div>
              )}

              {review.studyAndJournal.studyReviewed.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                    Study Hub Cards Revised ({review.studyAndJournal.studyReviewedCount})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {review.studyAndJournal.studyReviewed.map((s) => (
                      <Link
                        key={s.id}
                        href="/study"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-2.5 py-1 text-[11px] text-ink transition hover:border-brand/50"
                      >
                        <span className="font-semibold text-brand">{s.topic}:</span>
                        <span className="truncate max-w-[220px]">{s.title}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {review.studyAndJournal.journalEntries.length === 0 &&
                review.studyAndJournal.studyReviewed.length === 0 && (
                  <p className="py-6 text-center text-xs text-muted">
                    No journal entries or Study Hub reviews logged in this window yet.
                  </p>
                )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
