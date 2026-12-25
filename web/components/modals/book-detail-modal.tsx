'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Compass,
  Languages,
  Lock,
  Pencil,
  Quote,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { localIsoDate } from '../../lib/date';
import { useHub } from '../hub-provider';
import { ModalDialog } from './modal-dialog';

type OverviewTab = 'chapters' | 'quotes' | 'playbook' | 'vocabulary' | 'journal';

export function BookDetailModal() {
  const {
    activeBookId,
    setActiveBookId,
    books,
    habits,
    dsaEntries,
    isOwner,
    navigateToTarget,
    addBookTakeaway,
    updateBookTakeaway,
    deleteBookTakeaway,
    logBookSession,
    deleteBookSession,
    logHabitSession,
  } = useHub();

  const [activeTab, setActiveTab] = useState<OverviewTab>('chapters');
  const [chapterQuery, setChapterQuery] = useState('');
  const [vocabQuery, setVocabQuery] = useState('');

  const [editingChapterId, setEditingChapterId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editNoteSlug, setEditNoteSlug] = useState('');
  const [editProjectSlug, setEditProjectSlug] = useState('');
  const [savingChapter, setSavingChapter] = useState(false);
  const [confirmDeleteChapterId, setConfirmDeleteChapterId] = useState<number | null>(null);

  const [showAddChapter, setShowAddChapter] = useState(false);
  const [newChapTitle, setNewChapTitle] = useState('');
  const [newChapSummary, setNewChapSummary] = useState('');
  const [addingChapter, setAddingChapter] = useState(false);

  const isoOffset = (days: number) => localIsoDate(days);

  const [sessionDate, setSessionDate] = useState(() => isoOffset(0));
  const [sessionPagesStr, setSessionPagesStr] = useState('20');
  const [sessionMinsStr, setSessionMinsStr] = useState('30');
  const [sessionNote, setSessionNote] = useState('');
  const [syncToReadingHabit, setSyncToReadingHabit] = useState(true);
  const [savingSession, setSavingSession] = useState(false);

  const readingHabit = habits.find(
    (h) => h.category.trim().toLowerCase() === 'reading' || h.icon === 'book-open'
  );

  const book = activeBookId ? books.find((b) => b.id === activeBookId) : null;

  useEffect(() => {
    setEditingChapterId(null);
    setConfirmDeleteChapterId(null);
    setShowAddChapter(false);
    setNewChapTitle('');
    setNewChapSummary('');
    setChapterQuery('');
    setVocabQuery('');
    if (!book) return;
    if (isOwner) {
      setActiveTab('chapters');
    } else if ((book.importantQuotes?.length ?? 0) > 0) {
      setActiveTab('quotes');
    } else if ((book.lifeImplementation?.length ?? 0) > 0) {
      setActiveTab('playbook');
    } else if ((book.keyVocabulary?.length ?? 0) > 0) {
      setActiveTab('vocabulary');
    } else {
      setActiveTab('chapters');
    }
  }, [activeBookId, isOwner, book?.id]);

  const pct = book ? Math.round((book.currentPage / book.totalPages) * 100) : 0;
  const linkedDsa = book
    ? book.linkedDsaIds
        .map((id) => dsaEntries.find((d) => d.id === id))
        .filter((d): d is NonNullable<typeof d> => Boolean(d))
    : [];

  const quotesList = book
    ? book.importantQuotes && book.importantQuotes.length > 0
      ? book.importantQuotes
      : book.quote
        ? [{ quote: book.quote, context: 'Featured Highlight' }]
        : []
    : [];
  const lifeSteps = book?.lifeImplementation ?? [];
  const vocabList = book?.keyVocabulary ?? [];

  const filteredChapters = book
    ? book.chapters.filter((ch) => {
        if (!chapterQuery.trim()) return true;
        const q = chapterQuery.trim().toLowerCase();
        return ch.title.toLowerCase().includes(q) || ch.summary.toLowerCase().includes(q);
      })
    : [];

  const filteredVocab = vocabList.filter((v) => {
    if (!vocabQuery.trim()) return true;
    const q = vocabQuery.trim().toLowerCase();
    return (
      v.term.toLowerCase().includes(q) ||
      v.meaning.toLowerCase().includes(q) ||
      (v.example ?? '').toLowerCase().includes(q)
    );
  });

  const tabs: {
    id: OverviewTab;
    label: string;
    count?: number;
    icon: typeof BookOpen;
    hidden?: boolean;
  }[] = [
    {
      id: 'chapters',
      label: 'Chapters',
      count: book ? (isOwner ? book.chapters.length : (book.chapterCount ?? book.chapters.length)) : 0,
      icon: BookOpen,
    },
    {
      id: 'quotes',
      label: 'Important Quotes',
      count: quotesList.length,
      icon: Quote,
    },
    {
      id: 'playbook',
      label: 'Life Playbook',
      count: lifeSteps.length,
      icon: Compass,
    },
    {
      id: 'vocabulary',
      label: 'Key Words',
      count: vocabList.length,
      icon: Languages,
    },
    {
      id: 'journal',
      label: 'Journal',
      count: book?.sessions?.length ?? 0,
      icon: Calendar,
      hidden: !isOwner || !book?.dbId,
    },
  ];

  return (
    <ModalDialog
      open={Boolean(book)}
      onClose={() => setActiveBookId(null)}
      canClose={!savingChapter && !addingChapter && !savingSession}
      labelledBy="book-detail-modal-title"
      panelClassName="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-hairline bg-surface p-6 shadow-modal animate-view"
    >
      {book && (
        <div className="space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 text-[11px] text-brand">
                  {book.category}
                </span>
                <span className="text-xs text-muted tabular-nums">
                  {book.currentPage}/{book.totalPages} pages ({pct}%)
                </span>
                {book.completedAt && (
                  <span className="rounded-md border border-mastery/35 bg-mastery/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-mastery">
                    Completed • {book.completedAt}
                  </span>
                )}
              </div>
              <h2 id="book-detail-modal-title" className="mt-2 font-display text-xl font-bold text-ink">
                {book.title}
              </h2>
              <p className="text-xs text-muted">by {book.author}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveBookId(null)}
              className="rounded-lg border border-hairline bg-obsidian p-1.5 text-muted hover:text-ink"
              aria-label="Close book modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Core Public Takeaway */}
          <div className="rounded-xl border border-hairline bg-obsidian p-4">
            <div className="text-[10.5px] uppercase tracking-wider text-brand">Core Overview &amp; Takeaway</div>
            <p className="mt-1 text-sm leading-relaxed text-ink">{book.publicTakeaway}</p>
          </div>

          {/* Section Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-hairline bg-obsidian p-1.5">
            {tabs
              .filter((t) => !t.hidden)
              .map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-brand text-brandInk font-semibold shadow-sm'
                        : 'text-muted hover:bg-surface hover:text-ink'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                    {tab.count !== undefined && tab.count > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
                          active ? 'bg-obsidian/20 text-brandInk' : 'bg-surface text-muted'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>

          {/* TAB 1: CHAPTER-BY-CHAPTER SUMMARY */}
          {activeTab === 'chapters' && (
            <div className="space-y-3">
              {isOwner ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-xs font-bold uppercase tracking-wider text-muted">
                      Chapter-by-Chapter Summary ({book.chapters.length})
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      {book.chapters.length > 5 && (
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted" />
                          <input
                            type="text"
                            value={chapterQuery}
                            onChange={(e) => setChapterQuery(e.target.value)}
                            placeholder="Filter chapters..."
                            className="w-44 rounded-lg border border-hairline bg-obsidian py-1 pl-7 pr-2.5 text-[11px] text-ink focus:border-brand focus:outline-none"
                          />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowAddChapter((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-lg bg-progress px-2.5 py-1 text-[11px] font-semibold text-obsidian transition hover:opacity-90"
                      >
                        {showAddChapter ? 'Close Form' : '+ Add Chapter Takeaway'}
                      </button>
                    </div>
                  </div>

                  {(showAddChapter || book.chapters.length === 0) && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!newChapTitle.trim() || !newChapSummary.trim()) return;
                        setAddingChapter(true);
                        const ok = await addBookTakeaway(book.id, newChapTitle.trim(), newChapSummary.trim());
                        setAddingChapter(false);
                        if (ok) {
                          setNewChapTitle('');
                          setNewChapSummary('');
                          setShowAddChapter(false);
                        }
                      }}
                      className="space-y-2.5 rounded-xl border border-progress/35 bg-obsidian p-3.5"
                    >
                      <div className="text-[11px] font-semibold text-progress">
                        New Chapter Takeaway for &ldquo;{book.title}&rdquo;
                      </div>
                      <div>
                        <label className="mb-1 block text-[10.5px] font-medium text-muted">
                          Chapter / Section Heading *
                        </label>
                        <input
                          required
                          type="text"
                          value={newChapTitle}
                          onChange={(e) => setNewChapTitle(e.target.value)}
                          placeholder="e.g., Ch. 1 — Key Principle"
                          className="w-full rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10.5px] font-medium text-muted">
                          Takeaway Summary *
                        </label>
                        <textarea
                          required
                          rows={2}
                          value={newChapSummary}
                          onChange={(e) => setNewChapSummary(e.target.value)}
                          placeholder="Write the core insight, quote, or lesson from this chapter..."
                          className="w-full rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        {book.chapters.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowAddChapter(false)}
                            className="rounded-lg border border-hairline bg-surface px-3 py-1 text-[11px] text-muted hover:text-ink"
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={addingChapter}
                          className="rounded-lg bg-progress px-3.5 py-1.5 text-[11px] font-semibold text-obsidian hover:opacity-90 disabled:opacity-60"
                        >
                          {addingChapter ? 'Saving...' : 'Save Chapter Takeaway'}
                        </button>
                      </div>
                    </form>
                  )}

                  {filteredChapters.length === 0 && book.chapters.length > 0 && (
                    <div className="rounded-xl border border-hairline bg-obsidian p-4 text-center text-xs text-muted">
                      No chapters match &ldquo;{chapterQuery}&rdquo;.
                    </div>
                  )}

                  {filteredChapters.map((ch, idx) => {
                    const isEditing = ch.id !== undefined && editingChapterId === ch.id;
                    return (
                      <div key={ch.id ?? `${ch.title}-${idx}`} className="rounded-xl border border-hairline bg-obsidian p-4">
                        {isEditing && ch.id !== undefined ? (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              if (!editTitle.trim() || !editSummary.trim()) return;
                              setSavingChapter(true);
                              const ok = await updateBookTakeaway(book, ch.id!, editTitle.trim(), editSummary.trim(), {
                                linkedNoteSlug: editNoteSlug,
                                linkedProjectSlug: editProjectSlug,
                              });
                              setSavingChapter(false);
                              if (ok) setEditingChapterId(null);
                            }}
                            className="space-y-2.5"
                          >
                            <input
                              required
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="w-full rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                            />
                            <textarea
                              required
                              rows={3}
                              value={editSummary}
                              onChange={(e) => setEditSummary(e.target.value)}
                              className="w-full rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                            />
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <input
                                type="text"
                                value={editNoteSlug}
                                onChange={(e) => setEditNoteSlug(e.target.value)}
                                placeholder="Link Vault note slug (optional)"
                                className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 font-mono text-[11px] text-ink focus:border-brand focus:outline-none"
                              />
                              <input
                                type="text"
                                value={editProjectSlug}
                                onChange={(e) => setEditProjectSlug(e.target.value)}
                                placeholder="Link Project slug (optional)"
                                className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 font-mono text-[11px] text-ink focus:border-brand focus:outline-none"
                              />
                            </div>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={savingChapter}
                                onClick={() => setEditingChapterId(null)}
                                className="rounded-lg border border-hairline bg-surface px-3 py-1 text-[11px] font-medium text-muted hover:text-ink"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={savingChapter}
                                className="rounded-lg bg-brand px-3 py-1 text-[11px] font-semibold text-brandInk hover:bg-brandHover hover:text-white disabled:opacity-60"
                              >
                                {savingChapter ? 'Saving...' : 'Save'}
                              </button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <div className="flex items-start justify-between gap-2">
                              <div className="font-display text-sm font-bold text-ink">{ch.title}</div>
                              {book.dbId && ch.id !== undefined && (
                                <div className="flex shrink-0 items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmDeleteChapterId(null);
                                      setEditingChapterId(ch.id!);
                                      setEditTitle(ch.title);
                                      setEditSummary(ch.summary);
                                      setEditNoteSlug(ch.linkedNoteSlug ?? '');
                                      setEditProjectSlug(ch.linkedProjectSlug ?? '');
                                    }}
                                    className="rounded-md border border-hairline bg-surface p-1 text-muted transition hover:border-brand/60 hover:text-brand"
                                    title="Edit chapter takeaway"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                  {confirmDeleteChapterId === ch.id ? (
                                    <div className="flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/10 px-1.5 py-0.5">
                                      <span className="text-[10px] font-medium text-rose-400">Delete?</span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setConfirmDeleteChapterId(null);
                                          deleteBookTakeaway(book, ch.id!);
                                        }}
                                        className="rounded bg-rose-500 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-rose-600"
                                      >
                                        Yes
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteChapterId(null)}
                                        className="rounded px-1 py-0.5 text-[10px] text-muted hover:text-ink"
                                      >
                                        No
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteChapterId(ch.id!)}
                                      className="rounded-md border border-hairline bg-surface p-1 text-muted transition hover:border-rose-500/50 hover:text-rose-400"
                                      title="Delete chapter takeaway"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-muted">{ch.summary}</p>
                            {(ch.linkedNoteSlug || ch.linkedProjectSlug) && (
                              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                {ch.linkedNoteSlug && (
                                  <Link
                                    href={`/vault/${ch.linkedNoteSlug}`}
                                    onClick={() => setActiveBookId(null)}
                                    className="inline-flex items-center gap-1 rounded-md border border-brand/35 bg-brand/10 px-2 py-0.5 font-mono text-[10px] font-medium text-brand hover:bg-brand hover:text-brandInk"
                                  >
                                    Vault: /{ch.linkedNoteSlug}
                                  </Link>
                                )}
                                {ch.linkedProjectSlug && (
                                  <Link
                                    href={`/projects/${ch.linkedProjectSlug}`}
                                    onClick={() => setActiveBookId(null)}
                                    className="inline-flex items-center gap-1 rounded-md border border-mastery/35 bg-mastery/10 px-2 py-0.5 font-mono text-[10px] font-medium text-mastery hover:bg-mastery hover:text-obsidian"
                                  >
                                    Project: /{ch.linkedProjectSlug}
                                  </Link>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}

                  {linkedDsa.length > 0 && (
                    <div className="border-t border-hairline pt-4">
                      <div className="flex items-center gap-1.5 text-[11px] text-mastery">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Linked DSA &amp; Tech Vault Entries (pgvector Cosine Match)</span>
                      </div>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {linkedDsa.map((dsa) => (
                          <button
                            key={dsa.id}
                            type="button"
                            onClick={() => {
                              setActiveBookId(null);
                              navigateToTarget('dsa', dsa.id);
                            }}
                            className="flex items-center justify-between rounded-xl border border-hairline bg-obsidian p-3 text-left transition hover:border-brand"
                          >
                            <div>
                              <div className="text-xs font-semibold text-ink">{dsa.title}</div>
                              <div className="text-[10px] text-muted">
                                {dsa.topic} • {dsa.timeComplexity}
                              </div>
                            </div>
                            <ArrowRight className="h-3.5 w-3.5 text-brand" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col justify-between gap-3 rounded-xl border border-progress/35 bg-obsidian p-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-progress" />
                    <div>
                      <div className="text-xs font-bold text-ink">Chapter-by-Chapter Personal Notes Locked</div>
                      <p className="mt-0.5 text-[11px] text-muted">
                        Full chapter-by-chapter summaries ({book.chapterCount ?? book.chapters.length} entries) and
                        reading journal sessions are private to Owner Mode. You can still browse Important Quotes, Life
                        Playbook, and Key Words above.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/login"
                    onClick={() => setActiveBookId(null)}
                    className="shrink-0 rounded-lg bg-brand px-3.5 py-2 text-center text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white"
                  >
                    Owner Login
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: IMPORTANT QUOTES */}
          {activeTab === 'quotes' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-muted">
                  Important Quotes &amp; Reflections ({quotesList.length})
                </h3>
              </div>
              {quotesList.length === 0 ? (
                <div className="rounded-xl border border-hairline bg-obsidian p-5 text-center text-xs text-muted">
                  No important quotes added for this book yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {quotesList.map((item, idx) => (
                    <blockquote
                      key={`${idx}-${item.quote.slice(0, 24)}`}
                      className="rounded-xl border border-hairline border-l-2 border-l-brand bg-obsidian p-4"
                    >
                      <p className="text-xs italic leading-relaxed text-ink">&ldquo;{item.quote}&rdquo;</p>
                      {item.context && (
                        <div className="mt-2 text-[11px] leading-relaxed text-muted">{item.context}</div>
                      )}
                    </blockquote>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: HOW TO IMPLEMENT IN LIFE (ACTION PLAYBOOK) */}
          {activeTab === 'playbook' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-muted">
                  How to Implement in Life — Action Playbook ({lifeSteps.length} Steps)
                </h3>
              </div>
              {lifeSteps.length === 0 ? (
                <div className="rounded-xl border border-hairline bg-obsidian p-5 text-center text-xs text-muted">
                  No life implementation playbook added for this book yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {lifeSteps.map((step, idx) => (
                    <div
                      key={`${step.step}-${idx}`}
                      className="flex flex-col justify-between rounded-xl border border-hairline bg-obsidian p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-mastery/15 px-2 py-0.5 font-mono text-[10.5px] font-bold text-mastery">
                            STEP {step.step || String(idx + 1).padStart(2, '0')}
                          </span>
                          {step.cadence && (
                            <span className="rounded-md border border-hairline bg-surface px-2 py-0.5 text-[10px] font-medium text-brand">
                              {step.cadence}
                            </span>
                          )}
                        </div>
                        <h4 className="mt-2 font-display text-sm font-bold text-ink">{step.title}</h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted">{step.action}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: IMPORTANT WORDS & THEIR MEANINGS */}
          {activeTab === 'vocabulary' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-muted">
                  Important Words, Concepts &amp; Meanings ({vocabList.length})
                </h3>
                {vocabList.length > 6 && (
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted" />
                    <input
                      type="text"
                      value={vocabQuery}
                      onChange={(e) => setVocabQuery(e.target.value)}
                      placeholder="Filter terms..."
                      className="w-44 rounded-lg border border-hairline bg-obsidian py-1 pl-7 pr-2.5 text-[11px] text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                )}
              </div>
              {vocabList.length === 0 ? (
                <div className="rounded-xl border border-hairline bg-obsidian p-5 text-center text-xs text-muted">
                  No key vocabulary or concepts added for this book yet.
                </div>
              ) : filteredVocab.length === 0 ? (
                <div className="rounded-xl border border-hairline bg-obsidian p-4 text-center text-xs text-muted">
                  No terms match &ldquo;{vocabQuery}&rdquo;.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {filteredVocab.map((item, idx) => (
                    <div
                      key={`${item.term}-${idx}`}
                      className="rounded-xl border border-hairline bg-obsidian p-4"
                    >
                      <div className="font-display text-sm font-bold text-brand">{item.term}</div>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink/90">{item.meaning}</p>
                      {item.example && (
                        <div className="mt-2 rounded-lg border border-hairline bg-surface/70 px-2.5 py-1.5 text-[11px] text-muted">
                          <span className="font-semibold text-mastery">In Practice:</span> {item.example}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: READING JOURNAL (OWNER ONLY) */}
          {activeTab === 'journal' && isOwner && book.dbId && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-muted">
                  Reading Journal — Dated Sessions ({book.sessions?.length ?? 0})
                </h3>
                {book.completedAt && (
                  <span className="rounded-md border border-mastery/35 bg-mastery/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-mastery">
                    Completed on {book.completedAt}
                  </span>
                )}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const pages = Math.max(1, parseInt(sessionPagesStr, 10) || 1);
                  const mins = Math.max(1, parseInt(sessionMinsStr, 10) || 15);
                  setSavingSession(true);
                  const ok = await logBookSession(book, {
                    sessionDate,
                    pagesRead: pages,
                    minutes: mins,
                    note: sessionNote.trim(),
                  });
                  if (ok && syncToReadingHabit && readingHabit) {
                    const habitSummary = `Read +${pages}p of "${book.title}"${
                      sessionNote.trim() ? ` — ${sessionNote.trim()}` : ''
                    }`;
                    await logHabitSession(readingHabit.id, mins, habitSummary, {
                      sessionDate,
                    });
                  }
                  setSavingSession(false);
                  if (ok) setSessionNote('');
                }}
                className="space-y-3 rounded-xl border border-hairline bg-obsidian p-3.5"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-[10.5px] font-medium text-muted">Session Date</label>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setSessionDate(isoOffset(0))}
                          className={`rounded px-1.5 py-0.5 text-[9.5px] font-medium ${
                            sessionDate === isoOffset(0)
                              ? 'bg-brand/20 text-brand'
                              : 'bg-surface text-muted hover:text-ink'
                          }`}
                        >
                          Today
                        </button>
                        <button
                          type="button"
                          onClick={() => setSessionDate(isoOffset(-1))}
                          className={`rounded px-1.5 py-0.5 text-[9.5px] font-medium ${
                            sessionDate === isoOffset(-1)
                              ? 'bg-brand/20 text-brand'
                              : 'bg-surface text-muted hover:text-ink'
                          }`}
                        >
                          Yest.
                        </button>
                      </div>
                    </div>
                    <input
                      type="date"
                      required
                      value={sessionDate}
                      onChange={(e) => setSessionDate(e.target.value)}
                      className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-[10.5px] font-medium text-muted">Pages Read</label>
                      <div className="flex gap-1">
                        {['10', '20', '30'].map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setSessionPagesStr(p)}
                            className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] ${
                              sessionPagesStr === p
                                ? 'bg-mastery text-obsidian font-semibold'
                                : 'bg-surface text-muted hover:text-ink'
                            }`}
                          >
                            +{p}p
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={2000}
                      required
                      value={sessionPagesStr}
                      onChange={(e) => setSessionPagesStr(e.target.value)}
                      placeholder="e.g. 20"
                      className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 font-mono text-xs text-ink tabular-nums focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-[10.5px] font-medium text-muted">Minutes Spent</label>
                      <div className="flex gap-1">
                        {['15', '30', '45'].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setSessionMinsStr(m)}
                            className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] ${
                              sessionMinsStr === m
                                ? 'bg-brand text-brandInk font-semibold'
                                : 'bg-surface text-muted hover:text-ink'
                            }`}
                          >
                            {m}m
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={600}
                      required
                      value={sessionMinsStr}
                      onChange={(e) => setSessionMinsStr(e.target.value)}
                      placeholder="e.g. 30"
                      className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 font-mono text-xs text-ink tabular-nums focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label className="mb-1 block text-[10.5px] font-medium text-muted">
                      Reading Note (optional)
                    </label>
                    <input
                      type="text"
                      value={sessionNote}
                      onChange={(e) => setSessionNote(e.target.value)}
                      placeholder="e.g., Finished Ch. 2 — key insight logged"
                      className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingSession}
                    className="shrink-0 rounded-lg bg-brand px-4 py-1.5 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white disabled:opacity-60"
                  >
                    {savingSession
                      ? 'Saving...'
                      : `+ Log (${book.currentPage} → ${Math.min(
                          book.totalPages,
                          book.currentPage + (parseInt(sessionPagesStr, 10) || 0)
                        )}/${book.totalPages}p)`}
                  </button>
                </div>

                {readingHabit && (
                  <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-hairline bg-surface/70 px-3 py-2 text-[11px]">
                    <span className="text-muted">
                      ⚡ Also log <strong className="text-ink">{parseInt(sessionMinsStr, 10) || 30}m</strong> to{' '}
                      <strong className="text-mastery">{readingHabit.name}</strong> habit &amp; heatmap
                    </span>
                    <input
                      type="checkbox"
                      checked={syncToReadingHabit}
                      onChange={(e) => setSyncToReadingHabit(e.target.checked)}
                      className="h-3.5 w-3.5 shrink-0 accent-brand"
                    />
                  </label>
                )}
              </form>

              {book.sessions && book.sessions.length > 0 && (
                <div className="space-y-1.5">
                  {book.sessions.slice(0, 8).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-hairline bg-obsidian px-3 py-2 text-[11px]"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-semibold text-brand">{s.sessionDate}</span>
                        <span className="mx-1.5 text-muted">•</span>
                        <span className="font-semibold text-mastery tabular-nums">+{s.pagesRead}p</span>
                        <span className="mx-1 text-muted">({s.minutes}m)</span>
                        {s.note && <span className="ml-1.5 text-muted">— {s.note}</span>}
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteBookSession(book, s.id)}
                        className="shrink-0 rounded p-1 text-muted hover:text-rose-400"
                        title="Delete reading session"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </ModalDialog>
  );
}
