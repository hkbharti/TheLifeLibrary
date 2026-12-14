'use client';

import { useMemo, useState } from 'react';
import {
  BookOpen,
  Clock,
  Code2,
  Dumbbell,
  Lock,
  Plus,
  Server,
  Target,
} from 'lucide-react';
import type { HabitTrack, HeatmapDay } from '../../lib/hub-data';
import { useHub } from '../../components/hub-provider';

const DAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'];
const MONTHS = ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];

function HabitIcon({ icon }: { icon: HabitTrack['icon'] }) {
  if (icon === 'code-2') return <Code2 className="h-4 w-4" />;
  if (icon === 'book-open') return <BookOpen className="h-4 w-4" />;
  if (icon === 'dumbbell') return <Dumbbell className="h-4 w-4" />;
  return <Server className="h-4 w-4" />;
}

export default function HabitsPage() {
  const { habits, heatmapData, isOwner, logHabitSession } = useHub();
  const [filter, setFilter] = useState<'All' | 'DSA' | 'Reading' | 'Hobbies'>('All');
  const [hoveredDay, setHoveredDay] = useState<HeatmapDay | null>(null);

  const maxStreak = Math.max(...habits.map((h) => h.streak));
  const totalHours = useMemo(() => {
    const mins = heatmapData.reduce((acc, d) => acc + d.dsa + d.reading + d.hobbies, 0);
    return Math.round(mins / 60);
  }, [heatmapData]);

  const { actualWeekly, targetWeekly, weeklyPct } = useMemo(() => {
    const actual = habits.reduce((acc, h) => acc + h.weeklyActualMins, 0);
    const target = habits.reduce((acc, h) => acc + h.weeklyTargetMins, 0);
    return {
      actualWeekly: actual,
      targetWeekly: target,
      weeklyPct: Math.min(100, Math.round((actual / target) * 100)),
    };
  }, [habits]);

  const cellSize = 11;
  const gap = 3;
  const offsetX = 28;
  const offsetY = 18;

  return (
    <section className="animate-view space-y-5">
      {/* Streak KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-muted">Current Streak</span>
            <span className="text-base">🔥</span>
          </div>
          <div className="mt-2 text-3xl font-bold text-mastery tabular-nums">{maxStreak} Days</div>
          <p className="mt-1 text-xs text-muted">Consecutive days with logged deep-work or coding sessions</p>
        </div>

        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-muted">Total Deep-Work Hours</span>
            <Clock className="h-4 w-4 text-brand" />
          </div>
          <div className="mt-2 text-3xl font-bold text-ink tabular-nums">{totalHours} hrs</div>
          <p className="mt-1 text-xs text-muted">Rolling 52-week cumulative focus telemetry</p>
        </div>

        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-muted">Weekly Target %</span>
            <Target className="h-4 w-4 text-progress" />
          </div>
          <div className="mt-2 text-3xl font-bold text-progress tabular-nums">{weeklyPct}%</div>
          <p className="mt-1 text-xs text-muted">
            {actualWeekly} / {targetWeekly} weekly target minutes completed
          </p>
        </div>
      </div>

      {/* 52-Week SVG Contribution Heatmap Card */}
      <div className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-lg font-bold text-ink">52-Week Contribution &amp; Consistency Heatmap</h1>
            <p className="mt-0.5 text-xs text-muted">
              {isOwner
                ? 'Filter activity domains or click "+ Log 30m Session" below to update today’s cell & streaks in real time.'
                : 'Visual consistency proof across algorithmic practice, reading, and personal discipline (personal daily logs hidden in Recruiter View).'}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['All', 'All Activity'],
                ['DSA', 'DSA Solved'],
                ['Reading', 'Pages Read'],
                ['Hobbies', 'Workouts & Hobbies'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  filter === key
                    ? 'bg-brand text-brandInk font-semibold'
                    : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative mt-5 overflow-x-auto pb-2">
          <div className="min-w-[720px]">
            <svg viewBox="0 0 760 124" className="w-full select-none" role="img" aria-label="52-week consistency heatmap">
              {DAY_LABELS.map((lbl, idx) =>
                lbl ? (
                  <text
                    key={lbl}
                    x={0}
                    y={offsetY + idx * (cellSize + gap) + 9}
                    fill="var(--t-muted)"
                    fontSize={9}
                  >
                    {lbl}
                  </text>
                ) : null
              )}
              {MONTHS.map((m, idx) => {
                const x = offsetX + idx * 4 * (cellSize + gap);
                if (x >= 740) return null;
                return (
                  <text key={`${m}-${idx}`} x={x} y={10} fill="var(--t-muted)" fontSize={9}>
                    {m}
                  </text>
                );
              })}
              {heatmapData.map((day, idx) => {
                const col = Math.floor(idx / 7);
                const row = idx % 7;
                const x = offsetX + col * (cellSize + gap);
                const y = offsetY + row * (cellSize + gap);

                let mins = 0;
                if (filter === 'All') mins = day.dsa + day.reading + day.hobbies;
                else if (filter === 'DSA') mins = day.dsa;
                else if (filter === 'Reading') mins = day.reading;
                else mins = day.hobbies;

                let fill = 'var(--t-obsidian)';
                if (mins > 0 && mins <= 35) fill = 'rgba(99, 102, 241, 0.32)';
                else if (mins > 35 && mins <= 75) fill = 'rgba(99, 102, 241, 0.62)';
                else if (mins > 75 && mins <= 115) fill = '#6366F1';
                else if (mins > 115) fill = '#10B981';

                return (
                  <rect
                    key={day.date}
                    x={x}
                    y={y}
                    width={cellSize}
                    height={cellSize}
                    rx={2.5}
                    fill={fill}
                    stroke="var(--t-hairline)"
                    strokeWidth={0.6}
                    className="cursor-pointer transition-opacity hover:opacity-80"
                    onMouseEnter={() => setHoveredDay(day)}
                    onClick={() => setHoveredDay(day)}
                  >
                    <title>{`${day.date}: ${day.dsa + day.reading + day.hobbies} mins`}</title>
                  </rect>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3 text-xs text-muted">
          <div className="text-[11px] text-ink">
            {hoveredDay ? (
              <>
                <span className="font-semibold text-brand">{hoveredDay.date}</span> •{' '}
                <span className="font-semibold text-mastery">
                  {hoveredDay.dsa + hoveredDay.reading + hoveredDay.hobbies} mins
                </span>{' '}
                (DSA: {hoveredDay.dsa}m, Reading: {hoveredDay.reading}m, Workouts/Hobbies: {hoveredDay.hobbies}m)
              </>
            ) : (
              'Hover or tap any square to inspect session breakdown'
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <span>Less</span>
            <span className="h-3 w-3 rounded-[3px] border border-hairline bg-obsidian" />
            <span className="h-3 w-3 rounded-[3px] bg-brand/30" />
            <span className="h-3 w-3 rounded-[3px] bg-brand/60" />
            <span className="h-3 w-3 rounded-[3px] bg-brand" />
            <span className="h-3 w-3 rounded-[3px] bg-mastery" />
            <span>More</span>
          </div>
        </div>
      </div>

      {/* Habit & Hobby Tracker Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {habits.map((h) => {
          const pct = Math.min(100, Math.round((h.weeklyActualMins / h.weeklyTargetMins) * 100));
          return (
            <div
              key={h.id}
              className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-hairline bg-obsidian"
                      style={{ color: h.accentColor }}
                    >
                      <HabitIcon icon={h.icon} />
                    </div>
                    <div>
                      <h2 className="font-display text-sm font-bold text-ink">{h.name}</h2>
                      <span className="text-[10px] text-muted">Category: {h.category}</span>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-full border border-mastery/30 bg-mastery/10 px-2.5 py-0.5 text-[11px] font-semibold text-mastery tabular-nums">
                    🔥 {h.streak}d streak
                  </span>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-muted">Weekly Target Progress</span>
                    <span className="font-semibold text-ink">{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-obsidian">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: h.accentColor }}
                    />
                  </div>
                </div>

                {isOwner && (
                  <div className="mt-3 rounded-lg bg-obsidian px-3 py-2 text-[11px] text-muted">
                    <span className="font-medium text-ink">Last logged:</span> {h.lastSession}
                  </div>
                )}
              </div>

              {isOwner ? (
                <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3">
                  <span className="text-[10px] text-muted tabular-nums">
                    {h.weeklyActualMins} / {h.weeklyTargetMins} mins logged
                  </span>
                  <button
                    type="button"
                    onClick={() => logHabitSession(h.id, 30)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-brand/40 bg-brand/15 px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Log 30m Session
                  </button>
                </div>
              ) : (
                <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3 text-[10.5px] text-muted">
                  <span>Milestone Track • Active</span>
                  <span className="inline-flex items-center gap-1">
                    <Lock className="h-3 w-3" />
                    Daily Journal Private
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
