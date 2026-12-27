'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  GraduationCap,
  HelpCircle,
  Pencil,
  PlaySquare,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { localIsoDate } from '../lib/date';
import type { StudyNote, StudyNoteDifficulty, StudyNoteKind, StudyNoteStatus } from '../lib/journal-study';
import { ApiOutageBanner } from './api-outage-banner';
import { useHub } from './hub-provider';
import { ModalDialog } from './modals/modal-dialog';
import { MarkdownProse } from './rich-content';

const TOPIC_PRESETS = [
  'Backend',
  'System Design',
  'REST API',
  'SQL & Databases',
  'Java & Spring Boot',
  'Microservices & Kafka',
  'Docker & CI/CD',
] as const;

type TopicSubTab = {
  id: string;
  badge: string;
  title: string;
  summary: string;
  url?: string;
};

type TopicSubTabConfig = {
  heading: string;
  allLabel: string;
  tabs: TopicSubTab[];
};

const TOPIC_SUBTABS: Record<string, TopicSubTabConfig> = {
  Backend: {
    heading: 'Backend Engineering Playlists (2 Curriculum Tabs)',
    allLabel: 'All Backend',
    tabs: [
      {
        id: 'playlist-1',
        badge: 'Playlist 1 · Sriniously',
        title: 'Backend from First Principles',
        url: 'https://www.youtube.com/playlist?list=PLui3EUkuMTPgZcV0QhQrOcwMPcBCcd_Q1',
        summary:
          'HTTP, Radix Routing, Serialization, AuthN/AuthZ, Validation, Layered Middleware, REST, PostgreSQL, Caching, Task Queues, Elasticsearch & Production Readiness.',
      },
      {
        id: 'playlist-2',
        badge: 'Playlist 2 · Caleb Curry',
        title: 'Backend Engineering',
        url: 'https://www.youtube.com/playlist?list=PL_c9BZzLwBRIHUNeoywVJXViXGEsk6PDr',
        summary:
          'API Design, Status Codes & OpenAPI, CRUD Frameworks, Offset vs. Cursor Pagination, Auth, Production System Design (GTA 6), DB Design, SQL, Cassandra & JSONB/UUIDv7.',
      },
    ],
  },
  'Microservices & Kafka': {
    heading: 'Distributed Systems Modules (2 Dedicated Tabs)',
    allLabel: 'All Modules',
    tabs: [
      {
        id: 'tab-microservices',
        badge: 'Module 1 · Spring Cloud & Distributed Design',
        title: 'Microservices Architecture',
        summary:
          'DDD Decomposition, Service Discovery, API Gateway, RestClient/gRPC, Config Server, Resilience4j, Saga Pattern, CQRS, OpenTelemetry & Zero-Trust Security.',
      },
      {
        id: 'tab-kafka',
        badge: 'Module 2 · Event Streaming',
        title: 'Apache Kafka & Streams',
        summary:
          'Brokers & KRaft, Producers/Partitioning/Acks, Consumer Groups & Rebalancing, ISR Durability, Zero-Copy Storage, Spring Kafka, Kafka Streams, DLT & Outbox CDC.',
      },
    ],
  },
  'Docker & CI/CD': {
    heading: 'DevOps & Release Engineering (2 Dedicated Tabs)',
    allLabel: 'All Modules',
    tabs: [
      {
        id: 'tab-devops',
        badge: 'Module 1 · Containers & Orchestration',
        title: 'DevOps (Docker & Kubernetes)',
        summary:
          'DORA Metrics, Linux Namespaces/cgroups, Multi-Stage Image Optimization, Docker Networking & Volumes, Kubernetes Control Plane, Services/Ingress, Probes & HPA.',
      },
      {
        id: 'tab-cicd',
        badge: 'Module 2 · Automated Delivery',
        title: 'CI/CD (GitHub Actions, Jenkins & GitLab)',
        summary:
          'Immutable Artifact Promotion, GitHub Actions, Declarative Jenkinsfiles, GitLab CI, Zero-Downtime Rolling/Canary + Expand-and-Contract Flyway & DevSecOps.',
      },
    ],
  },
};

const INTERNAL_SUBTAB_TAGS = new Set(
  Object.values(TOPIC_SUBTABS).flatMap((cfg) => cfg.tabs.map((t) => t.id))
);

