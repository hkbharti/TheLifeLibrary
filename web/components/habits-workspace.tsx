'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Brain,
  CalendarClock,
  Check,
  Clock,
  Code2,
  Dumbbell,
  Flame,
  Heart,
  Lock,
  Moon,
  Pencil,
  Plus,
  RotateCcw,
  Server,
  Shield,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { localIsoDate } from '../lib/date';
import {
  HABIT_CATEGORY_PRESETS,
  HABIT_ICON_OPTIONS,
  HABIT_MOODS,
  type HabitIconName,
  type HabitSessionItem,
  type HabitTrack,
  type HabitTrackingType,
  type HeatmapDay,
} from '../lib/hub-data';
import { useHub, type NewHabitInput } from './hub-provider';
import { WeeklyReviewCard } from './weekly-review-card';
import { ApiOutageBanner } from './api-outage-banner';
import { ModalDialog } from './modals/modal-dialog';

const HABIT_ACCENT_COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EC4899', '#06B6D4', '#8B5CF6'];

const DAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function HabitIcon({ icon }: { icon: HabitIconName }) {
  switch (icon) {
    case 'code-2':
      return <Code2 className="h-4 w-4" />;
    case 'book-open':
      return <BookOpen className="h-4 w-4" />;
    case 'dumbbell':
      return <Dumbbell className="h-4 w-4" />;
    case 'shield':
      return <Shield className="h-4 w-4" />;
    case 'heart':
      return <Heart className="h-4 w-4" />;
    case 'flame':
      return <Flame className="h-4 w-4" />;
    case 'brain':
      return <Brain className="h-4 w-4" />;
    case 'moon':
      return <Moon className="h-4 w-4" />;
    case 'sparkles':
      return <Sparkles className="h-4 w-4" />;
    default:
      return <Server className="h-4 w-4" />;
  }
}

function getMilestoneBadge(streak: number): string | null {
  if (streak >= 365) return '👑 1 Year';
  if (streak >= 90) return '🏆 90d';
  if (streak >= 30) return '🏅 30d';
  if (streak >= 14) return '⚡ 14d';
  if (streak >= 7) return '🔥 7d';
  if (streak >= 3) return '🌱 3d';
  return null;
}

function isoDateOffset(days: number): string {
  return localIsoDate(days);
}

