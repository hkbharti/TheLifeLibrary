'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Eye, FileText, Lock, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { BookItem } from '../lib/hub-data';
import { useHub, type NewBookInput } from './hub-provider';
import { ApiOutageBanner } from './api-outage-banner';
import { ModalDialog } from './modals/modal-dialog';

const BOOK_ACCENT_COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EC4899', '#06B6D4', '#8B5CF6'];

type BookSectionFilter = 'All' | 'Self-Help' | 'Programming' | 'Fiction' | 'Non-Fiction';

function matchesBookSection(book: BookItem, section: BookSectionFilter): boolean {
  if (section === 'All') return true;
  const cat = (book.category ?? '').toLowerCase();
  const isFiction = /\bfiction\b/.test(cat) && !/non[\s-]?fiction/.test(cat);
  const isProgramming =
    /programming|distributed|java|systems|os|ai|nlp|engineering|software|computer|database|algorithm|devops|code|tech/.test(
      cat
    );
  const isSelfHelp =
    /self[\s-]?help|productivity|personal development|habits|psychology|philosophy|decision|mindset|wealth|entrepreneurship/.test(
      cat
    );

  if (section === 'Fiction') return isFiction;
  if (section === 'Programming') return isProgramming;
  if (section === 'Self-Help') return isSelfHelp;
  // Non-Fiction includes explicit Non-Fiction books as well as all non-fiction domains
  return !isFiction;
}

