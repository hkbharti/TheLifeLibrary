'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Cpu, ShieldCheck, X } from 'lucide-react';
import {
  HABIT_CATEGORY_PRESETS,
  HABIT_ICON_OPTIONS,
  HABIT_MOODS,
  type HabitIconName,
  type HabitTrackingType,
} from '../../lib/hub-data';
import { useHub } from '../hub-provider';
import { ModalDialog } from './modal-dialog';

export function AdminLogModal() {
  const router = useRouter();
  const {
    adminModal,
    setAdminModal,
    isOwner,
    books,
    habits,
    addDsaEntry,
    createBook,
    addBookTakeaway,
    createHabit,
    logHabitSession,
    setActiveBookId,
    showToast,
  } = useHub();

  const [projTitle, setProjTitle] = useState('');
  const [projCategory, setProjCategory] = useState('BACKEND SYSTEM');
  const [projStatus, setProjStatus] = useState('ACTIVE');
  const [projTimeframe, setProjTimeframe] = useState('2026');
  const [projSummary, setProjSummary] = useState('');
  const [projStack, setProjStack] = useState('Java 21, Spring Boot 4, PostgreSQL');
  const [projRepo, setProjRepo] = useState('');
  const [projDemo, setProjDemo] = useState('');
  const [projPublished, setProjPublished] = useState(true);
  const [projSaving, setProjSaving] = useState(false);
  const [projError, setProjError] = useState<string | null>(null);

  const [dsaTitle, setDsaTitle] = useState('');
  const [dsaTopic, setDsaTopic] = useState('Dynamic Programming');
  const [dsaTags, setDsaTags] = useState('');
  const [dsaPublished, setDsaPublished] = useState(true);
  const [dsaDiff, setDsaDiff] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [dsaTime, setDsaTime] = useState('O(N)');
  const [dsaSpace, setDsaSpace] = useState('O(1)');
  const [dsaApproach, setDsaApproach] = useState('');
  const [dsaJava, setDsaJava] = useState('');

  const [bookMode, setBookMode] = useState<'takeaway' | 'new'>('takeaway');
  const [bookId, setBookId] = useState(books[0]?.id ?? 'ddia');
  const [bookChapter, setBookChapter] = useState('');
  const [bookSummary, setBookSummary] = useState('');
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookAuthor, setNewBookAuthor] = useState('');
  const [newBookCategory, setNewBookCategory] = useState('Distributed Systems');
  const [newBookTotalPages, setNewBookTotalPages] = useState('350');
  const [newBookTakeaway, setNewBookTakeaway] = useState('');
  const [bookSaving, setBookSaving] = useState(false);

  const isoOffset = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };

  const [habitMode, setHabitMode] = useState<'session' | 'new'>('session');
  const [habitId, setHabitId] = useState(habits[0]?.id ?? 'habit-dsa');
  const [habitDate, setHabitDate] = useState(() => isoOffset(0));
  const [habitAmount, setHabitAmount] = useState('30');
  const [habitMood, setHabitMood] = useState<string>('');
  const [habitStatus, setHabitStatus] = useState<'done' | 'slip'>('done');
  const [habitNote, setHabitNote] = useState('');

  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState('Fitness');
  const [newHabitType, setNewHabitType] = useState<HabitTrackingType>('duration');
  const [newHabitUnit, setNewHabitUnit] = useState('mins');
  const [newHabitTarget, setNewHabitTarget] = useState('180');
  const [newHabitIcon, setNewHabitIcon] = useState<HabitIconName>('code-2');
  const [newHabitColor, setNewHabitColor] = useState('#10B981');
  const [newHabitPrivate, setNewHabitPrivate] = useState(false);
  const [habitSaving, setHabitSaving] = useState(false);

  const [studyTopic, setStudyTopic] = useState('System Design');
  const [studyKind, setStudyKind] = useState<'concept' | 'interview' | 'cheatsheet'>('interview');
  const [studyTitle, setStudyTitle] = useState('');
  const [studySummary, setStudySummary] = useState('');
  const [studyContent, setStudyContent] = useState('');
  const [studySaving, setStudySaving] = useState(false);

  const [journalDate, setJournalDate] = useState(() => isoOffset(0));
  const [journalTitle, setJournalTitle] = useState('');
  const [journalMood, setJournalMood] = useState('Deep Focus');
  const [journalCategory, setJournalCategory] = useState('Daily Log');
  const [journalHighlights, setJournalHighlights] = useState('');
  const [journalBody, setJournalBody] = useState('');
  const [journalSaving, setJournalSaving] = useState(false);

  const selectedHabit = habits.find((h) => h.id === habitId) ?? habits[0];
  const selectedHabitType: HabitTrackingType = selectedHabit?.trackingType ?? 'duration';
  const selectedHabitUnit = selectedHabit?.unitLabel ?? (selectedHabitType === 'count' ? 'reps' : 'mins');

  useEffect(() => {
    if (habits.length > 0 && !habits.some((h) => h.id === habitId)) {
      setHabitId(habits[0].id);
    }
  }, [habits, habitId]);

  const isSaving = projSaving || bookSaving || habitSaving || studySaving || journalSaving;

  return (
    <ModalDialog
      open={Boolean(adminModal && isOwner)}
      onClose={() => setAdminModal(null)}
      canClose={!isSaving}
      labelledBy="admin-log-modal-title"
      panelClassName="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal animate-view"
    >
      <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-mastery/20 text-mastery">
            <ShieldCheck className="h-3.5 w-3.5" />
          </span>
          <h3 id="admin-log-modal-title" className="font-display text-sm font-bold text-ink">
            Owner Workspace • Log New Entry
          </h3>
        </div>
          <button
            type="button"
            onClick={() => setAdminModal(null)}
            className="rounded-lg p-1 text-muted hover:bg-obsidian hover:text-ink"
            aria-label="Close log entry modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 border-b border-hairline bg-obsidian p-1.5 sm:grid-cols-6">
          {(
            [
              ['habit', '+ Habit'],
              ['journal', '+ Journal'],
              ['study', '+ Study'],
              ['book', '+ Book'],
              ['dsa', '+ Vault'],
              ['project', '+ Project'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setAdminModal(key)}
              className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                adminModal === key ? 'bg-brand text-brandInk' : 'text-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {adminModal === 'project' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!projTitle.trim() || !projSummary.trim()) return;
              setProjError(null);
              setProjSaving(true);
              try {
                const res = await fetch('/api/owner/projects', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    slug: '',
                    title: projTitle.trim(),
                    tagline: '',
                    category: projCategory.trim() || 'ENGINEERING PROJECT',
                    statusLabel: projStatus,
                    timeframe: projTimeframe.trim(),
                    metricBadge: '',
                    summary: projSummary.trim(),
                    problem: '',
                    architecture: '',
                    outcomes: [],
                    techStack: projStack
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                    previewType: 'showcase',
                    previewSnippet: null,
                    repoUrl: projRepo.trim() || null,
                    demoUrl: projDemo.trim() || null,
                    featured: false,
                    sortOrder: 50,
                    published: projPublished,
                  }),
                });
                if (!res.ok) {
                  setProjError(`Failed to save project (${res.status})`);
                  return;
                }
                const saved = await res.json();
                setProjTitle('');
                setProjSummary('');
                setProjRepo('');
                setProjDemo('');
                setAdminModal(null);
                showToast(`Created "${saved.title}" in PostgreSQL`);
                router.push('/projects');
                router.refresh();
              } catch {
                setProjError('Network error while saving project.');
              } finally {
                setProjSaving(false);
              }
            }}
            className="space-y-3.5 overflow-y-auto p-5"
          >
            {projError && (
              <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
                {projError}
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Project Title *</label>
                <input
                  required
                  type="text"
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  placeholder="e.g., Distributed Rate Limiter"
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Timeframe</label>
                <input
                  type="text"
                  value={projTimeframe}
                  onChange={(e) => setProjTimeframe(e.target.value)}
                  placeholder="e.g., 2026 – Present"
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Status</label>
              <div className="flex flex-wrap gap-1.5">
                {['ACTIVE', 'IN PROGRESS', 'LIVE ON RENDER', 'COMPLETED', 'IDEA'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setProjStatus(st)}
                    className={`rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
                      projStatus === st
                        ? 'bg-mastery text-obsidian'
                        : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Category (pick or type custom)</label>
              <div className="mb-1.5 flex flex-wrap gap-1">
                {['BACKEND SYSTEM', 'FULL-STACK APP', 'OS SIMULATOR', 'AI / ML', 'DEVOPS / CI-CD'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setProjCategory(cat)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                      projCategory === cat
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
                value={projCategory}
                onChange={(e) => setProjCategory(e.target.value)}
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Tech Stack (comma-separated)</label>
              <input
                type="text"
                value={projStack}
                onChange={(e) => setProjStack(e.target.value)}
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Summary *</label>
              <textarea
                required
                rows={2}
                value={projSummary}
                onChange={(e) => setProjSummary(e.target.value)}
                placeholder="Describe what the project solves, its architecture, and impact..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">GitHub URL (optional)</label>
                <input
                  type="text"
                  value={projRepo}
                  onChange={(e) => setProjRepo(e.target.value)}
                  placeholder="https://github.com/hkbharti/..."
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Live Demo URL (optional)</label>
                <input
                  type="text"
                  value={projDemo}
                  onChange={(e) => setProjDemo(e.target.value)}
                  placeholder="https://...onrender.com"
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-hairline bg-obsidian px-3.5 py-2 text-xs">
              <span className="text-muted">
                Visibility: <strong className="text-ink">{projPublished ? 'Public on Portfolio' : 'Private Draft'}</strong>
              </span>
              <input
                type="checkbox"
                checked={projPublished}
                onChange={(e) => setProjPublished(e.target.checked)}
                className="h-4 w-4 accent-brand"
              />
            </label>
            <div className="flex items-center justify-between pt-1">
              <Link
                href="/projects"
                onClick={() => setAdminModal(null)}
                className="text-xs font-medium text-brand hover:underline"
              >
                Open full project editor →
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAdminModal(null)}
                  className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={projSaving}
                  className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white disabled:opacity-60"
                >
                  {projSaving ? 'Saving...' : 'Save to PostgreSQL'}
                </button>
              </div>
            </div>
          </form>
        )}

        {adminModal === 'dsa' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!dsaTitle.trim() || !dsaApproach.trim()) return;
              try {
                const res = await fetch('/api/owner/notes', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    slug: '',
                    title: dsaTitle.trim(),
                    topic: dsaTopic.trim() || 'Engineering',
                    body: dsaApproach.trim(),
                    code: dsaJava.trim() || null,
                    pythonCode: null,
                    difficulty: dsaDiff,
                    timeComplexity: dsaTime.trim() || 'O(N)',
                    spaceComplexity: dsaSpace.trim() || 'O(1)',
                    edgeCases: '',
                    tags: dsaTags
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean),
                    published: dsaPublished,
                  }),
                });
                if (!res.ok) {
                  showToast(`Could not save note to PostgreSQL (${res.status})`);
                  return;
                }
              } catch {
                showToast('Network error while saving note to PostgreSQL');
                return;
              }
              addDsaEntry({
                id: 'dsa-' + Date.now(),
                title: dsaTitle.trim(),
                platform: 'PostgreSQL Vault',
                difficulty: dsaDiff,
                topic: dsaTopic.trim() || 'Engineering',
                timeComplexity: dsaTime.trim() || 'O(N)',
                spaceComplexity: dsaSpace.trim() || 'O(1)',
                publicSummary: dsaApproach.length > 110 ? dsaApproach.slice(0, 107) + '...' : dsaApproach,
                keywords: dsaTitle.toLowerCase().split(/\W+/).concat(dsaTopic.toLowerCase()),
                approach: dsaApproach.trim(),
                edgeCases: 'Validate boundary inputs and integer overflow constraints.',
                javaCode: dsaJava,
                pythonCode: `# Python 3 implementation for ${dsaTitle.trim()}\ndef solve(data):\n    pass`,
                semanticLinks: [
                  { targetType: 'dsa', targetId: 'merge-intervals', title: 'Merge Overlapping Intervals', score: '0.85' },
                  { targetType: 'book', targetId: 'ddia', title: 'DDIA Ch. 3: Storage & Retrieval', score: '0.82' },
                ],
              });
              setDsaTitle('');
              setDsaApproach('');
              setDsaJava('');
              setDsaTags('');
              setAdminModal(null);
              router.push('/vault');
              router.refresh();
            }}
            className="space-y-3.5 overflow-y-auto p-5"
          >
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Problem / Note Title *</label>
              <input
                required
                type="text"
                value={dsaTitle}
                onChange={(e) => setDsaTitle(e.target.value)}
                placeholder="e.g., Dijkstra Shortest Path or Spring Security Filter Chain"
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Topic / Domain (pick or type custom)</label>
              <div className="mb-1.5 flex flex-wrap gap-1">
                {[
                  'Dynamic Programming',
                  'Graphs',
                  'Trees',
                  'Sliding Window',
                  'Binary Search',
                  'DBMS & SQL',
                  'System Design',
                  'Java & Spring',
                ].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setDsaTopic(t)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                      dsaTopic === t
                        ? 'bg-brand text-brandInk font-semibold'
                        : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={dsaTopic}
                onChange={(e) => setDsaTopic(e.target.value)}
                placeholder="Or type any custom topic..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Difficulty</label>
                <select
                  value={dsaDiff}
                  onChange={(e) => setDsaDiff(e.target.value as 'Easy' | 'Medium' | 'Hard')}
                  className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Time Big-O</label>
                <input
                  type="text"
                  value={dsaTime}
                  onChange={(e) => setDsaTime(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Space Big-O</label>
                <input
                  type="text"
                  value={dsaSpace}
                  onChange={(e) => setDsaSpace(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Tags (comma-separated, optional)</label>
              <input
                type="text"
                value={dsaTags}
                onChange={(e) => setDsaTags(e.target.value)}
                placeholder="e.g., dp, java, interview, caching"
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Structured Intuition &amp; Notes *</label>
              <textarea
                required
                rows={2}
                value={dsaApproach}
                onChange={(e) => setDsaApproach(e.target.value)}
                placeholder="Supports Markdown & [[slug]] backlinks to other Vault notes..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Code Implementation (optional)</label>
              <textarea
                rows={3}
                value={dsaJava}
                onChange={(e) => setDsaJava(e.target.value)}
                placeholder="Paste Java, Python, or SQL snippet (leave blank for pure notes)..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-hairline bg-obsidian px-3.5 py-2 text-xs">
              <span className="text-muted">
                Visibility: <strong className="text-ink">{dsaPublished ? 'Published to Public Vault' : 'Private Draft'}</strong>
              </span>
              <input
                type="checkbox"
                checked={dsaPublished}
                onChange={(e) => setDsaPublished(e.target.checked)}
                className="h-4 w-4 accent-brand"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAdminModal(null)}
                className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white"
              >
                <Cpu className="h-3.5 w-3.5" />
                Save to PostgreSQL
              </button>
            </div>
          </form>
        )}

        {adminModal === 'book' && (
          <div className="space-y-4 p-5">
            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-hairline bg-obsidian p-1">
              <button
                type="button"
                onClick={() => setBookMode('takeaway')}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  bookMode === 'takeaway' ? 'bg-progress text-obsidian' : 'text-muted hover:text-ink'
                }`}
              >
                Add Takeaway to Book
              </button>
              <button
                type="button"
                onClick={() => setBookMode('new')}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  bookMode === 'new' ? 'bg-progress text-obsidian' : 'text-muted hover:text-ink'
                }`}
              >
                + Add New Book
              </button>
            </div>

            {bookMode === 'takeaway' ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!bookChapter.trim() || !bookSummary.trim()) return;
                  setBookSaving(true);
                  const ok = await addBookTakeaway(bookId, bookChapter.trim(), bookSummary.trim());
                  setBookSaving(false);
                  if (ok) {
                    setBookChapter('');
                    setBookSummary('');
                    setAdminModal(null);
                    setActiveBookId(bookId);
                  }
                }}
                className="space-y-3.5"
              >
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Select Book</label>
                  <select
                    value={bookId}
                    onChange={(e) => setBookId(e.target.value)}
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  >
                    {books.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Chapter / Section Heading *</label>
                  <input
                    required
                    type="text"
                    value={bookChapter}
                    onChange={(e) => setBookChapter(e.target.value)}
                    placeholder="e.g., Ch. 9 — Linearizability & Raft Consensus"
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Key Takeaway Summary *</label>
                  <textarea
                    required
                    rows={3}
                    value={bookSummary}
                    onChange={(e) => setBookSummary(e.target.value)}
                    placeholder="Summarize architectural insights to save to PostgreSQL..."
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setAdminModal(null)}
                    className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={bookSaving}
                    className="rounded-lg bg-progress px-4 py-2 text-xs font-semibold text-obsidian hover:opacity-90 disabled:opacity-60"
                  >
                    {bookSaving ? 'Saving...' : 'Save Takeaway'}
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newBookTitle.trim() || !newBookAuthor.trim()) return;
                  setBookSaving(true);
                  const ok = await createBook({
                    title: newBookTitle.trim(),
                    author: newBookAuthor.trim(),
                    category: newBookCategory.trim() || 'Engineering',
                    status: 'Reading',
                    currentPage: 0,
                    totalPages: Math.max(1, parseInt(newBookTotalPages, 10) || 300),
                    rating: 5,
                    accentColor: '#6366F1',
                    publicTakeaway: newBookTakeaway.trim(),
                    quote: '',
                  });
                  setBookSaving(false);
                  if (ok) {
                    setNewBookTitle('');
                    setNewBookAuthor('');
                    setNewBookTakeaway('');
                    setAdminModal(null);
                    router.push('/books');
                  }
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Book Title *</label>
                    <input
                      required
                      type="text"
                      value={newBookTitle}
                      onChange={(e) => setNewBookTitle(e.target.value)}
                      placeholder="e.g., System Design Interview"
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Author *</label>
                    <input
                      required
                      type="text"
                      value={newBookAuthor}
                      onChange={(e) => setNewBookAuthor(e.target.value)}
                      placeholder="e.g., Alex Xu"
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Category</label>
                    <input
                      type="text"
                      value={newBookCategory}
                      onChange={(e) => setNewBookCategory(e.target.value)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Total Pages</label>
                    <input
                      type="number"
                      min={1}
                      max={3000}
                      value={newBookTotalPages}
                      onChange={(e) => setNewBookTotalPages(e.target.value)}
                      placeholder="300"
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">1-Line Core Takeaway</label>
                  <textarea
                    rows={2}
                    value={newBookTakeaway}
                    onChange={(e) => setNewBookTakeaway(e.target.value)}
                    placeholder="High-level takeaway visible on the bookshelf..."
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setAdminModal(null)}
                    className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={bookSaving}
                    className="rounded-lg bg-progress px-4 py-2 text-xs font-semibold text-obsidian hover:opacity-90 disabled:opacity-60"
                  >
                    {bookSaving ? 'Saving...' : 'Add Book to PostgreSQL'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {adminModal === 'habit' && (
          <div className="space-y-4 overflow-y-auto p-5">
            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-hairline bg-obsidian p-1">
              <button
                type="button"
                onClick={() => setHabitMode('session')}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  habitMode === 'session' ? 'bg-mastery text-obsidian' : 'text-muted hover:text-ink'
                }`}
              >
                Log Entry
              </button>
              <button
                type="button"
                onClick={() => setHabitMode('new')}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  habitMode === 'new' ? 'bg-mastery text-obsidian' : 'text-muted hover:text-ink'
                }`}
              >
                + Create New Habit
              </button>
            </div>

            {habitMode === 'session' ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!selectedHabit) return;
                  const parsedAmount =
                    selectedHabitType === 'check' || selectedHabitType === 'quit'
                      ? habitStatus === 'slip'
                        ? 0
                        : 1
                      : Math.max(1, parseInt(habitAmount, 10) || (selectedHabitType === 'count' ? 1 : 30));
                  setHabitSaving(true);
                  const ok = await logHabitSession(selectedHabit.id, parsedAmount, habitNote.trim() || undefined, {
                    sessionDate: habitDate,
                    mood: habitMood,
                    status: selectedHabitType === 'quit' ? habitStatus : 'done',
                  });
                  setHabitSaving(false);
                  if (ok) {
                    setHabitNote('');
                    setHabitMood('');
                    setHabitStatus('done');
                    setAdminModal(null);
                  }
                }}
                className="space-y-3.5"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-7">
                    <label className="mb-1 block text-[11px] font-medium text-muted">Habit / Activity Track</label>
                    <select
                      value={selectedHabit?.id ?? ''}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setHabitId(nextId);
                        setHabitStatus('done');
                        const next = habits.find((h) => h.id === nextId);
                        if (next?.trackingType === 'count') setHabitAmount('1');
                        else if (next?.trackingType === 'duration' || !next?.trackingType) setHabitAmount('30');
                      }}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    >
                      {habits.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} {h.isPrivate ? '🔒' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-5">
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-[11px] font-medium text-muted">Date</label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setHabitDate(isoOffset(0))}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition ${
                            habitDate === isoOffset(0)
                              ? 'bg-brand/20 text-brand'
                              : 'bg-obsidian text-muted hover:text-ink'
                          }`}
                        >
                          Today
                        </button>
                        <button
                          type="button"
                          onClick={() => setHabitDate(isoOffset(-1))}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition ${
                            habitDate === isoOffset(-1)
                              ? 'bg-brand/20 text-brand'
                              : 'bg-obsidian text-muted hover:text-ink'
                          }`}
                        >
                          Yesterday
                        </button>
                      </div>
                    </div>
                    <input
                      type="date"
                      required
                      value={habitDate}
                      onChange={(e) => setHabitDate(e.target.value)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                {selectedHabitType === 'quit' ? (
                  <div className="space-y-2">
                    <label className="block text-[11px] font-medium text-muted">How did this day go?</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setHabitStatus('done')}
                        className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                          habitStatus === 'done'
                            ? 'border-mastery bg-mastery/15 text-mastery'
                            : 'border-hairline bg-obsidian text-muted hover:text-ink'
                        }`}
                      >
                        🛡️ Stayed Clean
                        <span className="mt-0.5 block text-[10px] font-normal text-muted">
                          Counts toward your clean-day streak
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setHabitStatus('slip')}
                        className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                          habitStatus === 'slip'
                            ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                            : 'border-hairline bg-obsidian text-muted hover:text-ink'
                        }`}
                      >
                        ↻ Log a Slip
                        <span className="mt-0.5 block text-[10px] font-normal text-muted">
                          Honest reset • keeps best streak
                        </span>
                      </button>
                    </div>
                  </div>
                ) : selectedHabitType === 'check' ? (
                  <div className="rounded-xl border border-mastery/30 bg-mastery/10 px-3.5 py-2.5 text-xs text-mastery">
                    ✅ <strong>1-Tap Daily Check-In</strong> — no duration required. Just add an optional note or mood and save!
                  </div>
                ) : (
                  <div>
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[11px] font-medium text-muted">
                        {selectedHabitType === 'count' ? `Amount (${selectedHabitUnit})` : 'Duration (Minutes)'}
                      </label>
                      <div className="flex flex-wrap items-center gap-1">
                        {(selectedHabitType === 'count' ? ['1', '5', '10', '20', '50'] : ['10', '15', '30', '45', '60', '90']).map(
                          (preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setHabitAmount(preset)}
                              className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
                                habitAmount === preset
                                  ? 'bg-mastery text-obsidian'
                                  : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                              }`}
                            >
                              {selectedHabitType === 'count' ? `+${preset}` : `${preset}m`}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={selectedHabitType === 'count' ? 10000 : 1440}
                      required
                      value={habitAmount}
                      onChange={(e) => setHabitAmount(e.target.value)}
                      placeholder={selectedHabitType === 'count' ? 'Enter count...' : 'Enter minutes...'}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">How did it feel? (optional)</label>
                  <div className="flex flex-wrap gap-1.5">
                    {HABIT_MOODS.map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setHabitMood((prev) => (prev === m.key ? '' : m.key))}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                          habitMood === m.key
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
                  <label className="mb-1 block text-[11px] font-medium text-muted">Note / Reflection (optional)</label>
                  <input
                    type="text"
                    value={habitNote}
                    onChange={(e) => setHabitNote(e.target.value)}
                    placeholder={
                      selectedHabitType === 'quit'
                        ? habitStatus === 'slip'
                          ? 'What triggered the slip? (helps you spot patterns)'
                          : 'e.g., Skipped evening craving with a walk'
                        : 'e.g., Completed 2 DP problems or 45m push-pull workout'
                    }
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setAdminModal(null)}
                    className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={habitSaving}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                      selectedHabitType === 'quit' && habitStatus === 'slip'
                        ? 'bg-rose-500 text-white hover:bg-rose-600'
                        : 'bg-mastery text-obsidian hover:opacity-90'
                    }`}
                  >
                    {habitSaving
                      ? 'Saving...'
                      : selectedHabitType === 'quit'
                        ? habitStatus === 'slip'
                          ? 'Record Slip & Reset'
                          : 'Log Clean Day 🛡️'
                        : selectedHabitType === 'check'
                          ? 'Mark Done ✓'
                          : 'Log Session & Bump Streak'}
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newHabitName.trim()) return;
                  const defaultGoal =
                    newHabitType === 'check' || newHabitType === 'quit' ? 7 : newHabitType === 'count' ? 50 : 180;
                  const parsedTarget = Math.max(1, parseInt(newHabitTarget, 10) || defaultGoal);
                  setHabitSaving(true);
                  const ok = await createHabit({
                    name: newHabitName.trim(),
                    category: newHabitCategory.trim() || 'Personal',
                    trackingType: newHabitType,
                    unitLabel:
                      newHabitType === 'duration'
                        ? 'mins'
                        : newHabitType === 'count'
                          ? newHabitUnit.trim() || 'reps'
                          : 'days',
                    isPrivate: newHabitPrivate,
                    weeklyTargetMins:
                      newHabitType === 'check' || newHabitType === 'quit'
                        ? Math.min(7, parsedTarget)
                        : parsedTarget,
                    accentColor: newHabitColor,
                    icon: newHabitIcon,
                  });
                  setHabitSaving(false);
                  if (ok) {
                    setNewHabitName('');
                    setAdminModal(null);
                    router.push('/habits');
                  }
                }}
                className="space-y-3.5"
              >
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Habit Name *</label>
                  <input
                    required
                    type="text"
                    value={newHabitName}
                    onChange={(e) => setNewHabitName(e.target.value)}
                    placeholder="e.g., Stop Smoking, Morning Workout, LeetCode Daily"
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-medium text-muted">Tracking Style</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ['duration', '⏱️ Time (Minutes)', 'Coding, Reading, Running', 'mins', '180', 'code-2', false],
                        ['check', '✅ Daily Check-In', 'Workout, Vitamins, Sleep', 'days', '5', 'dumbbell', false],
                        ['quit', '🛡️ Quit / Clean Streak', 'Stop Smoking, No Sugar', 'days', '7', 'shield', true],
                        ['count', '🔢 Count / Reps', 'Pushups, Water, Problems', 'reps', '50', 'flame', false],
                      ] as const
                    ).map(([type, title, desc, defUnit, defTarget, defIcon, defPriv]) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setNewHabitType(type);
                          setNewHabitUnit(defUnit);
                          setNewHabitTarget(defTarget);
                          setNewHabitIcon(defIcon);
                          setNewHabitPrivate(defPriv);
                          if (type === 'quit') setNewHabitCategory('Health & Quit');
                          else if (type === 'check') setNewHabitCategory('Fitness');
                        }}
                        className={`rounded-xl border px-3 py-2 text-left transition ${
                          newHabitType === type
                            ? 'border-mastery bg-mastery/10 text-ink'
                            : 'border-hairline bg-obsidian text-muted hover:text-ink'
                        }`}
                      >
                        <div className="text-xs font-semibold">{title}</div>
                        <div className="text-[10px] text-muted">{desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Category (pick or type any)</label>
                  <div className="mb-1.5 flex flex-wrap gap-1">
                    {HABIT_CATEGORY_PRESETS.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setNewHabitCategory(cat)}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                          newHabitCategory === cat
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
                    value={newHabitCategory}
                    onChange={(e) => setNewHabitCategory(e.target.value)}
                    placeholder="Or type your own category..."
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      {newHabitType === 'check' || newHabitType === 'quit'
                        ? 'Weekly Goal (days)'
                        : newHabitType === 'count'
                          ? `Weekly Goal (${newHabitUnit || 'reps'})`
                          : 'Weekly Goal (mins)'}
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={newHabitType === 'check' || newHabitType === 'quit' ? 7 : 10000}
                      value={newHabitTarget}
                      onChange={(e) => setNewHabitTarget(e.target.value)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  {newHabitType === 'count' && (
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">Unit Label</label>
                      <input
                        type="text"
                        value={newHabitUnit}
                        onChange={(e) => setNewHabitUnit(e.target.value)}
                        placeholder="reps, glasses, km..."
                        className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Icon</label>
                    <select
                      value={newHabitIcon}
                      onChange={(e) => setNewHabitIcon(e.target.value as HabitIconName)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    >
                      {HABIT_ICON_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={newHabitType === 'count' ? 'col-span-2 sm:col-span-3' : ''}>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Accent Color</label>
                    <div className="flex items-center gap-1.5 pt-1">
                      {['#10B981', '#6366F1', '#F59E0B', '#EC4899', '#06B6D4', '#8B5CF6'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setNewHabitColor(c)}
                          className={`h-6 w-6 rounded-full border-2 transition ${
                            newHabitColor === c ? 'scale-110 border-white' : 'border-transparent opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: c }}
                          aria-label={`Color ${c}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-hairline bg-obsidian px-3.5 py-2.5">
                  <div>
                    <div className="text-xs font-semibold text-ink">🔒 Private (Owner-Only)</div>
                    <div className="text-[10px] text-muted">
                      Hide this habit &amp; its logs from public visitors (great for personal goals like Stop Smoking)
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={newHabitPrivate}
                    onChange={(e) => setNewHabitPrivate(e.target.checked)}
                    className="h-4 w-4 accent-brand"
                  />
                </label>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setAdminModal(null)}
                    className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={habitSaving}
                    className="rounded-lg bg-mastery px-4 py-2 text-xs font-semibold text-obsidian hover:opacity-90 disabled:opacity-60"
                  >
                    {habitSaving ? 'Saving...' : 'Create Habit in PostgreSQL'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {adminModal === 'study' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!studyTopic.trim() || !studyTitle.trim() || !studyContent.trim()) return;
              setStudySaving(true);
              try {
                const res = await fetch('/api/owner/study', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    topic: studyTopic.trim(),
                    kind: studyKind,
                    title: studyTitle.trim(),
                    summary: studySummary.trim(),
                    content: studyContent.trim(),
                    difficulty: 'Core',
                    status: 'To Revise',
                    tags: [],
                  }),
                });
                if (!res.ok) {
                  showToast(`Failed to save study note (${res.status})`);
                  return;
                }
                setStudyTitle('');
                setStudySummary('');
                setStudyContent('');
                setAdminModal(null);
                showToast(`Saved to Study Hub (${studyTopic.trim()})`);
                router.push('/study');
                router.refresh();
              } catch {
                showToast('Network error while saving study note');
              } finally {
                setStudySaving(false);
              }
            }}
            className="space-y-3.5 overflow-y-auto p-5"
          >
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Topic (pick or type custom) *</label>
              <div className="mb-1.5 flex flex-wrap gap-1">
                {['System Design', 'REST API', 'SQL & Databases', 'Java & Spring Boot', 'Microservices & Kafka', 'Docker & CI/CD'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setStudyTopic(t)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                      studyTopic === t
                        ? 'bg-brand text-brandInk font-semibold'
                        : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <input
                required
                type="text"
                value={studyTopic}
                onChange={(e) => setStudyTopic(e.target.value)}
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Section Type</label>
                <select
                  value={studyKind}
                  onChange={(e) => setStudyKind(e.target.value as 'concept' | 'interview' | 'cheatsheet')}
                  className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                >
                  <option value="concept">Important Points</option>
                  <option value="interview">Interview Q&amp;A</option>
                  <option value="cheatsheet">Cheat Sheet</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-muted">
                  {studyKind === 'interview' ? 'Interview Question *' : 'Title *'}
                </label>
                <input
                  required
                  type="text"
                  value={studyTitle}
                  onChange={(e) => setStudyTitle(e.target.value)}
                  placeholder="e.g., How does Consistent Hashing work?"
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">1-Line Summary (optional)</label>
              <input
                type="text"
                value={studySummary}
                onChange={(e) => setStudySummary(e.target.value)}
                placeholder="Quick recall cue..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Notes / Answer (Markdown) *</label>
              <textarea
                required
                rows={4}
                value={studyContent}
                onChange={(e) => setStudyContent(e.target.value)}
                placeholder="Key points, trade-offs, SQL/code snippets..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAdminModal(null)}
                className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={studySaving}
                className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white disabled:opacity-60"
              >
                {studySaving ? 'Saving...' : 'Save to Study Hub'}
              </button>
            </div>
          </form>
        )}

        {adminModal === 'journal' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!journalBody.trim()) return;
              setJournalSaving(true);
              try {
                const res = await fetch('/api/owner/journal', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    entryDate: journalDate,
                    title: journalTitle.trim(),
                    mood: journalMood,
                    category: journalCategory.trim() || 'Daily Log',
                    highlights: journalHighlights.trim(),
                    body: journalBody.trim(),
                    nextFocus: '',
                    tags: [],
                  }),
                });
                if (!res.ok) {
                  showToast(`Failed to save journal (${res.status})`);
                  return;
                }
                setJournalTitle('');
                setJournalHighlights('');
                setJournalBody('');
                setAdminModal(null);
                showToast(`Saved private journal for ${journalDate}`);
                router.push('/journal');
                router.refresh();
              } catch {
                showToast('Network error while saving journal');
              } finally {
                setJournalSaving(false);
              }
            }}
            className="space-y-3.5 overflow-y-auto p-5"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] font-medium text-muted">Date</label>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setJournalDate(isoOffset(0))}
                      className="rounded bg-obsidian px-1.5 py-0.5 text-[10px] text-muted hover:text-brand"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setJournalDate(isoOffset(-1))}
                      className="rounded bg-obsidian px-1.5 py-0.5 text-[10px] text-muted hover:text-brand"
                    >
                      Yest.
                    </button>
                  </div>
                </div>
                <input
                  type="date"
                  required
                  value={journalDate}
                  onChange={(e) => setJournalDate(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div className="sm:col-span-7">
                <label className="mb-1 block text-[11px] font-medium text-muted">Headline (optional)</label>
                <input
                  type="text"
                  value={journalTitle}
                  onChange={(e) => setJournalTitle(e.target.value)}
                  placeholder="e.g., Great deep work session today"
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Mood</label>
                <select
                  value={journalMood}
                  onChange={(e) => setJournalMood(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                >
                  <option value="Deep Focus">🎯 Deep Focus</option>
                  <option value="Energized">🔥 Energized</option>
                  <option value="Steady">🙂 Steady</option>
                  <option value="Reflective">🤔 Reflective</option>
                  <option value="Tough">😅 Tough</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Category</label>
                <input
                  type="text"
                  value={journalCategory}
                  onChange={(e) => setJournalCategory(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Highlight / Win (optional)</label>
              <input
                type="text"
                value={journalHighlights}
                onChange={(e) => setJournalHighlights(e.target.value)}
                placeholder="One win from today..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Journal Entry (Markdown) *</label>
              <textarea
                required
                rows={4}
                value={journalBody}
                onChange={(e) => setJournalBody(e.target.value)}
                placeholder="Reflections, lessons learned, or personal thoughts..."
                className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAdminModal(null)}
                className="rounded-lg border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={journalSaving}
                className="rounded-lg bg-progress px-4 py-2 text-xs font-semibold text-obsidian hover:opacity-90 disabled:opacity-60"
              >
                {journalSaving ? 'Saving...' : 'Save Private Journal'}
              </button>
            </div>
          </form>
        )}
    </ModalDialog>
  );
}

/* =========================================================================
   6. PRINT-READY RESUME / CV MODAL
   ========================================================================= */
