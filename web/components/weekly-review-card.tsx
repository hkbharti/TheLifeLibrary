'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, CheckCircle2, Download, Flame, Shield, Sparkles } from 'lucide-react';
import { useHub } from './hub-provider';

export function WeeklyReviewCard({ compact = false }: { compact?: boolean }) {
  const { isOwner, habits, books, heatmapData, logHabitSession } = useHub();
  const [savingId, setSavingId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 6);
    const cutoffIso = cutoff.toISOString().slice(0, 10);

    let pagesThisWeek = 0;
    let readingSessionsThisWeek = 0;
    for (const b of books) {
      for (const s of b.sessions ?? []) {
        if (s.sessionDate >= cutoffIso) {
          pagesThisWeek += s.pagesRead;
          readingSessionsThisWeek += 1;
        }
      }
    }

    const last7 = heatmapData.slice(-7);
    const habitMinsThisWeek = last7.reduce((acc, d) => acc + d.dsa + d.reading + d.hobbies, 0);
    const activeDaysThisWeek = last7.filter((d) => d.dsa + d.reading + d.hobbies > 0).length;
    const doneToday = habits.filter((h) => h.loggedToday).length;
    const atRisk = habits.filter((h) => h.streak > 0 && !h.loggedToday);

    return {
      pagesThisWeek,
      readingSessionsThisWeek,
      habitMinsThisWeek,
      activeDaysThisWeek,
      doneToday,
      atRisk,
    };
  }, [books, habits, heatmapData]);

  if (!isOwner || habits.length === 0) return null;

  async function saveStreak(habitId: string, trackingType?: string) {
    setSavingId(habitId);
    const amount = trackingType === 'duration' || !trackingType ? 30 : 1;
    await logHabitSession(habitId, amount);
    setSavingId(null);
  }

  return (
    <div className="rounded-2xl border border-brand/30 bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand" />
          <h2 className="font-display text-sm font-bold text-ink">This Week in Review</h2>
          <span className="rounded-full border border-hairline bg-obsidian px-2 py-0.5 font-mono text-[10px] text-muted tabular-nums">
            {stats.activeDaysThisWeek}/7 active days
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <a
            href="/api/owner/export"
            download
            className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-obsidian px-2.5 py-1 text-[11px] font-medium text-muted transition hover:border-brand/50 hover:text-brand"
            title="Download full PostgreSQL personal backup as JSON"
          >
            <Download className="h-3 w-3" />
            Backup JSON
          </a>
          <Link
            href="/review"
            className="inline-flex items-center gap-1 rounded-lg border border-brand/35 bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
          >
            Full Review →
          </Link>
          {compact && (
            <Link href="/habits" className="text-[11px] font-semibold text-muted hover:text-ink hover:underline">
              Habits →
            </Link>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-hairline bg-obsidian px-3 py-2.5">
          <div className="text-[10px] uppercase tracking-wider text-muted">Today&apos;s Check-Ins</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-display text-lg font-bold text-mastery tabular-nums">
              {stats.doneToday}/{habits.length}
            </span>
            <span className="text-[10px] text-muted">habits</span>
          </div>
        </div>

        <div className="rounded-xl border border-hairline bg-obsidian px-3 py-2.5">
          <div className="text-[10px] uppercase tracking-wider text-muted">7-Day Focus</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-display text-lg font-bold text-ink tabular-nums">
              {(stats.habitMinsThisWeek / 60).toFixed(1).replace(/\.0$/, '')}h
            </span>
            <span className="text-[10px] text-muted">({stats.habitMinsThisWeek}m)</span>
          </div>
        </div>

        <div className="rounded-xl border border-hairline bg-obsidian px-3 py-2.5">
          <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted">
            <BookOpen className="h-3 w-3 text-progress" />
            Pages Read (7d)
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-display text-lg font-bold text-progress tabular-nums">{stats.pagesThisWeek}p</span>
            <span className="text-[10px] text-muted">
              {stats.readingSessionsThisWeek} {stats.readingSessionsThisWeek === 1 ? 'session' : 'sessions'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-hairline bg-obsidian px-3 py-2.5">
          <div className="text-[10px] uppercase tracking-wider text-muted">Streaks at Risk</div>
          <div className="mt-1 flex items-center gap-1.5">
            {stats.atRisk.length === 0 ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-mastery">
                <CheckCircle2 className="h-3.5 w-3.5" />
                All safe today!
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-display text-lg font-bold text-rose-400 tabular-nums">
                <AlertTriangle className="h-4 w-4" />
                {stats.atRisk.length}
              </span>
            )}
          </div>
        </div>
      </div>

      {stats.atRisk.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/5 px-3 py-2.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400">
            <Flame className="h-3.5 w-3.5" />
            Save before midnight:
          </span>
          {stats.atRisk.map((h) => {
            const isQuit = h.trackingType === 'quit';
            return (
              <button
                key={h.id}
                type="button"
                disabled={savingId === h.id}
                onClick={() => saveStreak(h.id, h.trackingType)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-rose-500/35 bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:border-mastery hover:text-mastery disabled:opacity-60"
              >
                {isQuit ? <Shield className="h-3 w-3 text-mastery" /> : <Flame className="h-3 w-3 text-progress" />}
                <span>{h.name}</span>
                <span className="font-mono text-[10px] text-rose-400">({h.streak}d)</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
