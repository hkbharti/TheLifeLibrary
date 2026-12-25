'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  GitCompare,
  History,
  KeyRound,
  Lightbulb,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  highlightCodeHtml,
  VAULT_CATEGORIES,
} from '../lib/hub-data';
import type { Note, NotePayload, NoteRevision } from '../lib/vault';
import { useHub } from './hub-provider';
import { ModalDialog } from './modals/modal-dialog';
import { CodeBlock, MarkdownProse } from './rich-content';
import VaultExportButton from './vault-export-button';
import { VaultRevisionDiff } from './vault-revision-diff';

function DiffBadge({ diff }: { diff: 'Easy' | 'Medium' | 'Hard' }) {
  if (diff === 'Easy') {
    return (
      <span className="rounded-md border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10px] font-semibold text-mastery">
        Easy
      </span>
    );
  }
  if (diff === 'Hard') {
    return (
      <span className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-400">
        Hard
      </span>
    );
  }
  return (
    <span className="rounded-md border border-progress/30 bg-progress/10 px-2 py-0.5 text-[10px] font-semibold text-progress">
      Medium
    </span>
  );
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

type NoteFormState = {
  slug: string;
  title: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  timeComplexity: string;
  spaceComplexity: string;
  body: string;
  edgeCases: string;
  tagsText: string;
  code: string;
  pythonCode: string;
  published: boolean;
};

function emptyNoteForm(): NoteFormState {
  return {
    slug: '',
    title: '',
    topic: 'Dynamic Programming',
    difficulty: 'Medium',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(1)',
    body: '',
    edgeCases: '',
    tagsText: '',
    code: '',
    pythonCode: '',
    published: false,
  };
}

function fromNote(n: Note): NoteFormState {
  return {
    slug: n.slug,
    title: n.title,
    topic: n.topic,
    difficulty: n.difficulty ?? 'Medium',
    timeComplexity: n.timeComplexity ?? '',
    spaceComplexity: n.spaceComplexity ?? '',
    body: n.body,
    edgeCases: n.edgeCases ?? '',
    tagsText: (n.tags ?? []).join(', '),
    code: n.code ?? '',
    pythonCode: n.pythonCode ?? '',
    published: n.published !== false,
  };
}

type SavedLocalDraft = {
  form: NoteFormState;
  savedAt: string;
  baseVersion?: number;
};

function draftStorageKey(noteId: number | null): string {
  return `thelifelibrary:vault-draft:${noteId !== null ? `note-${noteId}` : 'new'}`;
}

function readLocalDraft(noteId: number | null): SavedLocalDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(draftStorageKey(noteId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedLocalDraft;
    if (!parsed || typeof parsed !== 'object' || !parsed.form) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeLocalDraft(noteId: number | null, draft: SavedLocalDraft): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(draftStorageKey(noteId), JSON.stringify(draft));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

function clearLocalDraft(noteId: number | null): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(draftStorageKey(noteId));
  } catch {
    // Ignore
  }
}

function formsEqual(a: NoteFormState, b: NoteFormState): boolean {
  return (
    a.slug === b.slug &&
    a.title === b.title &&
    a.topic === b.topic &&
    a.difficulty === b.difficulty &&
    a.timeComplexity === b.timeComplexity &&
    a.spaceComplexity === b.spaceComplexity &&
    a.body === b.body &&
    a.edgeCases === b.edgeCases &&
    a.tagsText === b.tagsText &&
    a.code === b.code &&
    a.pythonCode === b.pythonCode &&
    a.published === b.published
  );
}

export default function VaultWorkspace({
  publishedNotes,
  isSampleMode,
}: {
  publishedNotes: Note[] | null;
  isSampleMode: boolean;
}) {
  const router = useRouter();
  const {
    isOwner,
    dsaEntries,
    selectedDsaId,
    setSelectedDsaId,
    copyToClipboard,
    showToast,
    navigateToTarget,
  } = useHub();

  const [dbNotes, setDbNotes] = useState<Note[] | null>(publishedNotes);
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<string>('All');
  const [codeLang, setCodeLang] = useState<'java' | 'python'>('java');
  const [lockedTitle, setLockedTitle] = useState<string>('Recruiter Overview Mode Active');

  // Note Editor Modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingVersion, setEditingVersion] = useState<number | undefined>(undefined);
  const [baselineForm, setBaselineForm] = useState<NoteFormState>(emptyNoteForm());
  const [slugTouched, setSlugTouched] = useState(false);
  const [previewTab, setPreviewTab] = useState<'write' | 'preview' | 'history'>('write');
  const [revisions, setRevisions] = useState<NoteRevision[]>([]);
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [comparingRevId, setComparingRevId] = useState<number | null>(null);
  const [restoringRevId, setRestoringRevId] = useState<number | null>(null);
  const [form, setForm] = useState<NoteFormState>(emptyNoteForm());
  const [recoverableDraft, setRecoverableDraft] = useState<SavedLocalDraft | null>(null);
  const [autosavedAt, setAutosavedAt] = useState<string | null>(null);
  const [conflictDetected, setConflictDetected] = useState(false);
  const [reloadingLatest, setReloadingLatest] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  useEffect(() => {
    setDbNotes(publishedNotes);
  }, [publishedNotes]);

  useEffect(() => {
    if (!editorOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [editorOpen]);

  // Debounced local draft autosave whenever the owner modifies an open note
  useEffect(() => {
    if (!editorOpen || recoverableDraft) return;
    if (formsEqual(form, baselineForm)) {
      return;
    }
    const timer = setTimeout(() => {
      const savedAt = new Date().toISOString();
      writeLocalDraft(editingId, {
        form,
        savedAt,
        baseVersion: editingVersion,
      });
      setAutosavedAt(savedAt);
    }, 600);
    return () => clearTimeout(timer);
  }, [editorOpen, editingId, editingVersion, form, baselineForm, recoverableDraft]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dsaEntries.filter((item) => {
      const matchTopic = topic === 'All' || item.topic === topic;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.publicSummary.toLowerCase().includes(q) ||
        (isOwner && item.approach.toLowerCase().includes(q)) ||
        item.keywords.some((k) => k.includes(q));
      return matchTopic && matchQuery;
    });
  }, [dsaEntries, topic, query, isOwner]);

  const activeEntry = useMemo(
    () => filtered.find((d) => d.id === selectedDsaId) ?? filtered[0] ?? dsaEntries[0],
    [filtered, selectedDsaId, dsaEntries]
  );

  const filteredDbNotes = useMemo(() => {
    if (!dbNotes) return null;
    const q = query.trim().toLowerCase();
    return dbNotes.filter((n) => {
      const matchTopic = topic === 'All' || n.topic.toLowerCase() === topic.toLowerCase();
      const matchQuery =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.topic.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        (n.tags ?? []).some((t) => t.toLowerCase().includes(q));
      return matchTopic && matchQuery;
    });
  }, [dbNotes, query, topic]);

  function openCreateNote() {
    const base = emptyNoteForm();
    const saved = readLocalDraft(null);
    setEditingId(null);
    setEditingVersion(undefined);
    setBaselineForm(base);
    setSlugTouched(false);
    setPreviewTab('write');
    setRevisions([]);
    setComparingRevId(null);
    setForm(base);
    setRecoverableDraft(saved && !formsEqual(saved.form, base) ? saved : null);
    setAutosavedAt(null);
    setConflictDetected(false);
    setFormError(null);
    setEditorOpen(true);
  }

  function openEditNote(note: Note) {
    if (!note.id) return;
    const base = fromNote(note);
    const saved = readLocalDraft(note.id);
    setEditingId(note.id);
    setEditingVersion(note.version);
    setBaselineForm(base);
    setSlugTouched(true);
    setPreviewTab('write');
    setRevisions([]);
    setComparingRevId(null);
    setForm(base);
    setRecoverableDraft(saved && !formsEqual(saved.form, base) ? saved : null);
    setAutosavedAt(null);
    setConflictDetected(false);
    setFormError(null);
    setEditorOpen(true);
  }

  function handleRecoverDraft() {
    if (!recoverableDraft) return;
    setForm(recoverableDraft.form);
    if (recoverableDraft.form.slug) setSlugTouched(true);
    setAutosavedAt(recoverableDraft.savedAt);
    setRecoverableDraft(null);
    showToast('Recovered interrupted local draft');
  }

  function handleDiscardDraft() {
    clearLocalDraft(editingId);
    setRecoverableDraft(null);
    setAutosavedAt(null);
    showToast('Discarded local draft');
  }

  async function handleReloadLatestFromServer() {
    if (!editingId) return;
    setReloadingLatest(true);
    try {
      const res = await fetch('/api/owner/notes', { cache: 'no-store' });
      if (!res.ok) {
        showToast('Could not reload latest notes from server');
        return;
      }
      const list = (await res.json()) as Note[];
      const latest = list.find((n) => n.id === editingId);
      if (!latest) {
        showToast('This note no longer exists on the server');
        return;
      }
      setDbNotes(list);
      const base = fromNote(latest);
      setEditingVersion(latest.version);
      setBaselineForm(base);
      setForm(base);
      setConflictDetected(false);
      setFormError(null);
      showToast(`Loaded latest server version (v${latest.version ?? 1})`);
    } finally {
      setReloadingLatest(false);
    }
  }

  async function loadRevisions(noteId: number) {
    setLoadingRevisions(true);
    try {
      const res = await fetch(`/api/owner/notes/${noteId}/revisions`);
      if (res.ok) {
        const data = (await res.json()) as NoteRevision[];
        setRevisions(Array.isArray(data) ? data : []);
      }
    } finally {
      setLoadingRevisions(false);
    }
  }

  async function handleRestoreRevision(rev: NoteRevision) {
    if (!editingId) return;
    setRestoringRevId(rev.id);
    try {
      const res = await fetch(`/api/owner/notes/${editingId}/revisions/${rev.id}/restore`, {
        method: 'POST',
      });
      if (!res.ok) {
        showToast('Failed to restore revision');
        return;
      }
      const restored = (await res.json()) as Note;
      const base = fromNote(restored);
      setDbNotes((prev) => (prev ?? []).map((n) => (n.id === restored.id ? restored : n)));
      setEditingVersion(restored.version);
      setBaselineForm(base);
      setForm(base);
      clearLocalDraft(editingId);
      setAutosavedAt(null);
      setRecoverableDraft(null);
      setComparingRevId(null);
      setPreviewTab('write');
      showToast(`Restored "${restored.title}" from revision #${rev.id}`);
      router.refresh();
    } finally {
      setRestoringRevId(null);
    }
  }

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    const payload: NotePayload = {
      slug: (form.slug.trim() || slugify(form.title)).toLowerCase(),
      title: form.title.trim(),
      topic: form.topic.trim(),
      body: form.body.trim(),
      code: form.code.trim() || null,
      pythonCode: form.pythonCode.trim() || null,
      difficulty: form.difficulty,
      timeComplexity: form.timeComplexity.trim(),
      spaceComplexity: form.spaceComplexity.trim(),
      edgeCases: form.edgeCases.trim(),
      tags: form.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      published: form.published,
      expectedVersion: editingId ? editingVersion : undefined,
    };

    try {
      const url = editingId ? `/api/owner/notes/${editingId}` : '/api/owner/notes';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let msg = `Request failed (${res.status})`;
        if (res.status === 409) {
          setConflictDetected(true);
          msg =
            'Conflict: a newer edit exists on the server (another tab updated this note) or the slug is already in use. Your draft is safely autosaved locally — reload the latest server version before saving.';
        }
        if (res.status === 401 || res.status === 403) msg = 'Owner session expired. Please sign in again.';
        setFormError(msg);
        return;
      }

      const saved = (await res.json()) as Note;
      clearLocalDraft(editingId);
      setAutosavedAt(null);
      setRecoverableDraft(null);
      setConflictDetected(false);
      setDbNotes((prev) => {
        const list = prev ?? [];
        return editingId ? list.map((n) => (n.id === saved.id ? saved : n)) : [saved, ...list];
      });
      setEditorOpen(false);
      showToast(
        editingId
          ? `Updated "${saved.title}" in PostgreSQL`
          : saved.published
          ? `Published "${saved.title}" to Vault`
          : `Saved draft "${saved.title}" to PostgreSQL`
      );
      router.refresh();
    } catch {
      setFormError('Network error while contacting Spring API.');
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(note: Note) {
    if (!note.id) return;
    setBusyId(note.id);
    try {
      const payload: NotePayload = {
        slug: note.slug,
        title: note.title,
        topic: note.topic,
        body: note.body,
        code: note.code ?? null,
        pythonCode: note.pythonCode ?? null,
        difficulty: note.difficulty ?? 'Medium',
        timeComplexity: note.timeComplexity ?? '',
        spaceComplexity: note.spaceComplexity ?? '',
        edgeCases: note.edgeCases ?? '',
        tags: note.tags ?? [],
        published: note.published === false,
      };
      const res = await fetch(`/api/owner/notes/${note.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        showToast('Could not update note publication status');
        return;
      }
      const updated = (await res.json()) as Note;
      setDbNotes((prev) => (prev ?? []).map((n) => (n.id === updated.id ? updated : n)));
      showToast(updated.published ? `Published "${updated.title}"` : `Withdrew "${updated.title}" to Drafts`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteNote(note: Note) {
    if (!note.id) return;
    setBusyId(note.id);
    try {
      const res = await fetch(`/api/owner/notes/${note.id}`, { method: 'DELETE' });
      if (!res.ok) {
        showToast('Failed to delete note');
        return;
      }
      setDbNotes((prev) => (prev ?? []).filter((n) => n.id !== note.id));
      setConfirmDeleteId(null);
      showToast(`Deleted "${note.title}"`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="animate-view space-y-5">
      {/* Top Search & Domain Filter Bar */}
      <div className="space-y-3 rounded-2xl border border-hairline bg-surface p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search DSA solutions, SQL tuning, NLP pipelines, Big-O..."
              className="w-full rounded-xl border border-hairline bg-obsidian py-2 pl-9 pr-3 text-xs text-ink placeholder-muted focus:border-brand focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`rounded-md border px-2.5 py-1 text-[10.5px] font-semibold ${
                isOwner
                  ? 'border-mastery/35 bg-mastery/15 text-mastery'
                  : 'border-brand/30 bg-brand/10 text-brand'
              }`}
            >
              {isOwner ? 'OWNER FULL WORKBENCH' : 'RECRUITER OVERVIEW'}
            </span>
            <div className="text-xs text-muted tabular-nums">
              Showing <span className="font-semibold text-ink">{filtered.length}</span> patterns
            </div>
            {isOwner && !isSampleMode && (
              <>
                <a
                  href="/api/owner/export/workspace"
                  download
                  className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-brand/50 hover:text-brand"
                  title="Download portable Workspace ZIP (Markdown notes + CSV reading & habit sessions)"
                >
                  <Download className="h-3.5 w-3.5 text-brand" />
                  Export Workspace (.zip)
                </a>
                <button
                  type="button"
                  onClick={openCreateNote}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-brandInk shadow-sm transition hover:bg-brandHover hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Note
                </button>
              </>
            )}
          </div>
        </div>

        {/* 9 Domain Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-hairline pt-3">
          {VAULT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setTopic(cat)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                topic === cat
                  ? 'bg-brand text-brandInk font-semibold shadow-sm'
                  : 'border border-hairline bg-obsidian text-muted hover:text-ink'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Database-Backed PostgreSQL Notes (Published + Owner Drafts) */}
      {filteredDbNotes !== null && (
        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <h2 className="font-display text-sm font-bold text-ink">
                {isOwner ? 'PostgreSQL Vault Notes (Published & Drafts)' : 'Published Notes Feed'}
              </h2>
              <p className="text-xs text-muted">
                {isSampleMode
                  ? 'Local example notes (configure HUB_API_URL to load from Spring Boot + PostgreSQL)'
                  : isOwner
                  ? 'Saved in PostgreSQL — drafts stay private until published'
                  : 'Served live from Spring Boot /api/public/notes'}
              </p>
            </div>
            <span className="rounded-md border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10px] font-semibold text-mastery tabular-nums">
              {filteredDbNotes.length} {filteredDbNotes.length === 1 ? 'note' : 'notes'}
            </span>
          </div>

          {filteredDbNotes.length === 0 ? (
            <p className="mt-3 text-xs text-muted">
              No PostgreSQL notes match the current filter. {isOwner ? 'Click "+ New Note" above to write one.' : ''}
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredDbNotes.map((note) => (
                <div
                  key={note.slug}
                  className="flex flex-col justify-between rounded-xl border border-hairline bg-obsidian p-4 transition hover:border-brand/50"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded border border-brand/30 bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand">
                          {note.topic}
                        </span>
                        {note.difficulty && <DiffBadge diff={note.difficulty} />}
                      </div>
                      {isOwner && (
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${
                            note.published === false
                              ? 'border-progress/35 bg-progress/10 text-progress'
                              : 'border-mastery/30 bg-mastery/10 text-mastery'
                          }`}
                        >
                          {note.published === false ? 'DRAFT' : 'PUBLISHED'}
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/vault/${note.slug}`}
                      className="mt-2 block font-display text-sm font-bold text-ink transition hover:text-brand"
                    >
                      {note.title}
                    </Link>
                    <p className="mt-1 line-clamp-2 text-xs text-muted">{note.body}</p>
                    {note.tags && note.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {note.tags.slice(0, 4).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setQuery(t)}
                            className="inline-flex items-center gap-0.5 rounded border border-hairline bg-surface px-1.5 py-0.5 text-[10px] text-muted transition hover:border-brand/50 hover:text-brand"
                          >
                            <Tag className="h-2.5 w-2.5 text-brand" />
                            {t}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-hairline/70 pt-3">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/vault/${note.slug}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
                      >
                        Read Note
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                      <VaultExportButton note={note} compact />
                    </div>

                    {isOwner && note.id && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busyId === note.id}
                          onClick={() => openEditNote(note)}
                          className="rounded border border-hairline bg-surface p-1 text-muted transition hover:border-brand/50 hover:text-brand"
                          title="Edit note"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === note.id}
                          onClick={() => handleTogglePublish(note)}
                          className="rounded border border-hairline bg-surface p-1 text-muted transition hover:border-mastery/50 hover:text-mastery"
                          title={note.published === false ? 'Publish note' : 'Withdraw to draft'}
                        >
                          {note.published === false ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        </button>
                        {confirmDeleteId === note.id ? (
                          <div className="flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/10 px-1.5 py-0.5 text-[10px]">
                            <button
                              type="button"
                              disabled={busyId === note.id}
                              onClick={() => handleDeleteNote(note)}
                              className="font-semibold text-rose-400 hover:underline"
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-muted hover:text-ink"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(note.id ?? null)}
                            className="rounded border border-hairline bg-surface p-1 text-muted transition hover:border-rose-500/50 hover:text-rose-400"
                            title="Delete note"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ROLE-AWARE DSA WORKBENCH */}
      {!isOwner ? (
        <div className="space-y-4">
          {/* 4 Vault Summary Stats */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-hairline bg-surface p-4">
              <span className="text-[10px] uppercase tracking-wider text-muted">Curated Patterns</span>
              <div className="mt-1 text-2xl font-bold text-ink tabular-nums">{dsaEntries.length}</div>
              <span className="text-[11px] text-mastery">Across core domains</span>
            </div>
            <div className="rounded-2xl border border-hairline bg-surface p-4">
              <span className="text-[10px] uppercase tracking-wider text-muted">Published Notes</span>
              <div className="mt-1 text-2xl font-bold text-mastery tabular-nums">{dbNotes?.length ?? 0}</div>
              <span className="text-[11px] text-muted">
                {isSampleMode ? 'Local examples' : 'Served from PostgreSQL'}
              </span>
            </div>
            <div className="rounded-2xl border border-hairline bg-surface p-4">
              <span className="text-[10px] uppercase tracking-wider text-muted">Languages</span>
              <div className="mt-1 text-lg font-bold text-brand tabular-nums">Java 21 • Python 3</div>
              <span className="text-[11px] text-muted">Dual-language code snippets</span>
            </div>
            <div className="rounded-2xl border border-hairline bg-surface p-4">
              <span className="text-[10px] uppercase tracking-wider text-muted">Access Tier</span>
              <div className="mt-1 text-sm font-bold text-progress">Public Showcase DTO</div>
              <Link href="/login" className="mt-0.5 inline-block text-[11px] font-medium text-brand hover:underline">
                Unlock full code →
              </Link>
            </div>
          </div>

          {/* Locked Preview Banner */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/35 bg-surface p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-progress/35 bg-progress/10 text-progress">
                <Lock className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-sm font-bold text-ink">{lockedTitle}</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Full code implementations, personal intuition notes, edge cases, and private drafts are visible only
                  in Owner Mode.
                </p>
              </div>
            </div>
            <Link
              href="/login"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Owner Login
            </Link>
          </div>

          {/* Curated Overview Cards Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-hairline bg-surface p-8 text-center text-xs text-muted md:col-span-2">
                No matching overview entries found.
              </div>
            ) : (
              filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setLockedTitle(`"${item.title}" — Private Owner Content`);
                    showToast('Full code & intuition notes are private to Owner Mode');
                  }}
                  className="group flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 text-left transition hover:border-brand/50 hover:bg-surfaceHover"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10.5px] text-muted">{item.platform}</span>
                        <DiffBadge diff={item.difficulty} />
                      </div>
                      <span className="rounded border border-brand/30 bg-brand/10 px-2 py-0.5 text-[10px] text-brand">
                        {item.topic}
                      </span>
                    </div>

                    <h3 className="mt-2.5 font-display text-base font-bold text-ink transition group-hover:text-brand">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">{item.publicSummary}</p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
                    <div className="flex items-center gap-1.5 text-[10.5px] tabular-nums">
                      <span className="rounded bg-obsidian px-2 py-0.5 text-mastery">Time: {item.timeComplexity}</span>
                      <span className="rounded bg-obsidian px-2 py-0.5 text-brand">Space: {item.spaceComplexity}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10.5px] text-muted transition group-hover:text-progress">
                      <Lock className="h-3 w-3" />
                      Code Private
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      ) : (
        /* OWNER MODE: COMPLETE 3-COLUMN SPLIT-PANE WORKBENCH */
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
          {/* Left Rail: Entries List (4 cols) */}
          <div className="space-y-2.5 lg:col-span-4 lg:max-h-[calc(100vh-220px)] lg:overflow-y-auto lg:pr-1">
            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-hairline bg-surface p-6 text-center text-xs text-muted">
                No matching entries found.
              </div>
            ) : (
              filtered.map((item) => {
                const selected = item.id === activeEntry?.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedDsaId(item.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      selected
                        ? 'border-brand bg-surfaceHover'
                        : 'border-hairline bg-surface hover:border-brand/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-muted">{item.platform}</span>
                      <DiffBadge diff={item.difficulty} />
                    </div>
                    <div className="mt-1.5 font-display text-sm font-bold text-ink">{item.title}</div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
                      <span className="rounded border border-hairline bg-obsidian px-2 py-0.5 text-[10px] text-brand">
                        {item.topic}
                      </span>
                      <div className="flex items-center gap-1 text-[10px] tabular-nums">
                        <span className="rounded bg-obsidian px-1.5 py-0.5 text-mastery">{item.timeComplexity}</span>
                        <span className="rounded bg-obsidian px-1.5 py-0.5 text-muted">{item.spaceComplexity}</span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Center Reader Pane (5 cols) */}
          {activeEntry && (
            <div className="space-y-5 rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-5">
              <div className="border-b border-hairline pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-hairline bg-obsidian px-2.5 py-0.5 text-xs text-muted">
                      {activeEntry.platform}
                    </span>
                    <DiffBadge diff={activeEntry.difficulty} />
                  </div>
                  <span className="rounded-md border border-brand/30 bg-brand/10 px-2 py-0.5 text-[10.5px] text-brand">
                    {activeEntry.topic}
                  </span>
                </div>

                <h2 className="mt-2.5 font-display text-xl font-bold text-ink">{activeEntry.title}</h2>

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-hairline bg-obsidian px-3 py-2">
                    <span className="text-[10px] uppercase tracking-wider text-muted">Time Complexity</span>
                    <div className="mt-0.5 text-sm font-bold text-mastery tabular-nums">
                      {activeEntry.timeComplexity}
                    </div>
                  </div>
                  <div className="rounded-xl border border-hairline bg-obsidian px-3 py-2">
                    <span className="text-[10px] uppercase tracking-wider text-muted">Space Complexity</span>
                    <div className="mt-0.5 text-sm font-bold text-brand tabular-nums">
                      {activeEntry.spaceComplexity}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-ink">
                  <Lightbulb className="h-3.5 w-3.5 text-progress" />
                  Structured Intuition &amp; Notes
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{activeEntry.approach}</p>
              </div>

              <div className="rounded-xl border border-hairline bg-obsidian p-3.5">
                <div className="text-[11px] font-semibold text-progress">Edge Cases &amp; Production Notes</div>
                <p className="mt-1 text-xs leading-relaxed text-muted">{activeEntry.edgeCases}</p>
              </div>

              {/* Dual-Language Code Block */}
              <div>
                <div className="flex items-center justify-between rounded-t-xl border border-b-0 border-hairline bg-obsidian px-3 py-2">
                  <div className="flex items-center gap-1 rounded-lg border border-hairline bg-surface p-0.5">
                    <button
                      type="button"
                      onClick={() => setCodeLang('java')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                        codeLang === 'java' ? 'bg-brand text-brandInk' : 'text-muted hover:text-ink'
                      }`}
                    >
                      Java 21
                    </button>
                    <button
                      type="button"
                      onClick={() => setCodeLang('python')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                        codeLang === 'python' ? 'bg-brand text-brandInk' : 'text-muted hover:text-ink'
                      }`}
                    >
                      Python 3
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const code = codeLang === 'java' ? activeEntry.javaCode : activeEntry.pythonCode;
                      copyToClipboard(
                        code,
                        `${codeLang === 'java' ? 'Java 21' : 'Python 3'} code copied to clipboard`
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-brand/50 hover:text-brand"
                  >
                    <Copy className="h-3 w-3" />
                    Copy Code
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-b-xl border border-hairline bg-[#0B0B0E] p-4 font-mono text-xs leading-relaxed text-[#edf1f6]">
                  <code
                    dangerouslySetInnerHTML={{
                      __html: highlightCodeHtml(codeLang === 'java' ? activeEntry.javaCode : activeEntry.pythonCode),
                    }}
                  />
                </pre>
              </div>
            </div>
          )}

          {/* Right Sticky Related Rail (3 cols) */}
          {activeEntry && (
            <aside className="space-y-4 lg:sticky lg:top-20 lg:col-span-3">
              <div className="space-y-3 rounded-2xl border border-brand/35 bg-surface p-4">
                <div>
                  <div className="flex items-center gap-1.5 font-display text-xs font-bold text-ink">
                    <Sparkles className="h-3.5 w-3.5 text-brand" />
                    Related Knowledge Links
                  </div>
                  <p className="mt-0.5 text-[10px] text-muted">Curated links • pgvector similarity planned</p>
                </div>

                <div className="space-y-2">
                  {activeEntry.semanticLinks.map((link) => (
                    <button
                      key={link.title}
                      type="button"
                      onClick={() => navigateToTarget(link.targetType, link.targetId)}
                      className="w-full rounded-xl border border-hairline bg-obsidian p-2.5 text-left transition hover:border-brand/60 hover:bg-surfaceHover"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-[9.5px] uppercase ${
                            link.targetType === 'book' ? 'text-progress' : 'text-brand'
                          }`}
                        >
                          {link.targetType === 'book' ? 'Book Takeaway' : 'DSA Vault'}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-medium text-ink">{link.title}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-hairline bg-surface p-4">
                <div className="text-[10.5px] uppercase tracking-wider text-muted">Keywords</div>
                <div className="flex flex-wrap gap-1.5">
                  {activeEntry.keywords.map((k) => (
                    <span
                      key={k}
                      className="rounded border border-hairline bg-obsidian px-2 py-0.5 text-[10px] text-muted"
                    >
                      #{k}
                    </span>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      )}

      {/* CREATE / EDIT NOTE MODAL (PORTALED TO VIEWPORT BODY) */}
      {isOwner && typeof document !== 'undefined' &&
        createPortal(
          <ModalDialog
            open={editorOpen}
            onClose={() => setEditorOpen(false)}
            canClose={!saving}
            labelledBy="vault-note-editor-title"
            panelClassName="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal animate-view"
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-hairline bg-surface px-6 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="vault-note-editor-title" className="font-display text-base font-bold text-ink">
                    {editingId ? 'Edit Vault Note' : 'New Vault Note'}
                  </h2>
                  {editingId && editingVersion !== undefined && (
                    <span className="rounded border border-hairline bg-obsidian px-1.5 py-0.5 font-mono text-[10px] text-muted">
                      v{editingVersion}
                    </span>
                  )}
                  {autosavedAt && (
                    <span className="inline-flex items-center gap-1 rounded border border-mastery/30 bg-mastery/10 px-2 py-0.5 font-mono text-[10px] text-mastery">
                      <Save className="h-2.5 w-2.5" />
                      Draft saved {new Date(autosavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted">
                  Persisted to PostgreSQL via Spring Boot <code className="font-mono">/api/owner/notes</code>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex rounded-lg border border-hairline bg-obsidian p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('write')}
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      previewTab === 'write' ? 'bg-brand text-brandInk' : 'text-muted hover:text-ink'
                    }`}
                  >
                    Write
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('preview')}
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      previewTab === 'preview' ? 'bg-brand text-brandInk' : 'text-muted hover:text-ink'
                    }`}
                  >
                    Preview
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewTab('history');
                        loadRevisions(editingId);
                      }}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold ${
                        previewTab === 'history' ? 'bg-brand text-brandInk' : 'text-muted hover:text-ink'
                      }`}
                    >
                      <History className="h-3 w-3" />
                      History
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setEditorOpen(false)}
                  className="rounded-lg p-1.5 text-muted hover:bg-obsidian hover:text-ink"
                  aria-label="Close note editor"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveNote} className="space-y-4 overflow-y-auto p-6">
              {recoverableDraft && (
                <div
                  role="status"
                  className="flex flex-col justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-progress" />
                    <div>
                      <div className="font-semibold text-ink">
                        Interrupted local draft found ({new Date(recoverableDraft.savedAt).toLocaleString()})
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {editingVersion !== undefined &&
                        recoverableDraft.baseVersion !== undefined &&
                        recoverableDraft.baseVersion !== editingVersion
                          ? `Heads up: server version changed from v${recoverableDraft.baseVersion} to v${editingVersion} since this draft was saved. Recover to merge your text before saving.`
                          : 'Restore your unsaved edits from this browser or discard them to continue with the saved version.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRecoverDraft}
                      className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white"
                    >
                      Recover Draft
                    </button>
                    <button
                      type="button"
                      onClick={handleDiscardDraft}
                      className="rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-xs text-muted hover:text-ink"
                    >
                      Discard
                    </button>
                  </div>
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="flex flex-col justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-400 sm:flex-row sm:items-center"
                >
                  <span>{formError}</span>
                  {conflictDetected && editingId && (
                    <button
                      type="button"
                      disabled={reloadingLatest}
                      onClick={handleReloadLatestFromServer}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-400/40 bg-obsidian px-3 py-1 text-[11px] font-semibold text-ink hover:border-brand hover:text-brand disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3 w-3 ${reloadingLatest ? 'animate-spin' : ''}`} />
                      {reloadingLatest ? 'Reloading...' : 'Reload Latest'}
                    </button>
                  )}
                </div>
              )}

              {previewTab === 'history' ? (
                <div className="space-y-3 rounded-xl border border-hairline bg-obsidian p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-ink">
                      Revision History (saved transactionally before each update)
                    </div>
                    <span className="text-[11px] text-muted">Click Compare to inspect line-by-line changes</span>
                  </div>
                  {loadingRevisions ? (
                    <p className="py-6 text-center text-xs text-muted">Loading revision history...</p>
                  ) : revisions.length === 0 ? (
                    <p className="py-6 text-center text-xs text-muted">
                      No previous revisions yet. Editing and saving this note will record a snapshot here.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {revisions.map((rev) => {
                        const isComparing = comparingRevId === rev.id;
                        return (
                          <div
                            key={rev.id}
                            className="rounded-xl border border-hairline bg-surface p-3.5"
                          >
                            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-[10px] font-semibold text-brand">Rev #{rev.id}</span>
                                  <span className="text-[11px] text-muted">
                                    {new Date(rev.savedAt).toLocaleString()}
                                  </span>
                                </div>
                                <div className="mt-0.5 truncate text-xs font-semibold text-ink">{rev.title}</div>
                                <p className="mt-0.5 line-clamp-2 text-[11px] text-muted">{rev.body}</p>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setComparingRevId(isComparing ? null : rev.id)}
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                                    isComparing
                                      ? 'border-brand bg-brand text-brandInk'
                                      : 'border-hairline bg-obsidian text-ink hover:border-brand/50 hover:text-brand'
                                  }`}
                                >
                                  <GitCompare className="h-3.5 w-3.5" />
                                  {isComparing ? 'Hide Diff' : 'Compare'}
                                </button>
                                <button
                                  type="button"
                                  disabled={restoringRevId === rev.id}
                                  onClick={() => handleRestoreRevision(rev)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-brand/40 bg-brand/15 px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-brandInk disabled:opacity-60"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  {restoringRevId === rev.id ? 'Restoring...' : 'Restore'}
                                </button>
                              </div>
                            </div>

                            {isComparing && (
                              <VaultRevisionDiff
                                revision={rev}
                                current={form}
                                targetLabel={editingVersion ? `Current Editor (v${editingVersion})` : 'Current Editor'}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : previewTab === 'preview' ? (
                  <div className="space-y-4 rounded-xl border border-hairline bg-obsidian p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-brand/30 bg-brand/15 px-2 py-0.5 text-[10.5px] font-semibold text-brand">
                        {form.topic || 'Topic'}
                      </span>
                      <DiffBadge diff={form.difficulty} />
                      <span className="font-mono text-[10.5px] text-muted">
                        /{form.slug || slugify(form.title) || 'slug'}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-ink">{form.title || 'Untitled note'}</h3>
                    {(form.timeComplexity || form.spaceComplexity) && (
                      <div className="flex gap-3 font-mono text-xs">
                        {form.timeComplexity && <span className="text-mastery">Time: {form.timeComplexity}</span>}
                        {form.spaceComplexity && <span className="text-brand">Space: {form.spaceComplexity}</span>}
                      </div>
                    )}
                    <MarkdownProse content={form.body || 'No body text yet.'} />
                    {form.edgeCases && (
                      <div className="rounded-lg border border-hairline bg-surface p-3 text-xs text-muted">
                        <strong className="text-progress">Edge Cases:</strong> {form.edgeCases}
                      </div>
                    )}
                    {form.code && <CodeBlock code={form.code} label="Primary Code (Java / SQL)" />}
                    {form.pythonCode && <CodeBlock code={form.pythonCode} label="Python 3" />}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-muted">Note Title *</label>
                        <input
                          required
                          type="text"
                          value={form.title}
                          onChange={(e) => {
                            const title = e.target.value;
                            setForm((prev) => ({
                              ...prev,
                              title,
                              slug: slugTouched ? prev.slug : slugify(title),
                            }));
                          }}
                          placeholder="e.g., Dijkstra Shortest Path"
                          className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-muted">URL Slug *</label>
                        <input
                          required
                          type="text"
                          pattern="^[a-z0-9]+(-[a-z0-9]+)*$"
                          value={form.slug}
                          onChange={(e) => {
                            setSlugTouched(true);
                            setForm((prev) => ({ ...prev, slug: e.target.value.toLowerCase() }));
                          }}
                          placeholder="dijkstra-shortest-path"
                          className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-muted">Topic *</label>
                        <input
                          required
                          type="text"
                          value={form.topic}
                          onChange={(e) => setForm((prev) => ({ ...prev, topic: e.target.value }))}
                          placeholder="Graphs"
                          className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-muted">Difficulty</label>
                        <select
                          value={form.difficulty}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, difficulty: e.target.value as 'Easy' | 'Medium' | 'Hard' }))
                          }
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
                          value={form.timeComplexity}
                          onChange={(e) => setForm((prev) => ({ ...prev, timeComplexity: e.target.value }))}
                          placeholder="O(E log V)"
                          className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-muted">Space Big-O</label>
                        <input
                          type="text"
                          value={form.spaceComplexity}
                          onChange={(e) => setForm((prev) => ({ ...prev, spaceComplexity: e.target.value }))}
                          placeholder="O(V + E)"
                          className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">
                        Intuition &amp; Explanation *
                      </label>
                      <textarea
                        required
                        rows={4}
                        value={form.body}
                        onChange={(e) => setForm((prev) => ({ ...prev, body: e.target.value }))}
                        placeholder="Explain the invariant, algorithm steps, and trade-offs..."
                        className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">
                        Tags (comma-separated) — supports <code className="font-mono text-brand">[[slug]]</code> backlinks in body
                      </label>
                      <input
                        type="text"
                        value={form.tagsText}
                        onChange={(e) => setForm((prev) => ({ ...prev, tagsText: e.target.value }))}
                        placeholder="e.g., graphs, shortest-path, priority-queue"
                        className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">
                        Edge Cases &amp; Production Notes
                      </label>
                      <input
                        type="text"
                        value={form.edgeCases}
                        onChange={(e) => setForm((prev) => ({ ...prev, edgeCases: e.target.value }))}
                        placeholder="e.g., Integer overflow, empty inputs, negative weights"
                        className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-muted">
                          Primary Code (Java / SQL)
                        </label>
                        <textarea
                          rows={4}
                          value={form.code}
                          onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value }))}
                          className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-muted">
                          Python 3 Code (optional)
                        </label>
                        <textarea
                          rows={4}
                          value={form.pythonCode}
                          onChange={(e) => setForm((prev) => ({ ...prev, pythonCode: e.target.value }))}
                          className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="flex items-center gap-3 rounded-xl border border-hairline bg-obsidian px-4 py-3 text-xs">
                  <label className="flex cursor-pointer items-center gap-2 text-ink">
                    <input
                      type="checkbox"
                      checked={form.published}
                      onChange={(e) => setForm((prev) => ({ ...prev, published: e.target.checked }))}
                      className="h-4 w-4 accent-[#a5b4fc]"
                    />
                    <span>Publish publicly (uncheck to save as private Draft)</span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-hairline pt-4">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setEditorOpen(false)}
                    className="rounded-lg border border-hairline bg-obsidian px-4 py-2 text-xs font-medium text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-brand px-5 py-2 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : editingId ? 'Save Changes' : form.published ? 'Publish Note' : 'Save Draft'}
                  </button>
                </div>
              </form>
          </ModalDialog>,
          document.body
        )}
    </section>
  );
}