const KIND_META: Record<StudyNoteKind, { label: string; short: string; badgeClass: string }> = {
  concept: {
    label: 'Key Concepts & Important Points',
    short: 'Important Points',
    badgeClass: 'border-brand/35 bg-brand/15 text-brand',
  },
  interview: {
    label: 'Interview Questions & Answers',
    short: 'Interview Q&A',
    badgeClass: 'border-progress/35 bg-progress/15 text-progress',
  },
  cheatsheet: {
    label: 'Cheat Sheets & Quick Reference',
    short: 'Cheat Sheet',
    badgeClass: 'border-mastery/35 bg-mastery/15 text-mastery',
  },
};

const NEXT_STATUS: Record<StudyNoteStatus, StudyNoteStatus> = {
  'To Revise': 'Reviewing',
  Reviewing: 'Mastered',
  Mastered: 'To Revise',
};

export default function StudyWorkspace({
  initialNotes,
  apiUnavailable = false,
}: {
  initialNotes: StudyNote[];
  apiUnavailable?: boolean;
}) {
  const router = useRouter();
  const { showToast } = useHub();

  const [notes, setNotes] = useState<StudyNote[]>(initialNotes);
  const [selectedTopic, setSelectedTopic] = useState<string>(() => initialNotes[0]?.topic ?? 'Backend');
  const [activeSubTabs, setActiveSubTabs] = useState<Record<string, string>>({
    Backend: 'playlist-1',
    'Microservices & Kafka': 'tab-microservices',
    'Docker & CI/CD': 'tab-devops',
  });
  const activeSubTabConfig = TOPIC_SUBTABS[selectedTopic];
  const currentSubTab = activeSubTabConfig ? (activeSubTabs[selectedTopic] ?? activeSubTabConfig.tabs[0].id) : 'all';
  const [kindFilter, setKindFilter] = useState<'all' | StudyNoteKind>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StudyNoteStatus>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | StudyNoteDifficulty>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [important50Only, setImportant50Only] = useState(false);
  const [dueOnly, setDueOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [quizMode, setQuizMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busyStatusId, setBusyStatusId] = useState<number | null>(null);

  const todayIso = useMemo(() => localIsoDate(0), []);
  const isDueToday = (n: StudyNote) => !n.nextReviewDate || n.nextReviewDate <= todayIso;
  const dueCount = useMemo(
    () => notes.filter((n) => (selectedTopic === 'All' || n.topic === selectedTopic) && isDueToday(n)).length,
    [notes, selectedTopic, todayIso]
  );

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [topic, setTopic] = useState('System Design');
  const [kind, setKind] = useState<StudyNoteKind>('concept');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [difficulty, setDifficulty] = useState<StudyNoteDifficulty>('Core');
  const [status, setStatus] = useState<StudyNoteStatus>('To Revise');
  const [tagsText, setTagsText] = useState('');
  const [previewTab, setPreviewTab] = useState<'write' | 'preview'>('write');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setNotes(initialNotes);
  }, [initialNotes]);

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

  const topicSummaries = useMemo(() => {
    const map = new Map<string, { total: number; mastered: number; interviews: number; concepts: number; sheets: number }>();
    for (const n of notes) {
      const cur = map.get(n.topic) ?? { total: 0, mastered: 0, interviews: 0, concepts: 0, sheets: 0 };
      cur.total += 1;
      if (n.status === 'Mastered') cur.mastered += 1;
      if (n.kind === 'interview') cur.interviews += 1;
      else if (n.kind === 'cheatsheet') cur.sheets += 1;
      else cur.concepts += 1;
      map.set(n.topic, cur);
    }
    return Array.from(map.entries()).map(([name, stats]) => ({ name, ...stats }));
  }, [notes]);

  useEffect(() => {
    if (topicSummaries.length > 0 && selectedTopic !== 'All' && !topicSummaries.some((t) => t.name === selectedTopic)) {
      setSelectedTopic(topicSummaries[0].name);
    }
  }, [topicSummaries, selectedTopic]);

  const activeSubTabStats = useMemo(() => {
    if (!activeSubTabConfig) return null;
    const topicNotes = notes.filter((n) => n.topic === selectedTopic);
    const byId: Record<string, { total: number; mastered: number }> = {};
    for (const tab of activeSubTabConfig.tabs) {
      const list = topicNotes.filter((n) => n.tags.some((t) => t.trim().toLowerCase() === tab.id));
      byId[tab.id] = { total: list.length, mastered: list.filter((n) => n.status === 'Mastered').length };
    }
    return {
      byId,
      all: { total: topicNotes.length, mastered: topicNotes.filter((n) => n.status === 'Mastered').length },
    };
  }, [notes, selectedTopic, activeSubTabConfig]);

  const topicTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const n of notes) {
      if (selectedTopic !== 'All' && n.topic !== selectedTopic) continue;
      if (
        activeSubTabConfig &&
        currentSubTab !== 'all' &&
        !n.tags.some((t) => t.trim().toLowerCase() === currentSubTab)
      ) {
        continue;
      }
      for (const raw of n.tags) {
        const tag = raw.trim().toLowerCase();
        if (!tag || INTERNAL_SUBTAB_TAGS.has(tag)) continue;
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10)
      .map(([tag, count]) => ({ tag, count }));
  }, [notes, selectedTopic, activeSubTabConfig, currentSubTab]);

  const hasImportant50InTopic = useMemo(
    () =>
      notes.some(
        (n) =>
          (selectedTopic === 'All' || n.topic === selectedTopic) &&
          n.tags.some((t) => t.trim().toLowerCase() === 'important-50')
      ),
    [notes, selectedTopic]
  );

  const visibleNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes
      .filter((n) => {
        if (selectedTopic !== 'All' && n.topic !== selectedTopic) return false;
        if (
          activeSubTabConfig &&
          currentSubTab !== 'all' &&
          !n.tags.some((t) => t.trim().toLowerCase() === currentSubTab)
        ) {
          return false;
        }
        if (kindFilter !== 'all' && n.kind !== kindFilter) return false;
        if (statusFilter !== 'all' && n.status !== statusFilter) return false;
        if (difficultyFilter !== 'all' && n.difficulty !== difficultyFilter) return false;
        if (important50Only && !n.tags.some((t) => t.trim().toLowerCase() === 'important-50')) return false;
        if (tagFilter !== 'all' && !n.tags.some((t) => t.trim().toLowerCase() === tagFilter)) return false;
        if (dueOnly && !isDueToday(n)) return false;
        if (!q) return true;
        const hay = `${n.topic} ${n.title} ${n.summary} ${n.content} ${n.tags.join(' ')}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
  }, [notes, selectedTopic, activeSubTabConfig, currentSubTab, kindFilter, statusFilter, difficultyFilter, important50Only, tagFilter, dueOnly, query, todayIso]);

  const allExpanded = visibleNotes.length > 0 && visibleNotes.every((n) => Boolean(expandedIds[n.id]));

  const hasActiveFilters =
    kindFilter !== 'all' ||
    statusFilter !== 'all' ||
    difficultyFilter !== 'all' ||
    important50Only ||
    tagFilter !== 'all' ||
    dueOnly ||
    query.trim().length > 0;

  const activeTopicStats = topicSummaries.find((t) => t.name === selectedTopic);

  function openCreate(defaultKind: StudyNoteKind = 'concept') {
    setEditingId(null);
    setTopic(selectedTopic !== 'All' ? selectedTopic : 'System Design');
    setKind(defaultKind);
    setTitle('');
    setSummary('');
    setContent('');
    setDifficulty('Core');
    setStatus('To Revise');
    setTagsText(activeSubTabConfig && currentSubTab !== 'all' ? currentSubTab : '');
    setPreviewTab('write');
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(note: StudyNote) {
    setEditingId(note.id);
    setTopic(note.topic);
    setKind(note.kind);
    setTitle(note.title);
    setSummary(note.summary);
    setContent(note.content);
    setDifficulty(note.difficulty);
    setStatus(note.status);
    setTagsText(note.tags.join(', '));
    setPreviewTab('write');
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!topic.trim() || !title.trim() || !content.trim() || apiUnavailable) return;
    setFormError(null);
    setSaving(true);

    const payload = {
      topic: topic.trim(),
      kind,
      title: title.trim(),
      summary: summary.trim(),
      content: content.trim(),
      difficulty,
      status,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };

    try {
      const url = editingId ? `/api/owner/study/${editingId}` : '/api/owner/study';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        setFormError(
          res.status === 401
            ? 'Your owner session expired. Please sign in again to save your study note.'
            : `Failed to save study note (${res.status})`
        );
        return;
      }
      const saved = (await res.json()) as StudyNote;
      setNotes((prev) => (editingId ? prev.map((n) => (n.id === saved.id ? saved : n)) : [...prev, saved]));
      setSelectedTopic(saved.topic);
      setModalOpen(false);
      showToast(editingId ? `Updated "${saved.title}"` : `Added to ${saved.topic}`);
      router.refresh();
    } catch {
      setFormError('Network error while saving study note.');
    } finally {
      setSaving(false);
    }
  }

  async function handleReview(note: StudyNote, rating: 'again' | 'good' | 'easy') {
    if (apiUnavailable) return;
    setBusyStatusId(note.id);
    try {
      const res = await fetch(`/api/owner/study/${note.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating }),
      });
      if (!res.ok) {
        showToast('Failed to record review');
        return;
      }
      const updated = (await res.json()) as StudyNote;
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      showToast(
        `Scheduled "${updated.title}" for ${updated.nextReviewDate} (+${updated.reviewIntervalDays}d • ${updated.status})`
      );
    } finally {
      setBusyStatusId(null);
    }
  }

  async function cycleStatus(note: StudyNote) {
    if (apiUnavailable) return;
    const nextStatus = NEXT_STATUS[note.status] ?? 'Reviewing';
    setBusyStatusId(note.id);
    try {
      const res = await fetch(`/api/owner/study/${note.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: note.topic,
          kind: note.kind,
          title: note.title,
          summary: note.summary,
          content: note.content,
          difficulty: note.difficulty,
          status: nextStatus,
          tags: note.tags,
          sortOrder: note.sortOrder,
        }),
      });
      if (!res.ok) {
        showToast('Failed to update status');
        return;
      }
      const updated = (await res.json()) as StudyNote;
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      showToast(`Marked "${updated.title}" as ${updated.status}`);
    } finally {
      setBusyStatusId(null);
    }
  }

  async function handleDelete(id: number) {
    try {
      const res = await fetch(`/api/owner/study/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        showToast('Failed to delete study note');
        return;
      }
      setNotes((prev) => prev.filter((n) => n.id !== id));
      showToast('Deleted study note');
      router.refresh();
    } catch {
      showToast('Network error while deleting study note');
    }
  }

  return (
    <section className="animate-view space-y-5">
      {apiUnavailable && <ApiOutageBanner section="Study Hub" />}

      {/* Top Banner */}
      <div className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 print:hidden">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand/35 bg-brand/15 text-brand">
                <GraduationCap className="h-4 w-4" />
              </span>
              <h1 className="font-display text-lg font-bold text-ink">Topic-Wise Study Hub &amp; Interview Prep</h1>
              <span className="rounded-md border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10px] font-semibold text-mastery">
                {topicSummaries.length} Topics • {notes.length} Notes
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Keep key concepts, cheat sheets, and interview Q&amp;As grouped by topic — switch on Quiz Mode to hide answers while revising.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDueOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                dueOnly
                  ? 'border-mastery bg-mastery/15 text-mastery'
                  : 'border-hairline bg-obsidian text-ink hover:border-mastery/50'
              }`}
            >
              <CalendarClock className="h-3.5 w-3.5" />
              Due Today ({dueCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setQuizMode((v) => !v);
                setRevealedIds({});
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                quizMode
                  ? 'border-progress bg-progress/15 text-progress'
                  : 'border-hairline bg-obsidian text-ink hover:border-brand/50'
              }`}
            >
              {quizMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {quizMode ? 'Quiz Mode ON' : 'Quiz Mode'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-obsidian px-3 py-2 text-xs font-medium text-ink transition hover:border-brand/50 hover:text-brand"
              title="Print or Save active topic as a clean PDF cheat sheet"
            >
              <Printer className="h-3.5 w-3.5" />
              Print PDF
            </button>
            <button
              type="button"
              disabled={apiUnavailable}
              onClick={() => openCreate('concept')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-brandInk shadow-sm transition hover:bg-brandHover hover:text-white disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Study Note / Q&amp;A
            </button>
          </div>
        </div>
      </div>

      {/* Print-Only Topic Cheat Sheet Header */}
      <div className="hidden print:block border-b border-zinc-300 pb-3 mb-4">
        <h1 className="text-xl font-bold text-black">
          {selectedTopic === 'All' ? 'TheLifeLibrary — Complete Study Sheet' : `${selectedTopic} — Study & Interview Cheat Sheet`}
        </h1>
        <p className="text-xs text-zinc-600">
          Hrishikesh Bharti • Exported {todayIso} • {visibleNotes.length} entries
        </p>
      </div>

      {/* Main 2-Column Layout: Topics Sidebar + Topic Notes */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 print:block">
        {/* Left Sidebar: Topics */}
        <aside className="rounded-2xl border border-hairline bg-surface p-4 lg:col-span-3 print:hidden">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Study Topics</span>
            <button
              type="button"
              onClick={() => {
                setSelectedTopic('All');
                setTagFilter('all');
                setImportant50Only(false);
              }}
              className={`text-[11px] font-semibold ${
                selectedTopic === 'All' ? 'text-brand underline' : 'text-muted hover:text-ink'
              }`}
            >
              All ({notes.length})
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {topicSummaries.map((t) => {
              const active = selectedTopic === t.name;
              const pct = t.total > 0 ? Math.round((t.mastered / t.total) * 100) : 0;
              return (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => {
                    setSelectedTopic(t.name);
                    setTagFilter('all');
                    setImportant50Only(false);
                  }}
                  className={`min-w-[170px] shrink-0 rounded-xl border p-3 text-left transition lg:min-w-0 lg:w-full ${
                    active
                      ? 'border-brand bg-brand/10 text-ink'
                      : 'border-hairline bg-obsidian text-muted hover:border-brand/40 hover:text-ink'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-display text-xs font-bold text-ink">{t.name}</span>
                    <span className="shrink-0 rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] text-brand tabular-nums">
                      {t.total}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                    <div className="h-full rounded-full bg-mastery transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted tabular-nums">
                    <span>{t.mastered}/{t.total} mastered</span>
                    <span>{t.interviews} Q&amp;A</span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Main Column: Selected Topic Content */}
        <div className="space-y-4 lg:col-span-9">
          {/* Dedicated 2-Tab Curriculum Switcher for Multi-Track Topics */}
          {activeSubTabConfig && activeSubTabStats && (
            <div className="rounded-2xl border border-brand/35 bg-surface p-4 space-y-3 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PlaySquare className="h-4 w-4 text-brand" />
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-brand">
                    {activeSubTabConfig.heading}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSubTabs((prev) => ({ ...prev, [selectedTopic]: 'all' }));
                    setTagFilter('all');
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    currentSubTab === 'all'
                      ? 'border-brand bg-brand text-brandInk'
                      : 'border-hairline bg-obsidian text-muted hover:text-ink'
                  }`}
                >
                  {activeSubTabConfig.allLabel} ({activeSubTabStats.all.total})
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {activeSubTabConfig.tabs.map((tab) => {
                  const active = currentSubTab === tab.id;
                  const stat = activeSubTabStats.byId[tab.id] ?? { total: 0, mastered: 0 };
                  const pct = stat.total > 0 ? Math.round((stat.mastered / stat.total) * 100) : 0;
                  return (
                    <div
                      key={tab.id}
                      className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                        active
                          ? 'border-brand bg-brand/10 shadow-sm'
                          : 'border-hairline bg-obsidian hover:border-brand/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSubTabs((prev) => ({ ...prev, [selectedTopic]: tab.id }));
                          setTagFilter('all');
                        }}
                        className="w-full text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded bg-brand/15 px-2 py-0.5 font-mono text-[10px] font-bold text-brand">
                            {tab.badge}
                          </span>
                          <span className="font-mono text-[10.5px] font-semibold text-mastery tabular-nums">
                            {stat.total} notes ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 font-display text-sm font-bold text-ink">{tab.title}</div>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted">{tab.summary}</p>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                          <div className="h-full rounded-full bg-mastery transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </button>

                      <div className="mt-2.5 flex items-center justify-between border-t border-hairline/70 pt-2 text-[11px]">
                        <span className="text-muted tabular-nums">
                          {stat.mastered}/{stat.total} mastered
                        </span>
                        {tab.url ? (
                          <a
                            href={tab.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                          >
                            Watch Playlist
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="font-mono text-[10px] text-brand">
                            {active ? 'Active Tab' : 'Click to open'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Active Topic Toolbar */}
          <div className="rounded-2xl border border-hairline bg-surface p-4 space-y-3 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-ink">
                  {selectedTopic === 'All' ? 'All Study Topics' : selectedTopic}
                </h2>
                {activeTopicStats && (
                  <p className="text-[11px] text-muted">
                    {activeTopicStats.concepts} Key Points · {activeTopicStats.sheets} Cheat Sheets ·{' '}
                    {activeTopicStats.interviews} Interview Q&amp;As
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={apiUnavailable}
                  onClick={() => openCreate('interview')}
                  className="inline-flex items-center gap-1 rounded-lg border border-progress/35 bg-progress/10 px-2.5 py-1.5 text-[11px] font-semibold text-progress hover:bg-progress hover:text-obsidian disabled:opacity-50"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  + Interview Q&amp;A
                </button>
                <button
                  type="button"
                  disabled={apiUnavailable}
                  onClick={() => openCreate('cheatsheet')}
                  className="inline-flex items-center gap-1 rounded-lg border border-mastery/35 bg-mastery/10 px-2.5 py-1.5 text-[11px] font-semibold text-mastery hover:bg-mastery hover:text-obsidian disabled:opacity-50"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  + Cheat Sheet
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 border-t border-hairline pt-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    ['all', 'All'],
                    ['concept', 'Important Points'],
                    ['interview', 'Interview Q&As'],
                    ['cheatsheet', 'Cheat Sheets'],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKindFilter(k)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      kindFilter === k
                        ? 'bg-brand text-brandInk font-semibold'
                        : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                {hasImportant50InTopic && (
                  <button
                    type="button"
                    onClick={() => setImportant50Only((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      important50Only
                        ? 'border border-progress bg-progress text-obsidian'
                        : 'border border-progress/40 bg-progress/10 text-progress hover:bg-progress/20'
                    }`}
                    title="Filter to all 50 Advanced SQL 50 interview questions with code & explanations"
                  >
                    <Sparkles className="h-3 w-3" />
                    Important 50 SQL
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:w-44">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter notes..."
                    className="w-full rounded-lg border border-hairline bg-obsidian py-1.5 pl-8 pr-2.5 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <select
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value as 'all' | StudyNoteDifficulty)}
                  aria-label="Filter by difficulty level"
                  className="rounded-lg border border-hairline bg-obsidian px-2 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                >
                  <option value="all">All Levels</option>
                  <option value="Core">Core</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Senior">Senior</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | StudyNoteStatus)}
                  aria-label="Filter by mastery status"
                  className="rounded-lg border border-hairline bg-obsidian px-2 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                >
                  <option value="all">All Status</option>
                  <option value="To Revise">To Revise</option>
                  <option value="Reviewing">Reviewing</option>
                  <option value="Mastered">Mastered</option>
                </select>
                {visibleNotes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (allExpanded) {
                        setExpandedIds({});
                      } else {
                        const next: Record<number, boolean> = {};
                        for (const n of visibleNotes) next[n.id] = true;
                        setExpandedIds(next);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-[11px] font-medium text-ink transition hover:border-brand/50 hover:text-brand"
                  >
                    {allExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    {allExpanded ? 'Collapse All' : 'Expand All'}
                  </button>
                )}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setKindFilter('all');
                      setStatusFilter('all');
                      setDifficultyFilter('all');
                      setImportant50Only(false);
                      setTagFilter('all');
                      setDueOnly(false);
                      setQuery('');
                    }}
                    className="rounded-lg border border-hairline bg-obsidian px-2 py-1.5 text-[11px] font-medium text-muted transition hover:border-brand/50 hover:text-ink"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {topicTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 border-t border-hairline/70 pt-2.5">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-muted mr-1">
                  Sub-topics:
                </span>
                <button
                  type="button"
                  onClick={() => setTagFilter('all')}
                  className={`rounded-md px-2 py-0.5 text-[11px] transition ${
                    tagFilter === 'all'
                      ? 'border border-brand/40 bg-brand/15 font-semibold text-brand'
                      : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                  }`}
                >
                  All
                </button>
                {topicTags.map(({ tag, count }) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setTagFilter((prev) => (prev === tag ? 'all' : tag))}
                    className={`rounded-md px-2 py-0.5 font-mono text-[10.5px] transition ${
                      tagFilter === tag
                        ? 'border border-brand/40 bg-brand/15 font-semibold text-brand'
                        : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                    }`}
                  >
                    #{tag} <span className="opacity-65">({count})</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Study Cards */}
          {visibleNotes.length === 0 ? (
            <div className="rounded-2xl border border-hairline bg-surface p-10 text-center">
              <p className="text-sm font-semibold text-ink">No study notes in this view yet.</p>
              <p className="mt-1 text-xs text-muted">Add a concept, cheat sheet, or interview Q&amp;A to build out this topic.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleNotes.map((note) => {
                const meta = KIND_META[note.kind] ?? KIND_META.concept;
                const isExpanded = Boolean(expandedIds[note.id]);
                const hideAnswer = quizMode && note.kind === 'interview' && !revealedIds[note.id];
                const toggleExpand = () =>
                  setExpandedIds((prev) => ({ ...prev, [note.id]: !prev[note.id] }));

                return (
                  <article
                    key={note.id}
                    className={`rounded-2xl border bg-surface transition ${
                      isExpanded ? 'border-brand/45 p-5' : 'border-hairline p-4 hover:border-brand/40'
                    }`}
                  >
                    <div
                      className={`flex flex-wrap items-start justify-between gap-3 ${
                        isExpanded ? 'border-b border-hairline/70 pb-3.5' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={toggleExpand}
                        aria-expanded={isExpanded}
                        className="group min-w-0 flex-1 text-left"
                      >
                        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                          <span className={`rounded-md border px-2 py-0.5 font-semibold ${meta.badgeClass}`}>
                            {meta.short}
                          </span>
                          {selectedTopic === 'All' && (
                            <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 text-ink">
                              {note.topic}
                            </span>
                          )}
                          <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 text-muted">
                            {note.difficulty}
                          </span>
                          {note.tags.some((t) => t.trim().toLowerCase() === 'important-50') && (
                            <span className="rounded-md border border-progress/35 bg-progress/10 px-2 py-0.5 font-semibold text-progress">
                              Important 50
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1.5 font-display text-sm font-bold text-ink transition group-hover:text-brand sm:text-base">
                          {note.title}
                        </h3>
                        {note.summary && <p className="mt-1 text-xs text-muted line-clamp-2">{note.summary}</p>}
                      </button>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={toggleExpand}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                            isExpanded
                              ? 'border-brand/40 bg-brand/15 text-brand'
                              : 'border-hairline bg-obsidian text-ink hover:border-brand/50 hover:text-brand'
                          }`}
                        >
                          {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          {isExpanded ? 'Hide' : 'View Notes'}
                        </button>

                        <button
                          type="button"
                          disabled={busyStatusId === note.id || apiUnavailable}
                          onClick={() => cycleStatus(note)}
                          title="Click to cycle status: To Revise → Reviewing → Mastered"
                          className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition disabled:opacity-50 ${
                            note.status === 'Mastered'
                              ? 'border-mastery/40 bg-mastery/15 text-mastery'
                              : note.status === 'Reviewing'
                                ? 'border-progress/40 bg-progress/15 text-progress'
                                : 'border-hairline bg-obsidian text-muted hover:text-ink'
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {note.status}
                        </button>

                        <button
                          type="button"
                          disabled={apiUnavailable}
                          onClick={() => openEdit(note)}
                          className="rounded-lg border border-hairline bg-obsidian p-1.5 text-muted transition hover:border-brand/60 hover:text-brand disabled:opacity-50"
                          title="Edit study note"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>

                        {confirmDeleteId === note.id ? (
                          <div className="flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1">
                            <span className="text-[11px] font-medium text-rose-400">Delete?</span>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                handleDelete(note.id);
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
                            onClick={() => setConfirmDeleteId(note.id)}
                            className="rounded-lg border border-hairline bg-obsidian p-1.5 text-muted transition hover:border-rose-500/50 hover:text-rose-400 disabled:opacity-50"
                            title="Delete study note"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className={`${isExpanded ? 'mt-4 block' : 'hidden print:block print:mt-4'}`}>
                      {hideAnswer ? (
                        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-progress/40 bg-obsidian p-6 text-center">
                          <p className="text-xs text-muted">
                            Quiz Mode is active — try explaining your answer aloud first, then reveal!
                          </p>
                          <button
                            type="button"
                            onClick={() => setRevealedIds((prev) => ({ ...prev, [note.id]: true }))}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-progress px-3.5 py-1.5 text-xs font-semibold text-obsidian hover:opacity-90"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Reveal Answer
                          </button>
                        </div>
                      ) : (
                        <>
                          <MarkdownProse content={note.content} />
                          {quizMode && note.kind === 'interview' && (
                            <button
                              type="button"
                              onClick={() => setRevealedIds((prev) => ({ ...prev, [note.id]: false }))}
                              className="mt-3 text-[11px] font-medium text-muted hover:text-ink"
                            >
                              Hide Answer
                            </button>
                          )}
                        </>
                      )}
                    </div>

                    {isExpanded && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-hairline/70 pt-3 print:hidden">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {note.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 font-mono text-[10px] text-muted"
                          >
                            #{tag}
                          </span>
                        ))}
                        <span className="font-mono text-[10px] text-muted">
                          {note.nextReviewDate
                            ? isDueToday(note)
                              ? `• Due now (${note.reviewCount ?? 0}× reviewed)`
                              : `• Next review: ${note.nextReviewDate} (${note.reviewCount ?? 0}×)`
                            : '• Due for first review'}
                        </span>
                      </div>

                      {!hideAnswer && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="text-[10px] text-muted">Spaced Review:</span>
                          <button
                            type="button"
                            disabled={busyStatusId === note.id || apiUnavailable}
                            onClick={() => handleReview(note, 'again')}
                            className="rounded-md border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 font-semibold text-rose-400 transition hover:bg-rose-500 hover:text-white disabled:opacity-50"
                          >
                            ↻ Again (1d)
                          </button>
                          <button
                            type="button"
                            disabled={busyStatusId === note.id || apiUnavailable}
                            onClick={() => handleReview(note, 'good')}
                            className="rounded-md border border-brand/35 bg-brand/10 px-2 py-0.5 font-semibold text-brand transition hover:bg-brand hover:text-brandInk disabled:opacity-50"
                          >
                            ✓ Good ({Math.min(30, Math.max(3, (note.reviewIntervalDays ?? 1) * 2))}d)
                          </button>
                          <button
                            type="button"
                            disabled={busyStatusId === note.id || apiUnavailable}
                            onClick={() => handleReview(note, 'easy')}
                            className="rounded-md border border-mastery/35 bg-mastery/10 px-2 py-0.5 font-semibold text-mastery transition hover:bg-mastery hover:text-obsidian disabled:opacity-50"
                          >
                            ⚡ Easy ({Math.min(60, Math.max(7, (note.reviewIntervalDays ?? 1) * 3))}d)
                          </button>
                        </div>
                      )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* CREATE / EDIT STUDY NOTE MODAL */}
      {typeof document !== 'undefined' &&
        createPortal(
          <ModalDialog
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            canClose={!saving}
            labelledBy="study-note-modal-title"
            panelClassName="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal animate-view"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-hairline px-6 py-4">
              <div>
                <h2 id="study-note-modal-title" className="font-display text-base font-bold text-ink">
                  {editingId ? 'Edit Study Entry' : 'Add Topic Study Note / Interview Q&A'}
                </h2>
                  <p className="text-xs text-muted">Group important points, cheat sheets, and Q&amp;As under any topic</p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-1.5 text-muted hover:bg-obsidian hover:text-ink"
                  aria-label="Close study note modal"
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

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Topic (pick or type any new topic) *</label>
                  <div className="mb-1.5 flex flex-wrap gap-1">
                    {Array.from(new Set([...TOPIC_PRESETS, ...topicSummaries.map((t) => t.name)])).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTopic(t)}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                          topic === t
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
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., System Design, REST API, SQL & Databases, Kubernetes..."
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Section Type</label>
                    <select
                      value={kind}
                      onChange={(e) => setKind(e.target.value as StudyNoteKind)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    >
                      <option value="concept">Important Points / Concept</option>
                      <option value="interview">Interview Q&amp;A</option>
                      <option value="cheatsheet">Cheat Sheet / Quick Ref</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Level</label>
                    <select
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value as StudyNoteDifficulty)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    >
                      <option value="Core">Core</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Senior">Senior</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Revision Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as StudyNoteStatus)}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    >
                      <option value="To Revise">To Revise</option>
                      <option value="Reviewing">Reviewing</option>
                      <option value="Mastered">Mastered</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">
                    {kind === 'interview' ? 'Interview Question *' : 'Title *'}
                  </label>
                  <input
                    required
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      kind === 'interview'
                        ? 'e.g., How does Consistent Hashing minimize key remapping?'
                        : 'e.g., Caching Patterns: Cache-Aside vs Write-Through'
                    }
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">1-Line TL;DR / Recall Cue (optional)</label>
                  <input
                    type="text"
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Short mental hook visible even in Quiz Mode..."
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-[11px] font-medium text-muted">
                      {kind === 'interview' ? 'Structured Answer (Markdown & Code) *' : 'Detailed Notes (Markdown & Code) *'}
                    </label>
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
                  {previewTab === 'write' ? (
                    <textarea
                      required
                      rows={6}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Use ### headings, bullet points, ```sql or ```json code blocks, and [[vault-slug]] links..."
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs leading-relaxed text-ink focus:border-brand focus:outline-none"
                    />
                  ) : (
                    <div className="min-h-[140px] rounded-lg border border-hairline bg-obsidian p-3.5">
                      {content.trim() ? <MarkdownProse content={content} /> : <p className="text-xs text-muted">Nothing to preview yet.</p>}
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Tags (comma-separated, optional)</label>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="e.g., caching, redis, interviews"
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                  />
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
                    {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save to Study Hub'}
                  </button>
                </div>
              </form>
          </ModalDialog>,
          document.body
        )}
    </section>
  );
}