export default function HabitsWorkspace({
  initialHabits,
  initialHeatmap,
  initialHabitsUnavailable = false,
}: {
  initialHabits?: HabitTrack[];
  initialHeatmap?: HeatmapDay[];
  initialHabitsUnavailable?: boolean;
}) {
  const router = useRouter();
  const {
    habits: ctxHabits,
    habitsUnavailable: ctxHabitsUnavailable,
    heatmapData: ctxHeatmapData,
    libraryHydrated,
    isOwner,
    logHabitSession,
    updateHabit,
    deleteHabit,
    resetHabit,
    hardResetAllHabits,
    setAdminModal,
    showToast,
  } = useHub();
  const habits = libraryHydrated ? ctxHabits : (initialHabits ?? ctxHabits);
  const heatmapData = libraryHydrated ? ctxHeatmapData : (initialHeatmap ?? ctxHeatmapData);
  const habitsUnavailable = libraryHydrated ? ctxHabitsUnavailable : initialHabitsUnavailable;
  const [filter, setFilter] = useState<'All' | 'DSA' | 'Reading' | 'Hobbies'>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [hoveredDay, setHoveredDay] = useState<HeatmapDay | null>(null);
  const [editingHabit, setEditingHabit] = useState<HabitTrack | null>(null);
  const [form, setForm] = useState<NewHabitInput>({
    name: '',
    category: 'DSA',
    trackingType: 'duration',
    unitLabel: 'mins',
    isPrivate: false,
    weeklyTargetMins: 180,
    accentColor: '#6366F1',
    icon: 'code-2',
  });
  const [editTargetStr, setEditTargetStr] = useState('180');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [quickBusyId, setQuickBusyId] = useState<string | null>(null);

  // Reset Habit Streak Modal state
  const [resettingHabit, setResettingHabit] = useState<HabitTrack | null>(null);
  const [resetMode, setResetMode] = useState<'all' | 'from_date' | 'until_date'>('all');
  const [resetCutoffDate, setResetCutoffDate] = useState(() => isoDateOffset(0));
  const [resetting, setResetting] = useState(false);

  // Hard Reset ALL Habits (Password-Protected) Modal state
  const [hardResetOpen, setHardResetOpen] = useState(false);
  const [hardResetPassword, setHardResetPassword] = useState('');
  const [hardResetDeleteTracks, setHardResetDeleteTracks] = useState(false);
  const [hardResetError, setHardResetError] = useState<string | null>(null);
  const [hardResetting, setHardResetting] = useState(false);

  // Session History & Backdate Modal state
  const [sessionsHabit, setSessionsHabit] = useState<HabitTrack | null>(null);
  const [sessionsList, setSessionsList] = useState<HabitSessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [backdateDate, setBackdateDate] = useState(() => isoDateOffset(0));
  const [backdateMinsStr, setBackdateMinsStr] = useState('30');
  const [backdateMood, setBackdateMood] = useState('');
  const [backdateStatus, setBackdateStatus] = useState<'done' | 'slip'>('done');
  const [backdateNote, setBackdateNote] = useState('');
  const [savingSession, setSavingSession] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null);
  const [editSessDate, setEditSessDate] = useState('');
  const [editSessMinsStr, setEditSessMinsStr] = useState('30');
  const [editSessMood, setEditSessMood] = useState('');
  const [editSessStatus, setEditSessStatus] = useState<'done' | 'slip'>('done');
  const [editSessNote, setEditSessNote] = useState('');

  const habitCategories = useMemo(() => {
    const uniq = Array.from(new Set(habits.map((h) => h.category).filter(Boolean)));
    return ['All', ...uniq];
  }, [habits]);

  const visibleHabits = useMemo(() => {
    if (categoryFilter === 'All') return habits;
    return habits.filter((h) => h.category === categoryFilter);
  }, [habits, categoryFilter]);

  async function openSessionsModal(h: HabitTrack) {
    if (!h.dbId) return;
    setSessionsHabit(h);
    setEditingSessionId(null);
    setBackdateDate(isoDateOffset(0));
    setBackdateMinsStr(h.trackingType === 'count' ? '1' : '30');
    setBackdateMood('');
    setBackdateStatus('done');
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
    const mode = sessionsHabit.trackingType ?? 'duration';
    const amount =
      mode === 'check' || mode === 'quit'
        ? backdateStatus === 'slip'
          ? 0
          : 1
        : Math.max(1, parseInt(backdateMinsStr, 10) || (mode === 'count' ? 1 : 30));

    setSavingSession(true);
    try {
      const res = await fetch(`/api/owner/habits/${sessionsHabit.dbId}/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionDate: backdateDate,
          minutes: amount,
          note: backdateNote.trim(),
          mood: backdateMood,
          status: mode === 'quit' ? backdateStatus : 'done',
        }),
      });
      if (!res.ok) {
        showToast(`Failed to log session (${res.status})`);
        return;
      }
      setBackdateNote('');
      setBackdateMood('');
      setBackdateStatus('done');
      showToast(`Logged entry on ${backdateDate}`);
      router.refresh();
      await openSessionsModal(sessionsHabit);
    } finally {
      setSavingSession(false);
    }
  }

  async function handleUpdateSession(sessionId: number) {
    if (!sessionsHabit?.dbId) return;
    const mode = sessionsHabit.trackingType ?? 'duration';
    const amount =
      mode === 'check' || mode === 'quit'
        ? editSessStatus === 'slip'
          ? 0
          : 1
        : Math.max(1, parseInt(editSessMinsStr, 10) || (mode === 'count' ? 1 : 30));

    setSavingSession(true);
    try {
      const res = await fetch(`/api/owner/habits/${sessionsHabit.dbId}/sessions/${sessionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionDate: editSessDate,
          minutes: amount,
          note: editSessNote.trim(),
          mood: editSessMood,
          status: mode === 'quit' ? editSessStatus : 'done',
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

  async function handleQuickCheckIn(h: HabitTrack, status: 'done' | 'slip' = 'done') {
    setQuickBusyId(h.id);
    const mode = h.trackingType ?? 'duration';
    const amount = status === 'slip' ? 0 : mode === 'duration' ? 30 : 1;
    await logHabitSession(h.id, amount, undefined, { status });
    setQuickBusyId(null);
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
    const mode: HabitTrackingType = h.trackingType ?? 'duration';
    setForm({
      name: h.name,
      category: h.category,
      trackingType: mode,
      unitLabel: h.unitLabel ?? (mode === 'duration' ? 'mins' : mode === 'count' ? 'reps' : 'days'),
      isPrivate: Boolean(h.isPrivate),
      weeklyTargetMins: h.weeklyTargetMins,
      accentColor: h.accentColor,
      icon: h.icon,
    });
    setEditTargetStr(String(h.weeklyTargetMins));
  }

  async function handleSaveHabit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingHabit || !form.name.trim()) return;
    const mode = form.trackingType ?? 'duration';
    const defaultGoal = mode === 'check' || mode === 'quit' ? 7 : mode === 'count' ? 50 : 180;
    const parsedTarget = Math.max(1, parseInt(editTargetStr, 10) || defaultGoal);
    setSaving(true);
    const ok = await updateHabit(editingHabit, {
      ...form,
      name: form.name.trim(),
      category: form.category.trim() || 'Personal',
      trackingType: mode,
      unitLabel: mode === 'duration' ? 'mins' : mode === 'count' ? form.unitLabel?.trim() || 'reps' : 'days',
      isPrivate: Boolean(form.isPrivate),
      weeklyTargetMins: mode === 'check' || mode === 'quit' ? Math.min(7, parsedTarget) : parsedTarget,
    });
    setSaving(false);
    if (ok) setEditingHabit(null);
  }

  const maxStreak = habits.length > 0 ? Math.max(...habits.map((h) => h.streak)) : 0;
  const longestStreak = habits.length > 0 ? Math.max(...habits.map((h) => h.longestStreak ?? h.streak)) : 0;
  const loggedTodayCount = habits.filter((h) => h.loggedToday).length;
  const totalHours = useMemo(() => {
    const mins = heatmapData.reduce((acc, d) => acc + d.dsa + d.reading + d.hobbies, 0);
    return (mins / 60).toFixed(1).replace(/\.0$/, '');
  }, [heatmapData]);

  const weeklyTrend = useMemo(() => {
    const durationTarget = habits
      .filter((h) => (h.trackingType ?? 'duration') === 'duration')
      .reduce((acc, h) => acc + h.weeklyTargetMins, 0);
    const nonDurationTarget = habits
      .filter((h) => (h.trackingType ?? 'duration') !== 'duration')
      .reduce((acc, h) => acc + h.weeklyTargetMins * 20, 0);
    const target = durationTarget + nonDurationTarget;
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

  const weeklyAvgPct = useMemo(() => {
    if (habits.length === 0) return 0;
    const sum = habits.reduce(
      (acc, h) => acc + Math.min(100, Math.round((h.weeklyActualMins / Math.max(1, h.weeklyTargetMins)) * 100)),
      0
    );
    return Math.round(sum / habits.length);
  }, [habits]);

  const cellSize = 11;
  const gap = 3;
  const offsetX = 28;
  const offsetY = 18;

  const sessionModalMode: HabitTrackingType = sessionsHabit?.trackingType ?? 'duration';
  const sessionModalUnit = sessionsHabit?.unitLabel ?? (sessionModalMode === 'count' ? 'reps' : 'mins');

  return (
    <section className="animate-view space-y-5">
      {habitsUnavailable && <ApiOutageBanner section="Habits" />}
      {/* THIS WEEK IN REVIEW + STREAKS AT RISK (OWNER ONLY) */}
      <WeeklyReviewCard />

      {/* TODAY'S 1-TAP QUICK CHECK-IN BAR (OWNER ONLY) */}
      {isOwner && habits.length > 0 && (
        <div className="rounded-2xl border border-mastery/30 bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-bold text-ink">⚡ Today&apos;s 1-Tap Check-In</h2>
                <span className="rounded-full border border-mastery/30 bg-mastery/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-mastery tabular-nums">
                  {loggedTodayCount} / {habits.length} done today
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-muted">
                Tap any habit below to log today in 1 second — or click &ldquo;+ Add / Log&rdquo; for notes, moods &amp; backdating.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAdminModal('habit')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-mastery px-3 py-1.5 text-xs font-semibold text-obsidian transition hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" />
                Add / Custom Log
              </button>
              <button
                type="button"
                onClick={() => {
                  setHardResetPassword('');
                  setHardResetDeleteTracks(false);
                  setHardResetError(null);
                  setHardResetOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500 hover:text-white"
                title="Password-protected Hard Reset of all habit records"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Hard Reset All
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {habits.map((h) => {
              const mode = h.trackingType ?? 'duration';
              const unit = h.unitLabel ?? (mode === 'count' ? 'reps' : 'mins');
              const done = Boolean(h.loggedToday);
              const busy = quickBusyId === h.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  disabled={busy}
                  onClick={() => handleQuickCheckIn(h, 'done')}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                    done
                      ? 'border-mastery/50 bg-mastery/15 text-mastery hover:bg-mastery/25'
                      : 'border-hairline bg-obsidian text-ink hover:border-brand/60 hover:text-brand'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-md ${
                      done ? 'bg-mastery text-obsidian' : 'bg-surface text-muted'
                    }`}
                  >
                    {done ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                  </span>
                  <span className="max-w-[180px] truncate">{h.name}</span>
                  {h.isPrivate && <Lock className="h-3 w-3 text-muted" />}
                  <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted">
                    {mode === 'quit'
                      ? done
                        ? 'Clean ✓'
                        : 'Clean 🛡️'
                      : mode === 'check'
                        ? done
                          ? 'Done ✓'
                          : 'Check ✓'
                        : mode === 'count'
                          ? `+1 ${unit}`
                          : '+30m'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Streak KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-muted">Current Best Streak</span>
            <span className="text-base">🔥</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold text-mastery tabular-nums">{maxStreak} Days</span>
            <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 text-[11px] font-semibold text-muted tabular-nums">
              Longest: {longestStreak}d
            </span>
          </div>
          <p className="mt-1 text-xs text-muted">Consecutive days across your active habit &amp; clean tracks</p>
        </div>

        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-muted">Total Focus Volume</span>
            <Clock className="h-4 w-4 text-brand" />
          </div>
          <div className="mt-2 text-3xl font-bold text-ink tabular-nums">{totalHours} hrs</div>
          <p className="mt-1 text-xs text-muted">Rolling 52-week cumulative focus &amp; consistency telemetry</p>
        </div>

        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-muted">Avg Weekly Goal %</span>
            <Target className="h-4 w-4 text-progress" />
          </div>
          <div className="mt-2 text-3xl font-bold text-progress tabular-nums">{weeklyAvgPct}%</div>
          <p className="mt-1 text-xs text-muted">
            Across {habits.length} active {habits.length === 1 ? 'track' : 'tracks'} this week
          </p>
        </div>
      </div>

      {/* 4-Week Weekly Review & Goal Completion Trends */}
      <div className="rounded-2xl border border-hairline bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand" />
            <h2 className="font-display text-sm font-bold text-ink">4-Week Consistency Trend</h2>
          </div>
          <span className="text-[11px] text-muted tabular-nums">
            Rolling 7-day cadence across {habits.length} tracks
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
                <span>{wk.mins}m equiv.</span>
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
                ? 'Includes your private tracks in Owner Mode (hidden automatically from public visitors).'
                : 'Visual consistency proof across algorithmic practice, reading, and personal discipline.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['All', 'All Activity'],
                ['DSA', 'Engineering & DSA'],
                ['Reading', 'Reading'],
                ['Hobbies', 'Fitness, Health & Life'],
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
                (DSA/Dev: {hoveredDay.dsa}m, Reading: {hoveredDay.reading}m, Fitness/Health/Life: {hoveredDay.hobbies}m)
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

      {/* Dynamic Category Filter Pills */}
      {habitCategories.length > 2 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {habitCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                  categoryFilter === cat
                    ? 'bg-brand text-brandInk font-semibold'
                    : 'border border-hairline bg-surface text-muted hover:text-ink'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-muted">
            Showing {visibleHabits.length} of {habits.length} habits
          </span>
        </div>
      )}

      {/* Habit & Hobby Tracker Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visibleHabits.map((h) => {
          const mode: HabitTrackingType = h.trackingType ?? 'duration';
          const unit = h.unitLabel ?? (mode === 'count' ? 'reps' : mode === 'duration' ? 'mins' : 'days');
          const pct = Math.min(100, Math.round((h.weeklyActualMins / Math.max(1, h.weeklyTargetMins)) * 100));
          const milestone = getMilestoneBadge(h.streak);

          return (
            <div
              key={h.id}
              className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-hairline bg-obsidian"
                      style={{ color: h.accentColor }}
                    >
                      <HabitIcon icon={h.icon} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="font-display text-sm font-bold leading-snug text-ink">{h.name}</h2>
                        {h.isPrivate && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-obsidian px-1.5 py-0.5 text-[9.5px] font-semibold text-muted">
                            <Lock className="h-2.5 w-2.5" />
                            Private
                          </span>
                        )}
                      </div>
                      <span className="block truncate text-[10.5px] text-muted">
                        {h.category} •{' '}
                        {mode === 'quit'
                          ? 'Quit / Clean Streak'
                          : mode === 'check'
                            ? 'Daily Check-In'
                            : mode === 'count'
                              ? `Count (${unit})`
                              : 'Time (mins)'}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <div className="flex items-center gap-1">
                      {milestone && (
                        <span className="whitespace-nowrap rounded-full border border-progress/30 bg-progress/10 px-2 py-0.5 text-[10px] font-semibold text-progress">
                          {milestone}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-mastery/30 bg-mastery/10 px-2.5 py-0.5 text-[11px] font-semibold text-mastery tabular-nums">
                        {mode === 'quit' ? `🛡️ ${h.streak}d clean` : `🔥 ${h.streak}d streak`}
                      </span>
                    </div>
                    <span className="whitespace-nowrap text-[10px] text-muted tabular-nums">
                      Longest: {h.longestStreak ?? h.streak}d
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-muted">
                      {mode === 'quit' ? 'Weekly Clean Days' : 'Weekly Goal Progress'}
                    </span>
                    <span className="font-semibold text-ink">{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-obsidian">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: h.accentColor }}
                    />
                  </div>
                </div>

                {isOwner && h.lastSession && (
                  <div className="mt-3 rounded-lg bg-obsidian px-3 py-2 text-[11px] text-muted">
                    <span className="font-medium text-ink">Latest note:</span> {h.lastSession}
                  </div>
                )}
              </div>

              {isOwner ? (
                <div className="mt-4 flex flex-col gap-2.5 border-t border-hairline pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="whitespace-nowrap text-[11px] font-medium text-muted tabular-nums">
                    {h.weeklyActualMins} / {h.weeklyTargetMins} {unit} this week
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {mode === 'quit' ? (
                      <>
                        <button
                          type="button"
                          disabled={quickBusyId === h.id}
                          onClick={() => handleQuickCheckIn(h, 'done')}
                          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                            h.loggedToday
                              ? 'border-mastery/50 bg-mastery/15 text-mastery'
                              : 'border-mastery/40 bg-mastery text-obsidian hover:opacity-90'
                          }`}
                        >
                          <Shield className="h-3.5 w-3.5" />
                          {h.loggedToday ? 'Clean Today ✓' : 'Stayed Clean ✓'}
                        </button>
                        <button
                          type="button"
                          disabled={quickBusyId === h.id}
                          onClick={() => handleQuickCheckIn(h, 'slip')}
                          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-400 transition hover:bg-rose-500/20"
                          title="Record a slip today (resets current streak, preserves longest)"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Slip
                        </button>
                      </>
                    ) : mode === 'check' ? (
                      <button
                        type="button"
                        disabled={quickBusyId === h.id}
                        onClick={() => handleQuickCheckIn(h, 'done')}
                        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          h.loggedToday
                            ? 'border-mastery/50 bg-mastery/15 text-mastery'
                            : 'border-brand/40 bg-brand/15 text-brand hover:bg-brand hover:text-brandInk'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        {h.loggedToday ? 'Done Today ✓' : 'Done Today'}
                      </button>
                    ) : mode === 'count' ? (
                      <button
                        type="button"
                        disabled={quickBusyId === h.id}
                        onClick={() => handleQuickCheckIn(h, 'done')}
                        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-brand/40 bg-brand/15 px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        +1 {unit}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={quickBusyId === h.id}
                        onClick={() => handleQuickCheckIn(h, 'done')}
                        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-brand/40 bg-brand/15 px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        +30m
                      </button>
                    )}

                    {h.dbId && (
                      <button
                        type="button"
                        onClick={() => openSessionsModal(h)}
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-xs font-medium text-muted transition hover:border-mastery/60 hover:text-mastery"
                        title="View, edit, or backdate logs"
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        Logs
                      </button>
                    )}
                    {h.dbId && (
                      <button
                        type="button"
                        onClick={() => openEditHabit(h)}
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-brand/60 hover:text-brand"
                        title={`Edit ${h.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    )}
                    {h.dbId && (
                      <button
                        type="button"
                        onClick={() => {
                          setResettingHabit(h);
                          setResetMode('all');
                          setResetCutoffDate(isoDateOffset(0));
                        }}
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-xs font-medium text-muted transition hover:border-progress/60 hover:text-progress"
                        title={`Reset streak or clear history for ${h.name}`}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset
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
      {isOwner && typeof document !== 'undefined' &&
        createPortal(
          <ModalDialog
            open={Boolean(editingHabit)}
            onClose={() => setEditingHabit(null)}
            canClose={!saving}
            labelledBy="edit-habit-modal-title"
            panelClassName="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal animate-view"
          >
            {editingHabit && (
              <>
                <div className="flex shrink-0 items-center justify-between border-b border-hairline px-6 py-4">
                  <div>
                    <h2 id="edit-habit-modal-title" className="font-display text-base font-bold text-ink">
                      Edit Habit Track
                    </h2>
                  <p className="text-xs text-muted">Customize tracking mode, category, target &amp; privacy</p>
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

                <div>
                  <label className="mb-1.5 block text-[11px] font-medium text-muted">Tracking Style</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ['duration', '⏱️ Time (mins)'],
                        ['check', '✅ Daily Check-In'],
                        ['quit', '🛡️ Quit / Clean Streak'],
                        ['count', '🔢 Count / Reps'],
                      ] as const
                    ).map(([type, label]) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            trackingType: type,
                            unitLabel: type === 'duration' ? 'mins' : type === 'count' ? prev.unitLabel || 'reps' : 'days',
                          }));
                          if (type === 'check' || type === 'quit') setEditTargetStr('7');
                        }}
                        className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition ${
                          (form.trackingType ?? 'duration') === type
                            ? 'border-mastery bg-mastery/10 text-ink'
                            : 'border-hairline bg-obsidian text-muted hover:text-ink'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Category (pick or type custom)</label>
                  <div className="mb-1.5 flex flex-wrap gap-1">
                    {HABIT_CATEGORY_PRESETS.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, category: cat }))}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                          form.category === cat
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
                    value={form.category}
                    onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      {form.trackingType === 'check' || form.trackingType === 'quit'
                        ? 'Weekly Goal (1–7 days)'
                        : form.trackingType === 'count'
                          ? `Weekly Goal (${form.unitLabel || 'reps'})`
                          : 'Weekly Target (mins)'}
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={form.trackingType === 'check' || form.trackingType === 'quit' ? 7 : 10000}
                      value={editTargetStr}
                      onChange={(e) => setEditTargetStr(e.target.value)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink tabular-nums focus:border-brand focus:outline-none"
                    />
                  </div>
                  {form.trackingType === 'count' ? (
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">Unit Label</label>
                      <input
                        type="text"
                        value={form.unitLabel ?? 'reps'}
                        onChange={(e) => setForm((prev) => ({ ...prev, unitLabel: e.target.value }))}
                        placeholder="reps, glasses, km..."
                        className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">Icon</label>
                      <select
                        value={form.icon}
                        onChange={(e) => setForm((prev) => ({ ...prev, icon: e.target.value as HabitIconName }))}
                        className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      >
                        {HABIT_ICON_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {form.trackingType === 'count' && (
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Icon</label>
                    <select
                      value={form.icon}
                      onChange={(e) => setForm((prev) => ({ ...prev, icon: e.target.value as HabitIconName }))}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    >
                      {HABIT_ICON_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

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

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-hairline bg-obsidian px-3.5 py-2.5">
                  <div>
                    <div className="text-xs font-semibold text-ink">🔒 Private (Owner-Only)</div>
                    <div className="text-[10px] text-muted">Hide this track from public visitors &amp; public heatmap</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(form.isPrivate)}
                    onChange={(e) => setForm((prev) => ({ ...prev, isPrivate: e.target.checked }))}
                    className="h-4 w-4 accent-brand"
                  />
                </label>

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
              </>
            )}
          </ModalDialog>,
          document.body
        )}

      {/* HABIT SESSION HISTORY & BACKDATE MODAL */}
      {isOwner && typeof document !== 'undefined' &&
        createPortal(
          <ModalDialog
            open={Boolean(sessionsHabit)}
            onClose={() => setSessionsHabit(null)}
            canClose={!savingSession}
            labelledBy="habit-sessions-modal-title"
            panelClassName="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal animate-view"
          >
            {sessionsHabit && (
              <>
                <div className="flex shrink-0 items-center justify-between border-b border-hairline px-6 py-4">
                  <div>
                    <h2 id="habit-sessions-modal-title" className="font-display text-base font-bold text-ink">
                      {sessionsHabit.name} — Logs &amp; Backdate
                    </h2>
                  <p className="text-xs text-muted">
                    Log any past date, correct entries, or remove a log — streaks recompute automatically.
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
                  className="space-y-3 rounded-xl border border-hairline bg-obsidian p-3.5"
                >
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-12">
                    <div className="col-span-2 sm:col-span-4">
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-[10px] font-medium text-muted">Date</label>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => setBackdateDate(isoDateOffset(0))}
                            className="rounded bg-surface px-1.5 py-0.5 text-[9.5px] text-muted hover:text-brand"
                          >
                            Today
                          </button>
                          <button
                            type="button"
                            onClick={() => setBackdateDate(isoDateOffset(-1))}
                            className="rounded bg-surface px-1.5 py-0.5 text-[9.5px] text-muted hover:text-brand"
                          >
                            Yest.
                          </button>
                        </div>
                      </div>
                      <input
                        type="date"
                        required
                        value={backdateDate}
                        onChange={(e) => setBackdateDate(e.target.value)}
                        className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>

                    {sessionModalMode === 'quit' ? (
                      <div className="col-span-2 sm:col-span-3">
                        <label className="mb-1 block text-[10px] font-medium text-muted">Status</label>
                        <select
                          value={backdateStatus}
                          onChange={(e) => setBackdateStatus(e.target.value as 'done' | 'slip')}
                          className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                        >
                          <option value="done">🛡️ Stayed Clean</option>
                          <option value="slip">↻ Slip</option>
                        </select>
                      </div>
                    ) : sessionModalMode === 'check' ? null : (
                      <div className="col-span-2 sm:col-span-3">
                        <label className="mb-1 block text-[10px] font-medium text-muted">
                          {sessionModalMode === 'count' ? `Amount (${sessionModalUnit})` : 'Minutes'}
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={sessionModalMode === 'count' ? 10000 : 1440}
                          required
                          value={backdateMinsStr}
                          onChange={(e) => setBackdateMinsStr(e.target.value)}
                          className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 font-mono text-xs text-ink tabular-nums focus:border-brand focus:outline-none"
                        />
                      </div>
                    )}

                    <div className={sessionModalMode === 'check' ? 'col-span-2 sm:col-span-8' : 'col-span-2 sm:col-span-5'}>
                      <label className="mb-1 block text-[10px] font-medium text-muted">Note (optional)</label>
                      <input
                        type="text"
                        value={backdateNote}
                        onChange={(e) => setBackdateNote(e.target.value)}
                        placeholder="Quick note or reflection..."
                        className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                      {HABIT_MOODS.map((m) => (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => setBackdateMood((prev) => (prev === m.key ? '' : m.key))}
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition ${
                            backdateMood === m.key
                              ? 'border-brand bg-brand/15 text-brand'
                              : 'border-hairline bg-surface text-muted hover:text-ink'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="submit"
                      disabled={savingSession}
                      className="rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white disabled:opacity-60"
                    >
                      {savingSession ? 'Saving...' : '+ Add Entry'}
                    </button>
                  </div>
                </form>

                {loadingSessions ? (
                  <p className="py-6 text-center text-xs text-muted">Loading logged entries...</p>
                ) : sessionsList.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted">
                    No dated entries logged yet. Use the form above to log today or backdate any day.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {sessionsList.map((s) => (
                      <div key={s.id} className="rounded-xl border border-hairline bg-obsidian p-3 text-xs">
                        {editingSessionId === s.id ? (
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-12">
                            <input
                              type="date"
                              value={editSessDate}
                              onChange={(e) => setEditSessDate(e.target.value)}
                              className="col-span-2 rounded-lg border border-hairline bg-surface px-2 py-1 text-xs text-ink sm:col-span-3"
                            />
                            {sessionModalMode === 'quit' ? (
                              <select
                                value={editSessStatus}
                                onChange={(e) => setEditSessStatus(e.target.value as 'done' | 'slip')}
                                className="col-span-2 rounded-lg border border-hairline bg-surface px-2 py-1 text-xs text-ink sm:col-span-2"
                              >
                                <option value="done">Clean</option>
                                <option value="slip">Slip</option>
                              </select>
                            ) : sessionModalMode === 'check' ? null : (
                              <input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                max={sessionModalMode === 'count' ? 10000 : 1440}
                                value={editSessMinsStr}
                                onChange={(e) => setEditSessMinsStr(e.target.value)}
                                className="col-span-1 rounded-lg border border-hairline bg-surface px-2 py-1 font-mono text-xs text-ink sm:col-span-2"
                              />
                            )}
                            <input
                              type="text"
                              value={editSessNote}
                              onChange={(e) => setEditSessNote(e.target.value)}
                              className={
                                sessionModalMode === 'check'
                                  ? 'col-span-2 rounded-lg border border-hairline bg-surface px-2 py-1 text-xs text-ink sm:col-span-6'
                                  : 'col-span-1 rounded-lg border border-hairline bg-surface px-2 py-1 text-xs text-ink sm:col-span-4'
                              }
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
                              {s.status === 'slip' ? (
                                <span className="font-semibold text-rose-400">↻ Slip</span>
                              ) : sessionModalMode === 'quit' ? (
                                <span className="font-semibold text-mastery">🛡️ Stayed Clean</span>
                              ) : sessionModalMode === 'check' ? (
                                <span className="font-semibold text-mastery">✅ Done</span>
                              ) : (
                                <span className="font-semibold text-mastery tabular-nums">
                                  {s.minutes} {sessionModalUnit}
                                </span>
                              )}
                              {s.mood && (
                                <span className="ml-1.5 rounded bg-surface px-1.5 py-0.5 text-[10px] text-muted">
                                  {s.mood}
                                </span>
                              )}
                              {s.note && <span className="ml-2 text-muted">— {s.note}</span>}
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingSessionId(s.id);
                                  setEditSessDate(s.sessionDate);
                                  setEditSessMinsStr(String(s.minutes));
                                  setEditSessMood(s.mood ?? '');
                                  setEditSessStatus(s.status === 'slip' ? 'slip' : 'done');
                                  setEditSessNote(s.note);
                                }}
                                className="rounded border border-hairline bg-surface p-1 text-muted hover:border-brand/50 hover:text-brand"
                                title="Edit or backdate entry"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSession(s.id)}
                                className="rounded border border-hairline bg-surface p-1 text-muted hover:border-rose-500/50 hover:text-rose-400"
                                title="Delete entry"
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
              </>
            )}
          </ModalDialog>,
          document.body
        )}

      {/* RESET HABIT STREAK / HISTORY MODAL */}
      {isOwner && typeof document !== 'undefined' &&
        createPortal(
          <ModalDialog
            open={Boolean(resettingHabit)}
            onClose={() => setResettingHabit(null)}
            canClose={!resetting}
            labelledBy="reset-habit-modal-title"
            panelClassName="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal animate-view"
          >
            {resettingHabit && (
              <>
                <div className="flex shrink-0 items-center justify-between border-b border-hairline px-5 py-4">
                  <div>
                    <h2 id="reset-habit-modal-title" className="font-display text-base font-bold text-ink">
                      Reset Habit Streak
                    </h2>
                  <p className="text-xs text-muted">{resettingHabit.name}</p>
                </div>
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => setResettingHabit(null)}
                  className="rounded-lg p-1.5 text-muted hover:bg-obsidian hover:text-ink"
                  aria-label="Close reset habit modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setResetting(true);
                  const ok = await resetHabit(
                    resettingHabit,
                    resetMode,
                    resetMode === 'all' ? undefined : resetCutoffDate
                  );
                  setResetting(false);
                  if (ok) setResettingHabit(null);
                }}
                className="space-y-4 overflow-y-auto p-5"
              >
                <div className="space-y-2">
                  <label className="block text-[11px] font-medium text-muted">Choose Reset Scope</label>
                  {(
                    [
                      ['all', 'Reset Complete Habit (Start Fresh at 0)', 'Clears all logged sessions, resets current & longest streak to 0.'],
                      ['until_date', 'Reset History Up To a Date (Start → Date)', 'Clears older entries on or before the chosen date; keeps newer logs.'],
                      ['from_date', 'Reset From a Date Onward (Date → Today)', 'Clears recent entries from the chosen date up to today.'],
                    ] as const
                  ).map(([mode, title, desc]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setResetMode(mode)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        resetMode === mode
                          ? 'border-progress bg-progress/10 text-ink'
                          : 'border-hairline bg-obsidian text-muted hover:text-ink'
                      }`}
                    >
                      <div className="text-xs font-semibold">{title}</div>
                      <div className="mt-0.5 text-[10.5px] text-muted">{desc}</div>
                    </button>
                  ))}
                </div>

                {resetMode !== 'all' && (
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-[11px] font-medium text-muted">
                        {resetMode === 'until_date' ? 'Clear logs up to (inclusive)' : 'Clear logs from (inclusive)'}
                      </label>
                      <div className="flex gap-1">
                        {[
                          ['Today', 0],
                          ['Yesterday', -1],
                          ['7d ago', -7],
                          ['30d ago', -30],
                        ].map(([label, offset]) => (
                          <button
                            key={String(label)}
                            type="button"
                            onClick={() => setResetCutoffDate(isoDateOffset(Number(offset)))}
                            className="rounded bg-obsidian px-1.5 py-0.5 text-[10px] text-muted hover:text-brand"
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="date"
                      required
                      value={resetCutoffDate}
                      onChange={(e) => setResetCutoffDate(e.target.value)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 border-t border-hairline pt-3">
                  <button
                    type="button"
                    disabled={resetting}
                    onClick={() => setResettingHabit(null)}
                    className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={resetting}
                    className="rounded-lg bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600 disabled:opacity-60"
                  >
                    {resetting ? 'Resetting...' : 'Confirm Reset'}
                  </button>
                </div>
              </form>
              </>
            )}
          </ModalDialog>,
          document.body
        )}

      {/* PASSWORD-PROTECTED HARD RESET ALL HABITS MODAL */}
      {isOwner && typeof document !== 'undefined' &&
        createPortal(
          <ModalDialog
            open={hardResetOpen}
            onClose={() => setHardResetOpen(false)}
            canClose={!hardResetting}
            labelledBy="hard-reset-habits-title"
            panelClassName="w-full max-w-md overflow-hidden rounded-2xl border border-rose-500/45 bg-surface shadow-modal animate-view"
          >
            <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
              <div>
                <h2 id="hard-reset-habits-title" className="font-display text-sm font-bold text-rose-400">
                  Hard Reset All Habit Records
                </h2>
                <p className="text-[11px] text-muted">Password-protected wipe to start completely from scratch</p>
              </div>
              <button
                type="button"
                disabled={hardResetting}
                onClick={() => setHardResetOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-obsidian hover:text-ink"
                aria-label="Close hard reset modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!hardResetPassword.trim()) {
                  setHardResetError('Please enter your hard reset password.');
                  return;
                }
                setHardResetError(null);
                setHardResetting(true);
                const result = await hardResetAllHabits(hardResetPassword, hardResetDeleteTracks);
                setHardResetting(false);
                if (result.ok) {
                  setHardResetPassword('');
                  setHardResetOpen(false);
                } else {
                  setHardResetError(result.error ?? 'Hard reset failed.');
                }
              }}
              className="space-y-4 p-5"
            >
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs leading-relaxed text-rose-200">
                This permanently deletes <strong>all logged habit sessions</strong>, resets every streak and weekly
                total to <strong>0</strong>, and clears your 52-week consistency heatmap so you can start fresh.
              </div>

              <div>
                <label htmlFor="hard-reset-password-input" className="mb-1.5 block text-[11px] font-semibold text-ink">
                  Enter Hard Reset Password *
                </label>
                <input
                  id="hard-reset-password-input"
                  type="password"
                  required
                  autoFocus
                  autoComplete="current-password"
                  value={hardResetPassword}
                  onChange={(e) => setHardResetPassword(e.target.value)}
                  placeholder="Enter owner hard-reset password"
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-rose-500 focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-hairline bg-obsidian p-3 text-[11px]">
                <input
                  type="checkbox"
                  checked={hardResetDeleteTracks}
                  onChange={(e) => setHardResetDeleteTracks(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-rose-500"
                />
                <span className="text-muted">
                  <strong className="text-ink">Also delete all habit tracks</strong> — leave unchecked to keep your
                  habit list reset to 0 days, or check to start with an empty habits list.
                </span>
              </label>

              {hardResetError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-300">
                  {hardResetError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-hairline pt-3">
                <button
                  type="button"
                  disabled={hardResetting}
                  onClick={() => setHardResetOpen(false)}
                  className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={hardResetting}
                  className="rounded-lg bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600 disabled:opacity-60"
                >
                  {hardResetting ? 'Resetting...' : 'Wipe & Start From Scratch'}
                </button>
              </div>
            </form>
          </ModalDialog>,
          document.body
        )}
    </section>
  );
}