export default function BooksWorkspace({
  initialBooks,
  initialBooksUnavailable = false,
}: {
  initialBooks?: BookItem[];
  initialBooksUnavailable?: boolean;
}) {
  const {
    books: ctxBooks,
    booksUnavailable: ctxBooksUnavailable,
    libraryHydrated,
    isOwner,
    setActiveBookId,
    incrementBookPages,
    updateBook,
    deleteBook,
    setAdminModal,
  } = useHub();
  const books = libraryHydrated ? ctxBooks : (initialBooks ?? ctxBooks);
  const booksUnavailable = libraryHydrated ? ctxBooksUnavailable : initialBooksUnavailable;
  const [filter, setFilter] = useState<'All' | 'Reading' | 'Completed' | 'Queued'>('All');
  const [sectionFilter, setSectionFilter] = useState<BookSectionFilter>('All');
  const [editingBook, setEditingBook] = useState<BookItem | null>(null);
  const [form, setForm] = useState<NewBookInput>({
    title: '',
    author: '',
    category: 'Distributed Systems',
    status: 'Reading',
    currentPage: 0,
    totalPages: 300,
    rating: 5,
    accentColor: '#6366F1',
    publicTakeaway: '',
    quote: '',
  });
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [curPageStr, setCurPageStr] = useState('0');
  const [totPagesStr, setTotPagesStr] = useState('300');

  useEffect(() => {
    if (!editingBook) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setEditingBook(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [editingBook, saving]);

  function openEditBook(book: BookItem) {
    setEditingBook(book);
    setForm({
      title: book.title,
      author: book.author,
      category: book.category,
      status: book.status,
      currentPage: book.currentPage,
      totalPages: book.totalPages,
      rating: book.rating,
      accentColor: book.accentColor,
      publicTakeaway: book.publicTakeaway,
      quote: book.quote,
    });
    setCurPageStr(String(book.currentPage));
    setTotPagesStr(String(book.totalPages));
  }

  async function handleSaveBook(e: React.FormEvent) {
    e.preventDefault();
    if (!editingBook || !form.title.trim() || !form.author.trim()) return;
    const totalPages = Math.max(1, parseInt(totPagesStr, 10) || 300);
    const currentPage = Math.max(0, Math.min(totalPages, parseInt(curPageStr, 10) || 0));
    setSaving(true);
    const ok = await updateBook(editingBook, {
      ...form,
      title: form.title.trim(),
      author: form.author.trim(),
      category: form.category.trim() || 'Engineering',
      currentPage,
      totalPages,
      publicTakeaway: form.publicTakeaway.trim(),
      quote: form.quote.trim(),
    });
    setSaving(false);
    if (ok) setEditingBook(null);
  }

  const filtered = books.filter(
    (b) => (filter === 'All' || b.status === filter) && matchesBookSection(b, sectionFilter)
  );

  const sectionCounts: Record<BookSectionFilter, number> = {
    All: books.length,
    'Self-Help': books.filter((b) => matchesBookSection(b, 'Self-Help')).length,
    Programming: books.filter((b) => matchesBookSection(b, 'Programming')).length,
    Fiction: books.filter((b) => matchesBookSection(b, 'Fiction')).length,
    'Non-Fiction': books.filter((b) => matchesBookSection(b, 'Non-Fiction')).length,
  };

  return (
    <section className="animate-view space-y-5">
      {booksUnavailable && <ApiOutageBanner section="Bookshelf" />}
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

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center gap-1.5 rounded-xl border border-hairline bg-obsidian p-1">
            {(
              [
                ['All', `All (${books.length})`],
                ['Reading', 'Reading'],
                ['Queued', 'Queued'],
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
          {isOwner && (
            <button
              type="button"
              onClick={() => setAdminModal('book')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-progress px-3.5 py-2 text-xs font-semibold text-obsidian transition hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Book / Takeaway
            </button>
          )}
        </div>
      </div>

      {/* Section / Genre Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-hairline bg-surface px-4 py-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Book Sections</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['All', 'All Sections'],
              ['Self-Help', 'Self-Help'],
              ['Programming', 'Programming'],
              ['Fiction', 'Fiction'],
              ['Non-Fiction', 'Non-Fiction'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSectionFilter(key)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                sectionFilter === key
                  ? 'border-brand bg-brand/15 font-semibold text-brand'
                  : 'border-hairline bg-obsidian text-muted hover:border-brand/40 hover:text-ink'
              }`}
            >
              <span>{label}</span>
              <span className="rounded-full bg-surface px-1.5 py-0.2 text-[10px] tabular-nums text-muted">
                {sectionCounts[key]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-hairline bg-surface p-8 text-center">
          <p className="text-sm font-medium text-ink">No books in this section yet.</p>
          <p className="mt-1 text-xs text-muted">
            Switch filters above{isOwner ? ' or click "+ Add Book / Takeaway" to add one.' : '.'}
          </p>
        </div>
      ) : (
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
                        {isDone ? (book.completedAt ? `Completed • ${book.completedAt}` : 'Completed') : book.status === 'Queued' ? 'Queued' : 'Currently Reading'}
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

                {/* Complete Overview section counts */}
                {((book.chapterCount ?? book.chapters.length) > 0 ||
                  (book.importantQuotes?.length ?? 0) > 0 ||
                  (book.lifeImplementation?.length ?? 0) > 0 ||
                  (book.keyVocabulary?.length ?? 0) > 0) && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px] text-muted">
                    {(book.chapterCount ?? book.chapters.length) > 0 && (
                      <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5">
                        {book.chapterCount ?? book.chapters.length} Chapters
                      </span>
                    )}
                    {(book.importantQuotes?.length ?? 0) > 0 && (
                      <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5">
                        {book.importantQuotes!.length} Quotes
                      </span>
                    )}
                    {(book.lifeImplementation?.length ?? 0) > 0 && (
                      <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5">
                        {book.lifeImplementation!.length} Life Steps
                      </span>
                    )}
                    {(book.keyVocabulary?.length ?? 0) > 0 && (
                      <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5">
                        {book.keyVocabulary!.length} Key Terms
                      </span>
                    )}
                  </div>
                )}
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
                      Complete Overview ({book.chapters.length} Ch.)
                    </button>
                    <div className="flex items-center gap-2">
                      {!isDone ? (
                        <button
                          type="button"
                          onClick={() => incrementBookPages(book.id, 15)}
                          className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-obsidian px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-mastery/60 hover:text-mastery"
                        >
                          +15 Pages
                        </button>
                      ) : (
                        <span className="text-[11px] text-mastery">✓ Completed &amp; Saved</span>
                      )}
                      {book.dbId && (
                        <button
                          type="button"
                          onClick={() => openEditBook(book)}
                          className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-obsidian px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-brand/60 hover:text-brand"
                          title={`Edit ${book.title}`}
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                      )}
                      {book.dbId &&
                        (confirmDeleteId === book.dbId ? (
                          <div className="flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1">
                            <span className="text-[11px] font-medium text-rose-400">Delete?</span>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                deleteBook(book);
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
                            onClick={() => setConfirmDeleteId(book.dbId!)}
                            className="rounded-lg border border-hairline bg-obsidian p-1.5 text-muted transition hover:border-rose-500/50 hover:text-rose-400"
                            title={`Remove ${book.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ))}
                    </div>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveBookId(book.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
                    >
                      <Eye className="h-3.5 w-3.5 text-brand" />
                      View Book Overview
                    </button>
                    <span className="inline-flex items-center gap-1 rounded-md border border-progress/30 bg-progress/10 px-2 py-0.5 text-[10px] font-medium text-progress">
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
      )}

      {/* EDIT BOOK MODAL (PORTALED TO VIEWPORT BODY) */}
      {isOwner && typeof document !== 'undefined' &&
        createPortal(
          <ModalDialog
            open={Boolean(editingBook)}
            onClose={() => setEditingBook(null)}
            canClose={!saving}
            labelledBy="edit-book-modal-title"
            panelClassName="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal animate-view"
          >
            {editingBook && (
              <>
                <div className="flex shrink-0 items-center justify-between border-b border-hairline px-6 py-4">
                  <div>
                    <h2 id="edit-book-modal-title" className="font-display text-base font-bold text-ink">
                      Edit Book Details
                    </h2>
                  <p className="text-xs text-muted">
                    Persisted to PostgreSQL via <code className="font-mono">/api/owner/books/{editingBook.dbId}</code>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setEditingBook(null)}
                  className="rounded-lg p-1.5 text-muted hover:bg-obsidian hover:text-ink"
                  aria-label="Close edit book modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveBook} className="space-y-3.5 overflow-y-auto p-6">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Book Title *</label>
                    <input
                      required
                      type="text"
                      value={form.title}
                      onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Author *</label>
                    <input
                      required
                      type="text"
                      value={form.author}
                      onChange={(e) => setForm((prev) => ({ ...prev, author: e.target.value }))}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Category</label>
                    <input
                      type="text"
                      value={form.category}
                      onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Status</label>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, status: e.target.value as NewBookInput['status'] }))
                      }
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    >
                      <option value="Reading">Reading</option>
                      <option value="Queued">Queued</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Rating (1-5)</label>
                    <select
                      value={form.rating}
                      onChange={(e) => setForm((prev) => ({ ...prev, rating: Number(e.target.value) }))}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    >
                      {[5, 4, 3, 2, 1].map((r) => (
                        <option key={r} value={r}>
                          {'★'.repeat(r)} ({r})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Current Page</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={parseInt(totPagesStr, 10) || 3000}
                      value={curPageStr}
                      onChange={(e) => setCurPageStr(e.target.value)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink tabular-nums focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Total Pages</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={totPagesStr}
                      onChange={(e) => setTotPagesStr(e.target.value)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink tabular-nums focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="mb-1 block text-[11px] font-medium text-muted">Spine Accent</label>
                    <div className="flex items-center gap-1.5 pt-1">
                      {BOOK_ACCENT_COLORS.map((color) => (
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

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Core Public Takeaway</label>
                  <textarea
                    rows={2}
                    value={form.publicTakeaway}
                    onChange={(e) => setForm((prev) => ({ ...prev, publicTakeaway: e.target.value }))}
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Memorable Quote</label>
                  <textarea
                    rows={2}
                    value={form.quote}
                    onChange={(e) => setForm((prev) => ({ ...prev, quote: e.target.value }))}
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-hairline pt-4">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setEditingBook(null)}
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
    </section>
  );
}
