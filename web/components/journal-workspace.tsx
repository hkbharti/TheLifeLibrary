'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Calendar,
  NotebookPen,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type { HabitSessionItem } from '../lib/hub-data';
import type { JournalEntry, StudyNote } from '../lib/journal-study';
import { ApiOutageBanner } from './api-outage-banner';
import { useHub } from './hub-provider';
import { MarkdownProse } from './rich-content';

const MOOD_OPTIONS = [
  { key: 'Deep Focus', label: '🎯 Deep Focus' },
  { key: 'Energized', label: '🔥 Energized' },
  { key: 'Steady', label: '🙂 Steady' },
  { key: 'Reflective', label: '🤔 Reflective' },
  { key: 'Tough', label: '😅 Tough' },
] as const;

const CATEGORY_PRESETS = ['Daily Log', 'Work & TCS', 'Learning', 'Personal', 'Wins'] as const;

function isoDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function toLocalIsoDate(timestamp: string | null | undefined): string | null {
  if (!timestamp) return null;
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return timestamp.slice(0, 10);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function moodBadge(mood: string): string {
  const found = MOOD_OPTIONS.find((m) => m.key === mood);
  return found ? found.label : mood;
}

export default function JournalWorkspace({
  initialEntries,
  apiUnavailable = false,
}: {
  initialEntries: JournalEntry[];
  apiUnavailable?: boolean;
}) {
  const router = useRouter();
  const { habits, books, showToast } = useHub();

  const [entries, setEntries] = useState<JournalEntry[]>(initialEntries);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [moodFilter, setMoodFilter] = useState<string>('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Composer / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [entryDate, setEntryDate] = useState(() => isoDateOffset(0));
  const [title, setTitle] = useState('');
  const [mood, setMood] = useState('Deep Focus');
  const [category, setCategory] = useState('Daily Log');
  const [highlights, setHighlights] = useState('');
  const [body, setBody] = useState('');
  const [nextFocus, setNextFocus] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [previewTab, setPreviewTab] = useState<'write' | 'preview'>('write');
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setEntries(initialEntries);
  }, [initialEntries]);

  useEffect(() => {
    if (!modalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [modalOpen, saving]);

  const categories = useMemo(() => {
    const uniq = Array.from(new Set(entries.map((e) => e.category).filter(Boolean)));
    return ['All', ...uniq];
  }, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (categoryFilter !== 'All' && e.category !== categoryFilter) return false;
      if (moodFilter !== 'All' && e.mood !== moodFilter) return false;
      if (!q) return true;
      const hay = `${e.entryDate} ${e.title} ${e.category} ${e.mood} ${e.highlights} ${e.body} ${e.nextFocus} ${e.tags.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [entries, query, categoryFilter, moodFilter]);

  function openCreate() {
    setEditingId(null);
    setEntryDate(isoDateOffset(0));
    setTitle('');
    setMood('Deep Focus');
    setCategory('Daily Log');
    setHighlights('');
    setBody('');
    setNextFocus('');
    setTagsText('');
    setPreviewTab('write');
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(entry: JournalEntry) {
    setEditingId(entry.id);
    setEntryDate(entry.entryDate);
    setTitle(entry.title);
    setMood(entry.mood || 'Steady');
    setCategory(entry.category || 'Daily Log');
    setHighlights(entry.highlights || '');
    setBody(entry.body);
    setNextFocus(entry.nextFocus || '');
    setTagsText(entry.tags.join(', '));
    setPreviewTab('write');
    setFormError(null);
    setModalOpen(true);
  }

  async function handleInsertActivity() {
    const targetDate = entryDate || isoDateOffset(0);
    const isToday = targetDate === isoDateOffset(0);
    setLoadingActivity(true);

    try {
      const habitLines: string[] = [];
      let totalHabitMins = 0;
      let completedHabitCount = 0;

      // Fetch exact habit sessions per track so both today and backdated entries are accurate
      const sessionResults = await Promise.all(
        habits.map(async (h) => {
          if (!h.dbId) return { habit: h, sessions: null as HabitSessionItem[] | null };
          try {
            const res = await fetch(`/api/owner/habits/${h.dbId}/sessions`, { cache: 'no-store' });
            if (!res.ok) return { habit: h, sessions: null as HabitSessionItem[] | null };
            const rows = (await res.json()) as HabitSessionItem[];
            return { habit: h, sessions: rows.filter((s) => s.sessionDate === targetDate) };
          } catch {
            return { habit: h, sessions: null as HabitSessionItem[] | null };
          }
        })
      );

      for (const { habit, sessions } of sessionResults) {
        if (sessions && sessions.length > 0) {
          const doneSessions = sessions.filter((s) => s.status !== 'slip');
          const slipSessions = sessions.filter((s) => s.status === 'slip');
          const sumAmount = doneSessions.reduce((acc, s) => acc + (s.minutes || 0), 0);
          const notes = sessions.map((s) => s.note?.trim()).filter(Boolean);
          const type = habit.trackingType ?? 'duration';

          let summaryPart = '';
          if (type === 'quit') {
            summaryPart = slipSessions.length > 0 ? 'Slip logged' : 'Clean day';
          } else if (type === 'check') {
            summaryPart = 'Checked in';
          } else if (type === 'count') {
            summaryPart = `${sumAmount} ${habit.unitLabel || 'units'}`;
          } else {
            summaryPart = `${sumAmount}m`;
            totalHabitMins += sumAmount;
          }

          if (doneSessions.length > 0) completedHabitCount += 1;
          const streakPart = habit.streak > 0 ? ` · 🔥 ${habit.streak}d streak` : '';
          const notePart = notes.length > 0 ? ` — _${notes.join('; ')}_` : '';
          habitLines.push(`- **${habit.name}**: ${summaryPart}${streakPart}${notePart}`);
        } else if (sessions === null && isToday && habit.loggedToday) {
          completedHabitCount += 1;
          const streakPart = habit.streak > 0 ? ` · 🔥 ${habit.streak}d streak` : '';
          const notePart = habit.lastSession ? ` — _${habit.lastSession}_` : '';
          habitLines.push(`- **${habit.name}**: Logged today${streakPart}${notePart}`);
        }
      }

      // Collect reading sessions logged on targetDate
      const readingLines: string[] = [];
      let totalPagesRead = 0;
      let readingBookCount = 0;
      for (const b of books) {
        const daySessions = (b.sessions ?? []).filter((s) => s.sessionDate === targetDate);
        if (daySessions.length === 0) continue;
        readingBookCount += 1;
        const pages = daySessions.reduce((acc, s) => acc + (s.pagesRead || 0), 0);
        const mins = daySessions.reduce((acc, s) => acc + (s.minutes || 0), 0);
        totalPagesRead += pages;
        const notes = daySessions.map((s) => s.note?.trim()).filter(Boolean);
        const minsPart = mins > 0 ? ` (${mins}m)` : '';
        const progressPart = b.totalPages > 0 ? ` · ${b.currentPage}/${b.totalPages}p` : '';
        const notePart = notes.length > 0 ? ` — _${notes.join('; ')}_` : '';
        readingLines.push(`- **${b.title}**: +${pages} pages${minsPart}${progressPart}${notePart}`);
      }

      // Collect Study Hub spaced-repetition cards reviewed on targetDate
      const reviewedCards: StudyNote[] = [];
      try {
        const res = await fetch('/api/owner/study', { cache: 'no-store' });
        if (res.ok) {
          const allNotes = (await res.json()) as StudyNote[];
          for (const n of allNotes) {
            if (toLocalIsoDate(n.lastReviewedAt) === targetDate) {
              reviewedCards.push(n);
            }
          }
        }
      } catch {
        // Optional enrichment; ignore if unavailable
      }

      if (habitLines.length === 0 && readingLines.length === 0 && reviewedCards.length === 0) {
        showToast(`No habits, reading sessions, or study reviews logged on ${targetDate} yet.`);
        return;
      }

      const sections: string[] = [`### Activity Summary (${targetDate})`];
      if (habitLines.length > 0) {
        sections.push(`**Habits**\n${habitLines.join('\n')}`);
      }
      if (readingLines.length > 0) {
        sections.push(`**Reading**\n${readingLines.join('\n')}`);
      }
      if (reviewedCards.length > 0) {
        const cardTitles = reviewedCards
          .slice(0, 6)
          .map((c) => `*${c.title}*`)
          .join(', ');
        const extra = reviewedCards.length > 6 ? ` +${reviewedCards.length - 6} more` : '';
        sections.push(
          `**Study Hub Reviews**\n- Revised **${reviewedCards.length} ${reviewedCards.length === 1 ? 'card' : 'cards'}**: ${cardTitles}${extra}`
        );
      }

      const block = sections.join('\n\n');
      setBody((prev) => (prev.trim() ? `${prev.trimEnd()}\n\n${block}` : block));
      setPreviewTab('write');

      if (!highlights.trim()) {
        const parts: string[] = [];
        if (completedHabitCount > 0) {
          parts.push(
            totalHabitMins > 0
              ? `Completed ${completedHabitCount} ${completedHabitCount === 1 ? 'habit' : 'habits'} (${totalHabitMins}m)`
              : `Completed ${completedHabitCount} ${completedHabitCount === 1 ? 'habit' : 'habits'}`
          );
        }
        if (totalPagesRead > 0) {
          parts.push(`read ${totalPagesRead}p across ${readingBookCount} ${readingBookCount === 1 ? 'book' : 'books'}`);
        }
        if (reviewedCards.length > 0) {
          parts.push(`revised ${reviewedCards.length} Study Hub ${reviewedCards.length === 1 ? 'card' : 'cards'}`);
        }
        if (parts.length > 0) {
          const line = parts.join(' · ');
          setHighlights(line.charAt(0).toUpperCase() + line.slice(1));
        }
      }

      showToast(`Inserted activity summary for ${targetDate}`);
    } finally {
      setLoadingActivity(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || apiUnavailable) return;
    setFormError(null);
    setSaving(true);

    const payload = {
      entryDate,
      title: title.trim(),
      mood,
      category: category.trim() || 'Daily Log',
      highlights: highlights.trim(),
      body: body.trim(),
      nextFocus: nextFocus.trim(),
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };

    try {
      const url = editingId ? `/api/owner/journal/${editingId}` : '/api/owner/journal';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        setFormError(`Failed to save journal entry (${res.status})`);
        return;
      }
      const saved = (await res.json()) as JournalEntry;
      setEntries((prev) =>
        editingId
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...prev].sort((a, b) => b.entryDate.localeCompare(a.entryDate) || b.id - a.id)
      );
      setModalOpen(false);
      showToast(editingId ? 'Updated journal entry' : `Saved journal for ${saved.entryDate}`);
      router.refresh();
    } catch {
      setFormError('Network error while saving journal entry.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      const res = await fetch(`/api/owner/journal/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        showToast('Failed to delete journal entry');
        return;
      }
      setEntries((prev) => prev.filter((e) => e.id !== id));
      showToast('Deleted journal entry');
      router.refresh();
    } catch {
      showToast('Network error while deleting journal entry');
    }
  }

  return (
    <section className="animate-view space-y-5">
      {apiUnavailable && <ApiOutageBanner section="Journal" />}

      {/* Header & Controls */}
      <div className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand/35 bg-brand/15 text-brand">
                <NotebookPen className="h-4 w-4" />
              </span>
              <h1 className="font-display text-lg font-bold text-ink">Daily Engineering &amp; Life Journal</h1>
              <span className="rounded-md border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10px] font-semibold text-mastery">
                Owner Private • {entries.length} {entries.length === 1 ? 'Entry' : 'Entries'}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Capture daily reflections, engineering lessons, wins, and tomorrow&apos;s top focus — stored privately in PostgreSQL.
            </p>
          </div>

          <button
            type="button"
            disabled={apiUnavailable}
            onClick={openCreate}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-brandInk shadow-sm transition hover:bg-brandHover hover:text-white disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            New Journal Entry
          </button>
        </div>

        {/* Search & Filters */}
        <div className="mt-4 flex flex-col gap-3 border-t border-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search entries, wins, tags, or dates..."
              className="w-full rounded-xl border border-hairline bg-obsidian py-2 pl-9 pr-3 text-xs text-ink focus:border-brand focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  categoryFilter === cat
                    ? 'bg-brand text-brandInk font-semibold'
                    : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                }`}
              >
                {cat}
              </button>
            ))}
            <select
              value={moodFilter}
              onChange={(e) => setMoodFilter(e.target.value)}
              aria-label="Filter by mood"
              className="rounded-lg border border-hairline bg-obsidian px-2.5 py-1 text-xs text-ink focus:border-brand focus:outline-none"
            >
              <option value="All">All Moods</option>
              {MOOD_OPTIONS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Journal Timeline Feed */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-hairline bg-surface p-10 text-center">
          <p className="text-sm font-semibold text-ink">No journal entries match your filter yet.</p>
          <p className="mt-1 text-xs text-muted">Click &ldquo;New Journal Entry&rdquo; to log today&apos;s reflections.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => (
            <article key={entry.id} className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline/70 pb-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-md border border-brand/30 bg-brand/10 px-2 py-0.5 font-mono font-semibold text-brand">
                      <Calendar className="h-3 w-3" />
                      {entry.entryDate}
                    </span>
                    <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 font-medium text-ink">
                      {moodBadge(entry.mood)}
                    </span>
                    <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 text-muted">
                      {entry.category}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-base font-bold text-ink">{entry.title}</h2>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={apiUnavailable}
                    onClick={() => openEdit(entry)}
                    className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-brand/60 hover:text-brand disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  {confirmDeleteId === entry.id ? (
                    <div className="flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1">
                      <span className="text-[11px] font-medium text-rose-400">Delete?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          handleDelete(entry.id);
                        }}
                        className="rounded bg-rose-500 px-2 py-0.5 text-[11px] font-semibold text-white"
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
                      disabled={apiUnavailable}
                      onClick={() => setConfirmDeleteId(entry.id)}
                      className="rounded-lg border border-hairline bg-obsidian p-1.5 text-muted transition hover:border-rose-500/50 hover:text-rose-400 disabled:opacity-50"
                      aria-label={`Delete ${entry.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {entry.highlights && (
                <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-mastery/30 bg-mastery/10 px-3.5 py-2.5 text-xs">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mastery" />
                  <div>
                    <span className="font-semibold text-mastery">Highlight / Win: </span>
                    <span className="text-ink">{entry.highlights}</span>
                  </div>
                </div>
              )}

              <div className="mt-4">
                <MarkdownProse content={entry.body} />
              </div>

              {(entry.nextFocus || entry.tags.length > 0) && (
                <div className="mt-4 flex flex-col gap-2.5 border-t border-hairline/70 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                  {entry.nextFocus ? (
                    <div className="flex items-start gap-1.5 text-xs">
                      <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-progress" />
                      <span className="text-muted">
                        <strong className="text-progress">Next Focus:</strong> {entry.nextFocus}
                      </span>
                    </div>
                  ) : (
                    <span />
                  )}

                  {entry.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {entry.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 font-mono text-[10px] text-muted"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* CREATE / EDIT JOURNAL MODAL */}
      {modalOpen && typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget && !saving) setModalOpen(false);
            }}
          >
            <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal animate-view">
              <div className="flex shrink-0 items-center justify-between border-b border-hairline px-6 py-4">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">
                    {editingId ? 'Edit Journal Entry' : 'New Journal Entry'}
                  </h2>
                  <p className="text-xs text-muted">Private Owner log • supports Markdown &amp; [[vault-slug]] links</p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-1.5 text-muted hover:bg-obsidian hover:text-ink"
                  aria-label="Close journal modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4 overflow-y-auto p-6">
                {formError && (
                  <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-400">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-[11px] font-medium text-muted">Date</label>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setEntryDate(isoDateOffset(0))}
                          className="rounded bg-obsidian px-1.5 py-0.5 text-[10px] text-muted hover:text-brand"
                        >
                          Today
                        </button>
                        <button
                          type="button"
                          onClick={() => setEntryDate(isoDateOffset(-1))}
                          className="rounded bg-obsidian px-1.5 py-0.5 text-[10px] text-muted hover:text-brand"
                        >
                          Yest.
                        </button>
                      </div>
                    </div>
                    <input
                      type="date"
                      required
                      value={entryDate}
                      onChange={(e) => setEntryDate(e.target.value)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-8">
                    <label className="mb-1 block text-[11px] font-medium text-muted">Headline / Title</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Shipped API reliability upgrades & revised SQL indexes"
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Mood / Energy</label>
                  <div className="flex flex-wrap gap-1.5">
                    {MOOD_OPTIONS.map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setMood(m.key)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                          mood === m.key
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
                  <label className="mb-1 block text-[11px] font-medium text-muted">Category (pick or type custom)</label>
                  <div className="mb-1.5 flex flex-wrap gap-1">
                    {CATEGORY_PRESETS.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                          category === cat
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
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Highlight / Win of the Day (optional)</label>
                  <input
                    type="text"
                    value={highlights}
                    onChange={(e) => setHighlights(e.target.value)}
                    placeholder="What went really well today?"
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-[11px] font-medium text-muted">Reflection / Journal Body (Markdown) *</label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={loadingActivity || saving}
                        onClick={handleInsertActivity}
                        className="inline-flex items-center gap-1 rounded-lg border border-mastery/40 bg-mastery/10 px-2.5 py-1 text-[10px] font-semibold text-mastery transition hover:bg-mastery/20 disabled:opacity-50"
                        title="Pull habits, reading sessions, and study reviews logged on the selected date"
                      >
                        <Zap className="h-3 w-3" />
                        {loadingActivity
                          ? 'Pulling...'
                          : entryDate === isoDateOffset(0)
                            ? "Insert Today's Activity"
                            : `Insert ${entryDate} Activity`}
                      </button>
                      <div className="flex rounded-lg border border-hairline bg-obsidian p-0.5 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setPreviewTab('write')}
                          className={`rounded px-2 py-0.5 font-semibold ${
                            previewTab === 'write' ? 'bg-brand text-brandInk' : 'text-muted'
                          }`}
                        >
                          Write
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewTab('preview')}
                          className={`rounded px-2 py-0.5 font-semibold ${
                            previewTab === 'preview' ? 'bg-brand text-brandInk' : 'text-muted'
                          }`}
                        >
                          Preview
                        </button>
                      </div>
                    </div>
                  </div>
                  {previewTab === 'write' ? (
                    <textarea
                      required
                      rows={5}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder="Write freely — what you built, what you learned, blockers, or thoughts..."
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs leading-relaxed text-ink focus:border-brand focus:outline-none"
                    />
                  ) : (
                    <div className="min-h-[120px] rounded-lg border border-hairline bg-obsidian p-3.5">
                      {body.trim() ? <MarkdownProse content={body} /> : <p className="text-xs text-muted">Nothing to preview yet.</p>}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Tomorrow&apos;s Top Focus (optional)</label>
                    <input
                      type="text"
                      value={nextFocus}
                      onChange={(e) => setNextFocus(e.target.value)}
                      placeholder="One concrete thing to tackle next..."
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Tags (comma-separated)</label>
                    <input
                      type="text"
                      value={tagsText}
                      onChange={(e) => setTagsText(e.target.value)}
                      placeholder="e.g., tcs, system-design, wins"
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-hairline pt-4">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setModalOpen(false)}
                    className="rounded-lg border border-hairline bg-obsidian px-4 py-2 text-xs font-medium text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-brand px-5 py-2 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Journal Entry'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
