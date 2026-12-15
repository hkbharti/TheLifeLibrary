'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  CalendarClock,
  Clock,
  Code2,
  Dumbbell,
  Lock,
  Pencil,
  Plus,
  Server,
  Target,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import type { HabitSessionItem, HabitTrack, HeatmapDay } from '../../lib/hub-data';
import { useHub, type NewHabitInput } from '../../components/hub-provider';

const HABIT_ACCENT_COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EC4899', '#06B6D4', '#8B5CF6'];

const DAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function HabitIcon({ icon }: { icon: HabitTrack['icon'] }) {
  if (icon === 'code-2') return <Code2 className="h-4 w-4" />;
  if (icon === 'book-open') return <BookOpen className="h-4 w-4" />;
  if (icon === 'dumbbell') return <Dumbbell className="h-4 w-4" />;
  return <Server className="h-4 w-4" />;
}

export default function HabitsPage() {
  const router = useRouter();
  const { habits, heatmapData, isOwner, logHabitSession, updateHabit, deleteHabit, setAdminModal, showToast } = useHub();
  const [filter, setFilter] = useState<'All' | 'DSA' | 'Reading' | 'Hobbies'>('All');
  const [hoveredDay, setHoveredDay] = useState<HeatmapDay | null>(null);
  const [editingHabit, setEditingHabit] = useState<HabitTrack | null>(null);
  const [form, setForm] = useState<NewHabitInput>({
    name: '',
    category: 'DSA',
    weeklyTargetMins: 180,
    accentColor: '#6366F1',
    icon: 'code-2',
  });
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Session History & Backdate Modal state
  const [sessionsHabit, setSessionsHabit] = useState<HabitTrack | null>(null);
  const [sessionsList, setSessionsList] = useState<HabitSessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [backdateDate, setBackdateDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [backdateMins, setBackdateMins] = useState(30);
  const [backdateNote, setBackdateNote] = useState('');
  const [savingSession, setSavingSession] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null);
  const [editSessDate, setEditSessDate] = useState('');
  const [editSessMins, setEditSessMins] = useState(30);
  const [editSessNote, setEditSessNote] = useState('');

  async function openSessionsModal(h: HabitTrack) {
    if (!h.dbId) return;
    setSessionsHabit(h);
    setEditingSessionId(null);
    setBackdateDate(new Date().toISOString().slice(0, 10));
    setBackdateMins(30);
    setBackdateNote('');
    setLoadingSessions(true);
    try {
      const res = await fetch(`/api/owner/habits/${h.dbId}/sessions`);
      if (res.ok) {
        const data = (await res.json()) as HabitSessionItem[];
        setSessionsList(Array.isArray(data) ? data : []);
      }
    } finally {
      setLoadingSessions(false);
    }
  }

  async function handleBackdateLog(e: React.FormEvent) {
    e.preventDefault();
    if (!sessionsHabit?.dbId) return;
    setSavingSession(true);
    try {
      const res = await fetch(`/api/owner/habits/${sessionsHabit.dbId}/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionDate: backdateDate,
          minutes: Math.max(1, backdateMins || 30),
          note: backdateNote.trim(),
        }),
      });
      if (!res.ok) {
        showToast(`Failed to log session (${res.status})`);
        return;
      }
      setBackdateNote('');
      showToast(`Logged ${backdateMins}m on ${backdateDate}`);
      router.refresh();
      await openSessionsModal(sessionsHabit);
    } finally {
      setSavingSession(false);
    }
  }

  async function handleUpdateSession(sessionId: number) {
    if (!sessionsHabit?.dbId) return;
    setSavingSession(true);
    try {
      const res = await fetch(`/api/owner/habits/${sessionsHabit.dbId}/sessions/${sessionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionDate: editSessDate,
          minutes: Math.max(1, editSessMins || 30),
          note: editSessNote.trim(),
        }),
      });
      if (!res.ok) {
        showToast('Failed to update session');
        return;
      }
      setEditingSessionId(null);
      showToast('Updated session & recomputed streaks');
      router.refresh();
      await openSessionsModal(sessionsHabit);
    } finally {
      setSavingSession(false);
    }
  }

  async function handleDeleteSession(sessionId: number) {
    if (!sessionsHabit?.dbId) return;
    const res = await fetch(`/api/owner/habits/${sessionsHabit.dbId}/sessions/${sessionId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      showToast('Failed to delete session');
      return;
    }
    setSessionsList((prev) => prev.filter((s) => s.id !== sessionId));
    showToast('Deleted session & recomputed streaks');
    router.refresh();
  }

  useEffect(() => {
    if (!editingHabit) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setEditingHabit(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [editingHabit, saving]);

  function openEditHabit(h: HabitTrack) {
    setEditingHabit(h);
    setForm({
      name: h.name,
      category: h.category,
      weeklyTargetMins: h.weeklyTargetMins,
      accentColor: h.accentColor,
      icon: h.icon,
    });
  }

  async function handleSaveHabit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingHabit || !form.name.trim()) return;
    setSaving(true);
    const ok = await updateHabit(editingHabit, {
      ...form,
      name: form.name.trim(),
      category: form.category.trim() || 'DSA',
      weeklyTargetMins: Math.max(15, form.weeklyTargetMins || 180),
    });
    setSaving(false);
    if (ok) setEditingHabit(null);
  }

  const maxStreak = habits.length > 0 ? Math.max(...habits.map((h) => h.streak)) : 0;
  const longestStreak = habits.length > 0 ? Math.max(...habits.map((h) => h.longestStreak ?? h.streak)) : 0;
  const totalHours = useMemo(() => {
    const mins = heatmapData.reduce((acc, d) => acc + d.dsa + d.reading + d.hobbies, 0);
    return (mins / 60).toFixed(1).replace(/\.0$/, '');
  }, [heatmapData]);

  const weeklyTrend = useMemo(() => {
    const target = habits.reduce((acc, h) => acc + h.weeklyTargetMins, 0);
    const total = heatmapData.length;
    const weeks: { label: string; mins: number; pct: number; range: string }[] = [];
    for (let w = 3; w >= 0; w--) {
      const endIdx = total - w * 7;
      const startIdx = Math.max(0, endIdx - 7);
      const slice = heatmapData.slice(startIdx, endIdx);
      const mins = slice.reduce((acc, d) => acc + d.dsa + d.reading + d.hobbies, 0);
      const label = w === 0 ? 'This Week' : `${w}w ago`;
      const range = slice.length > 0 ? `${slice[0].date.slice(5)} → ${slice[slice.length - 1].date.slice(5)}` : '';
      weeks.push({
        label,
        mins,
        pct: target > 0 ? Math.min(100, Math.round((mins / target) * 100)) : 0,
        range,
      });
    }
    return weeks;
  }, [heatmapData, habits]);

  const monthLabels = useMemo(() => {
    const labels: { label: string; col: number }[] = [];
    let lastMonth = -1;
    for (let col = 0; col < 52; col++) {
      const day = heatmapData[col * 7];
      if (!day) continue;
      const monthIdx = Number(day.date.slice(5, 7)) - 1;
      if (monthIdx >= 0 && monthIdx < 12 && monthIdx !== lastMonth) {
        labels.push({ label: MONTH_NAMES[monthIdx], col });
        lastMonth = monthIdx;
      }
    }
    return labels;
  }, [heatmapData]);

  const { actualWeekly, targetWeekly, weeklyPct } = useMemo(() => {
    const actual = habits.reduce((acc, h) => acc + h.weeklyActualMins, 0);
    const target = habits.reduce((acc, h) => acc + h.weeklyTargetMins, 0);
    return {
      actualWeekly: actual,
      targetWeekly: target,
      weeklyPct: target > 0 ? Math.min(100, Math.round((actual / target) * 100)) : 0,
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
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold text-mastery tabular-nums">{maxStreak} Days</span>
            <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 text-[11px] font-semibold text-muted tabular-nums">
              Longest: {longestStreak}d
            </span>
          </div>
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

      {/* 4-Week Weekly Review & Goal Completion Trends */}
      <div className="rounded-2xl border border-hairline bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand" />
            <h2 className="font-display text-sm font-bold text-ink">4-Week Goal Completion Trend</h2>
          </div>
          <span className="text-[11px] text-muted tabular-nums">
            Weekly target across {habits.length} tracks: {targetWeekly} mins
          </span>
        </div>
        <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {weeklyTrend.map((wk) => (
            <div key={wk.label} className="rounded-xl border border-hairline bg-obsidian p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-ink">{wk.label}</span>
                <span className="font-mono font-semibold text-mastery tabular-nums">{wk.pct}%</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full rounded-full bg-brand transition-all duration-300"
                  style={{ width: `${wk.pct}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted tabular-nums">
                <span>{wk.mins}m logged</span>
                <span>{wk.range}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 52-Week SVG Contribution Heatmap Card */}
      <div className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-lg font-bold text-ink">52-Week Contribution &amp; Consistency Heatmap</h1>
              <span className="rounded-md border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10px] font-semibold text-mastery">
                PostgreSQL Live
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              {isOwner
                ? 'Filter activity domains or click "+ Log 30m Session" below to update today’s cell & streaks in real time.'
                : 'Visual consistency proof across algorithmic practice, reading, and personal discipline (personal daily logs hidden in Recruiter View).'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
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
            {isOwner && (
              <button
                type="button"
                onClick={() => setAdminModal('habit')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-mastery px-3 py-1.5 text-xs font-semibold text-obsidian transition hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Habit
              </button>
            )}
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
              {monthLabels.map(({ label, col }) => {
                const x = offsetX + col * (cellSize + gap);
                if (x >= 740) return null;
                return (
                  <text key={`${label}-${col}`} x={x} y={10} fill="var(--t-muted)" fontSize={9}>
                    {label}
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

                  <div className="flex flex-col items-end gap-1">
                    <span className="inline-flex items-center gap-1 rounded-full border border-mastery/30 bg-mastery/10 px-2.5 py-0.5 text-[11px] font-semibold text-mastery tabular-nums">
                      🔥 {h.streak}d streak
                    </span>
                    <span className="text-[10px] text-muted tabular-nums">
                      Longest: {h.longestStreak ?? h.streak}d
                    </span>
                  </div>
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
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => logHabitSession(h.id, 30)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-brand/40 bg-brand/15 px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Log 30m Session
                    </button>
                    {h.dbId && (
                      <button
                        type="button"
                        onClick={() => openSessionsModal(h)}
                        className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-xs font-medium text-muted transition hover:border-mastery/60 hover:text-mastery"
                        title="View, edit, or backdate sessions"
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        Sessions
                      </button>
                    )}
                    {h.dbId && (
                      <button
                        type="button"
                        onClick={() => openEditHabit(h)}
                        className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-brand/60 hover:text-brand"
                        title={`Edit ${h.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    )}
                    {h.dbId &&
                      (confirmDeleteId === h.dbId ? (
                        <div className="flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1">
                          <span className="text-[11px] font-medium text-rose-400">Delete?</span>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              deleteHabit(h);
                            }}
                            className="rounded bg-rose-500 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-600"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded px-1.5 py-0.5 text-[11px] text-muted hover:text-ink"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(h.dbId!)}
                          className="rounded-lg border border-hairline bg-obsidian p-1.5 text-muted transition hover:border-rose-500/50 hover:text-rose-400"
                          title={`Remove ${h.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ))}
                  </div>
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

      {/* EDIT HABIT MODAL (PORTALED TO VIEWPORT BODY) */}
      {editingHabit && isOwner && typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget && !saving) setEditingHabit(null);
            }}
          >
            <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal animate-view">
              <div className="flex shrink-0 items-center justify-between border-b border-hairline px-6 py-4">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">Edit Habit Track</h2>
                  <p className="text-xs text-muted">
                    Persisted to PostgreSQL via <code className="font-mono">/api/owner/habits/{editingHabit.dbId}</code>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setEditingHabit(null)}
                  className="rounded-lg p-1.5 text-muted hover:bg-obsidian hover:text-ink"
                  aria-label="Close edit habit modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveHabit} className="space-y-4 overflow-y-auto p-6">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Habit Name *</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Category</label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    >
                      {['DSA', 'Reading', 'Hobbies', 'Backend & Java', 'System Design', 'Fitness'].map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Weekly Target (mins)</label>
                    <input
                      type="number"
                      min={15}
                      step={15}
                      value={form.weeklyTargetMins}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, weeklyTargetMins: Math.max(15, Number(e.target.value) || 15) }))
                      }
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink tabular-nums focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Icon</label>
                    <select
                      value={form.icon}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, icon: e.target.value as HabitTrack['icon'] }))
                      }
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    >
                      <option value="code-2">Code (DSA / Dev)</option>
                      <option value="book-open">Book (Reading / Study)</option>
                      <option value="server">Server (Backend / Infra)</option>
                      <option value="dumbbell">Dumbbell (Fitness / Health)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Accent Color</label>
                    <div className="flex items-center gap-1.5 pt-1">
                      {HABIT_ACCENT_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, accentColor: color }))}
                          className={`h-6 w-6 rounded-full border-2 transition ${
                            form.accentColor.toLowerCase() === color.toLowerCase()
                              ? 'scale-110 border-white'
                              : 'border-transparent opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: color }}
                          aria-label={`Select color ${color}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-hairline pt-4">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setEditingHabit(null)}
                    className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* HABIT SESSION HISTORY & BACKDATE MODAL */}
      {sessionsHabit && isOwner && typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget && !savingSession) setSessionsHabit(null);
            }}
          >
            <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal animate-view">
              <div className="flex shrink-0 items-center justify-between border-b border-hairline px-6 py-4">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">
                    {sessionsHabit.name} — Session History &amp; Backdate
                  </h2>
                  <p className="text-xs text-muted">
                    Log a past session, correct minutes/dates, or remove an entry — streaks recompute automatically.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={savingSession}
                  onClick={() => setSessionsHabit(null)}
                  className="rounded-lg p-1.5 text-muted hover:bg-obsidian hover:text-ink"
                  aria-label="Close session history modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4 overflow-y-auto p-6">
                <form
                  onSubmit={handleBackdateLog}
                  className="grid grid-cols-2 gap-2.5 rounded-xl border border-hairline bg-obsidian p-3.5 sm:grid-cols-12"
                >
                  <div className="col-span-2 sm:col-span-3">
                    <label className="mb-1 block text-[10px] font-medium text-muted">Date</label>
                    <input
                      type="date"
                      required
                      value={backdateDate}
                      onChange={(e) => setBackdateDate(e.target.value)}
                      className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div className="col-span-1 sm:col-span-2">
                    <label className="mb-1 block text-[10px] font-medium text-muted">Minutes</label>
                    <input
                      type="number"
                      min={1}
                      max={600}
                      required
                      value={backdateMins}
                      onChange={(e) => setBackdateMins(Number(e.target.value) || 30)}
                      className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink tabular-nums focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div className="col-span-1 sm:col-span-5">
                    <label className="mb-1 block text-[10px] font-medium text-muted">Note (optional)</label>
                    <input
                      type="text"
                      value={backdateNote}
                      onChange={(e) => setBackdateNote(e.target.value)}
                      placeholder="What did you practice?"
                      className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div className="col-span-2 flex items-end sm:col-span-2">
                    <button
                      type="submit"
                      disabled={savingSession}
                      className="w-full rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white disabled:opacity-60"
                    >
                      {savingSession ? 'Saving...' : '+ Log'}
                    </button>
                  </div>
                </form>

                {loadingSessions ? (
                  <p className="py-6 text-center text-xs text-muted">Loading logged sessions...</p>
                ) : sessionsList.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted">
                    No dated sessions logged yet. Use the form above to log today or backdate a past session.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {sessionsList.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-xl border border-hairline bg-obsidian p-3 text-xs"
                      >
                        {editingSessionId === s.id ? (
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-12">
                            <input
                              type="date"
                              value={editSessDate}
                              onChange={(e) => setEditSessDate(e.target.value)}
                              className="col-span-2 rounded-lg border border-hairline bg-surface px-2 py-1 text-xs text-ink sm:col-span-3"
                            />
                            <input
                              type="number"
                              min={1}
                              max={600}
                              value={editSessMins}
                              onChange={(e) => setEditSessMins(Number(e.target.value) || 30)}
                              className="col-span-1 rounded-lg border border-hairline bg-surface px-2 py-1 text-xs text-ink sm:col-span-2"
                            />
                            <input
                              type="text"
                              value={editSessNote}
                              onChange={(e) => setEditSessNote(e.target.value)}
                              className="col-span-1 rounded-lg border border-hairline bg-surface px-2 py-1 text-xs text-ink sm:col-span-4"
                            />
                            <div className="col-span-2 flex items-center justify-end gap-1 sm:col-span-3">
                              <button
                                type="button"
                                disabled={savingSession}
                                onClick={() => handleUpdateSession(s.id)}
                                className="rounded-md bg-brand px-2.5 py-1 text-[11px] font-semibold text-brandInk"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingSessionId(null)}
                                className="rounded-md border border-hairline px-2 py-1 text-[11px] text-muted"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="font-mono font-semibold text-brand">{s.sessionDate}</span>
                              <span className="mx-1.5 text-muted">•</span>
                              <span className="font-semibold text-mastery tabular-nums">{s.minutes} mins</span>
                              {s.note && <span className="ml-2 text-muted">— {s.note}</span>}
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingSessionId(s.id);
                                  setEditSessDate(s.sessionDate);
                                  setEditSessMins(s.minutes);
                                  setEditSessNote(s.note);
                                }}
                                className="rounded border border-hairline bg-surface p-1 text-muted hover:border-brand/50 hover:text-brand"
                                title="Edit or backdate session"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSession(s.id)}
                                className="rounded border border-hairline bg-surface p-1 text-muted hover:border-rose-500/50 hover:text-rose-400"
                                title="Delete session"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
