'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  FolderGit2,
  Layers,
  Pencil,
  Plus,
  Search,
  Sparkles,
  TerminalSquare,
  Trash2,
  X,
} from 'lucide-react';
import { ASCII_BLUEPRINT_COMPACT } from '../lib/hub-data';
import type { ProjectItem, ProjectPayload, ProjectPreviewType } from '../lib/projects';
import { useHub } from './hub-provider';
import CpuVisualizer from './cpu-visualizer';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

type FormState = {
  slug: string;
  title: string;
  tagline: string;
  category: string;
  collectionName: string;
  statusLabel: string;
  timeframe: string;
  metricBadge: string;
  summary: string;
  problem: string;
  architecture: string;
  outcomesText: string;
  techStackText: string;
  previewType: ProjectPreviewType;
  previewSnippet: string;
  screenshotUrl: string;
  repoUrl: string;
  demoUrl: string;
  featured: boolean;
  sortOrder: number;
  published: boolean;
};

function emptyForm(): FormState {
  return {
    slug: '',
    title: '',
    tagline: '',
    category: 'BACKEND SYSTEM',
    collectionName: 'Core Systems',
    statusLabel: 'ACTIVE',
    timeframe: '2026',
    metricBadge: '',
    summary: '',
    problem: '',
    architecture: '',
    outcomesText: '',
    techStackText: 'Java 21, Spring Boot, PostgreSQL',
    previewType: 'showcase',
    previewSnippet: '',
    screenshotUrl: '',
    repoUrl: '',
    demoUrl: '',
    featured: false,
    sortOrder: 50,
    published: true,
  };
}

function fromProject(p: ProjectItem): FormState {
  return {
    slug: p.slug,
    title: p.title,
    tagline: p.tagline,
    category: p.category,
    collectionName: p.collectionName || 'Core Systems',
    statusLabel: p.statusLabel,
    timeframe: p.timeframe,
    metricBadge: p.metricBadge,
    summary: p.summary,
    problem: p.problem,
    architecture: p.architecture,
    outcomesText: p.outcomes.join('\n'),
    techStackText: p.techStack.join(', '),
    previewType: p.previewType,
    previewSnippet: p.previewSnippet ?? '',
    screenshotUrl: p.screenshotUrl ?? '',
    repoUrl: p.repoUrl ?? '',
    demoUrl: p.demoUrl ?? '',
    featured: p.featured,
    sortOrder: p.sortOrder,
    published: p.published,
  };
}

export default function ProjectsWorkspace({
  initialProjects,
  fromDatabase,
}: {
  initialProjects: ProjectItem[];
  fromDatabase: boolean;
}) {
  const router = useRouter();
  const { isOwner, setArchModal, showToast } = useHub();

  const [projects, setProjects] = useState<ProjectItem[]>(initialProjects);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'featured' | 'published' | 'drafts'>('all');
  const [collection, setCollection] = useState<string>('All');
  const [expandedAscii, setExpandedAscii] = useState<Record<number, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Add/Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<'essentials' | 'deep-dive' | 'links'>('essentials');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setProjects(initialProjects);
  }, [initialProjects]);

  useEffect(() => {
    if (!isOwner || typeof window === 'undefined') return;
    const editSlug = new URLSearchParams(window.location.search).get('edit');
    if (!editSlug) return;
    const target = initialProjects.find((p) => p.slug === editSlug);
    if (target) {
      setEditingId(target.id);
      setSlugTouched(true);
      setForm(fromProject(target));
      setFormError(null);
      setModalOpen(true);
      window.history.replaceState(null, '', '/projects');
    }
  }, [isOwner, initialProjects]);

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

  const collections = useMemo(() => {
    const names = Array.from(new Set(projects.map((p) => p.collectionName || 'Core Systems')));
    return ['All', ...names];
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter === 'featured' && !p.featured) return false;
      if (filter === 'published' && !p.published) return false;
      if (filter === 'drafts' && p.published) return false;
      if (collection !== 'All' && (p.collectionName || 'Core Systems') !== collection) return false;
      if (!q) return true;
      const hay = `${p.title} ${p.tagline} ${p.category} ${p.collectionName ?? ''} ${p.summary} ${p.architecture} ${p.techStack.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [projects, query, filter, collection]);

  function openCreateModal() {
    setEditingId(null);
    setEditorTab('essentials');
    setSlugTouched(false);
    setForm(emptyForm());
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(project: ProjectItem) {
    setEditingId(project.id);
    setEditorTab('essentials');
    setSlugTouched(true);
    setForm(fromProject(project));
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    const payload: ProjectPayload = {
      slug: (form.slug.trim() || slugify(form.title)).toLowerCase(),
      title: form.title.trim(),
      tagline: form.tagline.trim(),
      category: form.category.trim() || 'ENGINEERING PROJECT',
      collectionName: form.collectionName.trim() || 'Core Systems',
      statusLabel: form.statusLabel.trim() || 'ACTIVE',
      timeframe: form.timeframe.trim(),
      metricBadge: form.metricBadge.trim(),
      summary: form.summary.trim(),
      problem: form.problem.trim(),
      architecture: form.architecture.trim(),
      outcomes: form.outcomesText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
      techStack: form.techStackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      previewType: form.previewType,
      previewSnippet: form.previewSnippet.trim() || null,
      screenshotUrl: form.screenshotUrl.trim() || null,
      repoUrl: form.repoUrl.trim() || null,
      demoUrl: form.demoUrl.trim() || null,
      featured: form.featured,
      sortOrder: Number.isFinite(form.sortOrder) ? form.sortOrder : 50,
      published: form.published,
    };

    try {
      const url = editingId ? `/api/owner/projects/${editingId}` : '/api/owner/projects';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let errText = `Request failed (${res.status})`;
        try {
          const errJson = await res.json();
          if (errJson.message || errJson.error) errText = errJson.message || errJson.error;
        } catch {}
        if (res.status === 409) errText = 'A project with that slug already exists. Choose a different slug.';
        if (res.status === 401 || res.status === 403) errText = 'Owner session expired. Please sign in again.';
        setFormError(errText);
        setSaving(false);
        return;
      }

      const saved = (await res.json()) as ProjectItem;
      setProjects((prev) => {
        const next = editingId ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
        return [...next].sort((a, b) => {
          if (a.featured !== b.featured) return a.featured ? -1 : 1;
          if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
          return b.id - a.id;
        });
      });

      setModalOpen(false);
      showToast(editingId ? `Updated "${saved.title}" in PostgreSQL` : `Created "${saved.title}" in PostgreSQL`);
      router.refresh();
    } catch {
      setFormError('Network error while contacting Spring API.');
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(project: ProjectItem) {
    setBusyId(project.id);
    try {
      const payload: ProjectPayload = {
        slug: project.slug,
        title: project.title,
        tagline: project.tagline,
        category: project.category,
        collectionName: project.collectionName || 'Core Systems',
        statusLabel: project.statusLabel,
        timeframe: project.timeframe,
        metricBadge: project.metricBadge,
        summary: project.summary,
        problem: project.problem,
        architecture: project.architecture,
        outcomes: project.outcomes,
        techStack: project.techStack,
        previewType: project.previewType,
        previewSnippet: project.previewSnippet,
        screenshotUrl: project.screenshotUrl ?? null,
        repoUrl: project.repoUrl,
        demoUrl: project.demoUrl,
        featured: project.featured,
        sortOrder: project.sortOrder,
        published: !project.published,
      };
      const res = await fetch(`/api/owner/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        showToast('Could not update publication status');
        return;
      }
      const updated = (await res.json()) as ProjectItem;
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast(updated.published ? `Published "${updated.title}"` : `Moved "${updated.title}" to Drafts`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(project: ProjectItem) {
    setBusyId(project.id);
    try {
      const res = await fetch(`/api/owner/projects/${project.id}`, { method: 'DELETE' });
      if (!res.ok) {
        showToast('Failed to delete project');
        return;
      }
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      setConfirmDeleteId(null);
      showToast(`Deleted "${project.title}"`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="animate-view space-y-6">
      {/* Header & Controls Card */}
      <header className="space-y-4 rounded-2xl border border-hairline bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-brand/30 bg-brand/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-brand">
                ENGINEERING SHOWCASE
              </span>
              <span className="rounded-md border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10px] font-semibold text-mastery">
                {fromDatabase ? 'PostgreSQL Live' : 'Local Seed'}
              </span>
              {isOwner && (
                <span className="rounded-md border border-progress/30 bg-progress/10 px-2 py-0.5 text-[10px] font-semibold text-progress">
                  Owner Edit &amp; Publish Enabled
                </span>
              )}
            </div>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-ink sm:text-3xl">
              Engineering Projects &amp; Interactive Previews
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted sm:text-sm">
              Deep dives into system architecture, problem constraints, verified outcomes, and live interactive
              previews.
            </p>
          </div>

          {isOwner && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-brandInk shadow-sm transition hover:bg-brandHover hover:text-white active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              Add New Project
            </button>
          )}
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-col gap-3 border-t border-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects, architecture, Java, Spring Boot, OS..."
              className="w-full rounded-xl border border-hairline bg-obsidian py-2 pl-9 pr-3 text-xs text-ink placeholder-muted focus:border-brand focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', `All (${projects.length})`],
                ['featured', 'Featured'],
                ...(isOwner
                  ? ([
                      ['published', 'Published'],
                      ['drafts', 'Drafts'],
                    ] as const)
                  : []),
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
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

        {/* Curated Collection Filter Pills */}
        {collections.length > 2 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
            <span className="text-[11px] font-medium text-muted">Collections:</span>
            {collections.map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => setCollection(col)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  collection === col
                    ? 'border border-mastery/40 bg-mastery/15 font-semibold text-mastery'
                    : 'border border-hairline bg-obsidian text-muted hover:text-ink'
                }`}
              >
                {col}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Detailed Project Showcase List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-hairline bg-surface p-10 text-center">
          <p className="text-sm font-semibold text-ink">No matching projects found</p>
          <p className="mt-1 text-xs text-muted">Try adjusting your search or filter, or add a new project.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {filtered.map((project) => (
            <article
              key={project.id}
              className={`space-y-5 rounded-2xl border bg-surface p-6 ${
                project.featured ? 'border-brand/45' : 'border-hairline'
              }`}
            >
              {/* Top Meta & Owner Toolbar */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-brand/30 bg-brand/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-brand">
                      {project.category}
                    </span>
                    {project.collectionName && (
                      <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 text-[10.5px] font-medium text-ink">
                        {project.collectionName}
                      </span>
                    )}
                    <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 text-[10.5px] font-medium text-muted">
                      {project.statusLabel}
                    </span>
                    {project.metricBadge && (
                      <span className="rounded-md border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10.5px] font-semibold text-mastery tabular-nums">
                        {project.metricBadge}
                      </span>
                    )}
                    {project.timeframe && <span className="text-xs text-muted">{project.timeframe}</span>}
                    {isOwner && (
                      <span
                        className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          project.published
                            ? 'border-mastery/35 bg-mastery/15 text-mastery'
                            : 'border-progress/35 bg-progress/10 text-progress'
                        }`}
                      >
                        {project.published ? 'PUBLISHED' : 'DRAFT (PRIVATE)'}
                      </span>
                    )}
                  </div>

                  <h2 className="font-display text-xl font-extrabold text-ink sm:text-2xl">
                    <Link href={`/projects/${project.slug}`} className="transition hover:text-brand">
                      {project.title}
                    </Link>
                  </h2>
                  {project.tagline && <p className="text-xs font-medium text-brand sm:text-sm">{project.tagline}</p>}
                </div>

                {/* Owner Action Buttons */}
                {isOwner && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyId === project.id}
                      onClick={() => openEditModal(project)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-brand/60 hover:text-brand"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busyId === project.id}
                      onClick={() => handleTogglePublish(project)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-xs font-medium text-muted transition hover:border-mastery/60 hover:text-mastery"
                    >
                      {project.published ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          Unpublish
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          Publish
                        </>
                      )}
                    </button>
                    {confirmDeleteId === project.id ? (
                      <div className="flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1">
                        <span className="text-[11px] font-medium text-rose-400">Delete?</span>
                        <button
                          type="button"
                          disabled={busyId === project.id}
                          onClick={() => handleDelete(project)}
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
                        onClick={() => setConfirmDeleteId(project.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-obsidian px-2.5 py-1.5 text-xs font-medium text-muted transition hover:border-rose-500/50 hover:text-rose-400"
                        aria-label={`Delete ${project.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Detailed Explanation + Interactive Preview Split */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Detailed Explanation Column */}
                <div className={`space-y-4 ${project.previewType === 'cpu-visualizer' ? 'lg:col-span-5' : 'lg:col-span-7'}`}>
                  <p className="text-sm leading-relaxed text-muted">{project.summary}</p>

                  {project.problem && (
                    <div className="rounded-xl border border-hairline bg-obsidian p-4">
                      <div className="text-[10.5px] font-semibold uppercase tracking-wider text-progress">
                        Problem &amp; Constraints
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted">{project.problem}</p>
                    </div>
                  )}

                  {project.architecture && (
                    <div className="rounded-xl border border-hairline bg-obsidian p-4">
                      <div className="text-[10.5px] font-semibold uppercase tracking-wider text-brand">
                        Architecture &amp; Key Decisions
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted">{project.architecture}</p>
                    </div>
                  )}

                  {project.outcomes.length > 0 && (
                    <div className="rounded-xl border border-hairline bg-obsidian p-4">
                      <div className="text-[10.5px] font-semibold uppercase tracking-wider text-mastery">
                        Verified Outcomes &amp; Highlights
                      </div>
                      <ul className="mt-2 space-y-1.5 text-xs text-ink">
                        {project.outcomes.map((out) => (
                          <li key={out} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mastery" />
                            <span>{out}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Tech Stack */}
                  {project.techStack.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {project.techStack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-hairline bg-obsidian px-2.5 py-1 text-[11px] font-medium text-ink"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Links */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <Link
                      href={`/projects/${project.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white"
                    >
                      Open Full Case Study
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>

                    {project.repoUrl && (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-obsidian px-3.5 py-2 text-xs font-medium text-ink transition hover:border-brand/50 hover:text-brand"
                      >
                        <FolderGit2 className="h-3.5 w-3.5 text-brand" />
                        Source Code
                      </a>
                    )}

                    {project.demoUrl && (
                      project.demoUrl.startsWith('/') ? (
                        <Link
                          href={project.demoUrl}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-mastery/40 bg-mastery/10 px-3.5 py-2 text-xs font-semibold text-mastery transition hover:bg-mastery hover:text-obsidian"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Live Preview
                        </Link>
                      ) : (
                        <a
                          href={project.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-mastery/40 bg-mastery/10 px-3.5 py-2 text-xs font-semibold text-mastery transition hover:bg-mastery hover:text-obsidian"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Live Demo
                        </a>
                      )
                    )}
                  </div>
                </div>

                {/* Live Interactive Preview Column */}
                <div className={project.previewType === 'cpu-visualizer' ? 'lg:col-span-7' : 'lg:col-span-5'}>
                  {project.previewType === 'architecture' ? (
                    <div className="flex h-full flex-col justify-between space-y-4 rounded-xl border border-brand/35 bg-obsidian p-5">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between border-b border-hairline pb-3">
                          <div className="flex items-center gap-2">
                            <Layers className="h-4 w-4 text-brand" />
                            <span className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                              Live Architecture Preview
                            </span>
                          </div>
                          <span className="rounded bg-mastery/15 px-2 py-0.5 text-[10px] font-semibold text-mastery">
                            4-Tier Modular
                          </span>
                        </div>

                        <div className="space-y-2">
                          {[
                            ['01 // Client [LIVE]', 'Next.js 16 App Router (SSR + RBAC UI)', 'text-brand'],
                            ['02 // Core API [LIVE]', 'Java 21 + Spring Boot 4 + Keycloak OIDC', 'text-mastery'],
                            ['03 // ML Engine [PLANNED]', 'Python FastAPI + all-MiniLM-L6-v2 ONNX', 'text-progress'],
                            ['04 // Storage [PG LIVE]', 'PostgreSQL 16 + Flyway (pgvector/Redis Planned)', 'text-brand'],
                          ].map(([tier, desc, color]) => (
                            <div
                              key={tier}
                              className="rounded-lg border border-hairline bg-surface px-3 py-2 text-xs"
                            >
                              <div className={`font-mono text-[10px] font-semibold uppercase ${color}`}>{tier}</div>
                              <div className="mt-0.5 text-ink">{desc}</div>
                            </div>
                          ))}
                        </div>

                        {expandedAscii[project.id] && (
                          <pre className="animate-view overflow-x-auto rounded-lg border border-hairline bg-[#0B0B0E] p-3 font-mono text-[10px] leading-snug text-[#edf1f6]">
                            {project.previewSnippet || ASCII_BLUEPRINT_COMPACT}
                          </pre>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-3">
                        <button
                          type="button"
                          onClick={() => setArchModal('topology')}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white"
                        >
                          <Cpu className="h-3.5 w-3.5" />
                          Interactive Topology
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedAscii((prev) => ({ ...prev, [project.id]: !prev[project.id] }))
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 py-2 text-xs text-ink transition hover:border-brand/50"
                        >
                          <TerminalSquare className="h-3.5 w-3.5 text-mastery" />
                          ASCII
                        </button>
                      </div>
                    </div>
                  ) : project.previewType === 'cpu-visualizer' ? (
                    <CpuVisualizer />
                  ) : (
                    <div className="flex h-full flex-col justify-between space-y-4 rounded-xl border border-hairline bg-obsidian p-5">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between border-b border-hairline pb-3">
                          <div className="flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-brand" />
                            <span className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                              Project Blueprint &amp; Preview
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-muted">/{project.slug}</span>
                        </div>

                        {project.screenshotUrl ? (
                          <div className="overflow-hidden rounded-lg border border-hairline bg-surface">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={project.screenshotUrl}
                              alt={`${project.title} preview`}
                              className="max-h-56 w-full object-cover"
                            />
                          </div>
                        ) : project.previewSnippet ? (
                          <pre className="overflow-x-auto rounded-lg border border-hairline bg-[#0B0B0E] p-3.5 font-mono text-[11px] leading-relaxed text-[#edf1f6]">
                            {project.previewSnippet}
                          </pre>
                        ) : (
                          <div className="rounded-lg border border-hairline bg-surface p-4 text-xs text-muted">
                            <div className="font-semibold text-ink">Engineering Snapshot</div>
                            <p className="mt-1 leading-relaxed">{project.summary}</p>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 border-t border-hairline pt-3 text-xs">
                        <div className="rounded-lg border border-hairline bg-surface p-2.5">
                          <div className="text-[10px] uppercase text-muted">Status</div>
                          <div className="mt-0.5 font-semibold text-mastery">{project.statusLabel}</div>
                        </div>
                        <div className="rounded-lg border border-hairline bg-surface p-2.5">
                          <div className="text-[10px] uppercase text-muted">Stack Modules</div>
                          <div className="mt-0.5 font-semibold text-brand tabular-nums">
                            {project.techStack.length} technologies
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* ADD / EDIT PROJECT MODAL (OWNER ONLY — PORTALED TO VIEWPORT BODY) */}
      {modalOpen && isOwner && typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget && !saving) setModalOpen(false);
            }}
          >
            <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal animate-view">
              <div className="flex shrink-0 items-center justify-between border-b border-hairline bg-surface px-6 py-4">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">
                    {editingId ? 'Edit Project Details' : 'Add New Project'}
                  </h2>
                  <p className="text-xs text-muted">
                    Persisted directly to PostgreSQL via Spring Boot <code className="font-mono">/api/owner/projects</code>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-1.5 text-muted hover:bg-obsidian hover:text-ink"
                  aria-label="Close project form"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-hairline bg-obsidian px-6 py-2">
                {(
                  [
                    ['essentials', '1. Essentials'],
                    ['deep-dive', '2. Deep Dive'],
                    ['links', '3. Links & Visibility'],
                  ] as const
                ).map(([tabKey, label]) => (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => setEditorTab(tabKey)}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                      editorTab === tabKey ? 'bg-brand text-brandInk shadow-sm' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSaveProject} className="space-y-4 overflow-y-auto p-6">
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-400"
                >
                  {formError}
                </div>
              )}

              {editorTab === 'essentials' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">Project Title *</label>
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
                        placeholder="e.g., Distributed Rate Limiter"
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
                        placeholder="distributed-rate-limiter"
                        className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Tagline</label>
                    <input
                      type="text"
                      value={form.tagline}
                      onChange={(e) => setForm((prev) => ({ ...prev, tagline: e.target.value }))}
                      placeholder="One-line engineering value proposition"
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">Category</label>
                      <input
                        type="text"
                        value={form.category}
                        onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                        placeholder="BACKEND SYSTEM"
                        className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">Status</label>
                      <input
                        type="text"
                        value={form.statusLabel}
                        onChange={(e) => setForm((prev) => ({ ...prev, statusLabel: e.target.value }))}
                        placeholder="LIVE ON RENDER"
                        className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">Timeframe</label>
                      <input
                        type="text"
                        value={form.timeframe}
                        onChange={(e) => setForm((prev) => ({ ...prev, timeframe: e.target.value }))}
                        placeholder="2026 – Present"
                        className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">Metric Badge</label>
                      <input
                        type="text"
                        value={form.metricBadge}
                        onChange={(e) => setForm((prev) => ({ ...prev, metricBadge: e.target.value }))}
                        placeholder="50k req/s"
                        className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Executive Summary *</label>
                    <textarea
                      required
                      rows={3}
                      value={form.summary}
                      onChange={(e) => setForm((prev) => ({ ...prev, summary: e.target.value }))}
                      placeholder="Concise overview of what this project does and why it matters..."
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Tech Stack (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={form.techStackText}
                      onChange={(e) => setForm((prev) => ({ ...prev, techStackText: e.target.value }))}
                      placeholder="Java 21, Spring Boot 4, PostgreSQL, Redis, Docker"
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {editorTab === 'deep-dive' && (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Problem &amp; Constraints</label>
                    <textarea
                      rows={3}
                      value={form.problem}
                      onChange={(e) => setForm((prev) => ({ ...prev, problem: e.target.value }))}
                      placeholder="What bottleneck, failure mode, or gap did this solve?"
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Architecture &amp; Decisions</label>
                    <textarea
                      rows={3}
                      value={form.architecture}
                      onChange={(e) => setForm((prev) => ({ ...prev, architecture: e.target.value }))}
                      placeholder="Services, data flow, indexing, security, and trade-offs..."
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Verified Outcomes (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={form.outcomesText}
                      onChange={(e) => setForm((prev) => ({ ...prev, outcomesText: e.target.value }))}
                      placeholder={'Reduced p99 latency by 45%\nZero-downtime rolling deploys'}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Interactive Preview Snippet / ASCII Diagram (optional)
                    </label>
                    <textarea
                      rows={3}
                      value={form.previewSnippet}
                      onChange={(e) => setForm((prev) => ({ ...prev, previewSnippet: e.target.value }))}
                      placeholder={'Client -> API Gateway -> Redis Token Bucket -> Backend Service\np99 Check Latency: 1.4ms | Throughput: 50,000 req/s'}
                      className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {editorTab === 'links' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">GitHub / Repo URL</label>
                      <input
                        type="text"
                        value={form.repoUrl}
                        onChange={(e) => setForm((prev) => ({ ...prev, repoUrl: e.target.value }))}
                        placeholder="https://github.com/hkbharti/..."
                        className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">Live Demo URL</label>
                      <input
                        type="text"
                        value={form.demoUrl}
                        onChange={(e) => setForm((prev) => ({ ...prev, demoUrl: e.target.value }))}
                        placeholder="https://...onrender.com"
                        className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">Curated Collection</label>
                      <input
                        type="text"
                        value={form.collectionName}
                        onChange={(e) => setForm((prev) => ({ ...prev, collectionName: e.target.value }))}
                        placeholder="Core Systems, Simulators..."
                        className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">Preview Style</label>
                      <select
                        value={form.previewType}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, previewType: e.target.value as ProjectPreviewType }))
                        }
                        className="w-full rounded-lg border border-hairline bg-obsidian px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      >
                        <option value="showcase">Custom Blueprint / Snippet</option>
                        <option value="architecture">Interactive 4-Tier Architecture</option>
                        <option value="cpu-visualizer">Live CPU Scheduler Simulator</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">Screenshot URL</label>
                      <input
                        type="text"
                        value={form.screenshotUrl}
                        onChange={(e) => setForm((prev) => ({ ...prev, screenshotUrl: e.target.value }))}
                        placeholder="https://... or /images/demo.png"
                        className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 rounded-xl border border-hairline bg-obsidian px-4 py-3 text-xs">
                    <label className="flex cursor-pointer items-center gap-2 text-ink">
                      <input
                        type="checkbox"
                        checked={form.published}
                        onChange={(e) => setForm((prev) => ({ ...prev, published: e.target.checked }))}
                        className="h-4 w-4 accent-[#a5b4fc]"
                      />
                      <span>Publish publicly (visible to visitors)</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-ink">
                      <input
                        type="checkbox"
                        checked={form.featured}
                        onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
                        className="h-4 w-4 accent-[#a5b4fc]"
                      />
                      <span>Featured project</span>
                    </label>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-4">
                <div className="flex items-center gap-1.5 text-[11px] text-muted">
                  {editorTab !== 'essentials' && (
                    <button
                      type="button"
                      onClick={() => setEditorTab(editorTab === 'links' ? 'deep-dive' : 'essentials')}
                      className="rounded-lg border border-hairline bg-obsidian px-2.5 py-1 text-ink hover:border-brand/50"
                    >
                      ← Back
                    </button>
                  )}
                  {editorTab !== 'links' && (
                    <button
                      type="button"
                      onClick={() => setEditorTab(editorTab === 'essentials' ? 'deep-dive' : 'links')}
                      className="rounded-lg border border-hairline bg-obsidian px-2.5 py-1 text-brand hover:border-brand/50"
                    >
                      Next →
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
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
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-5 py-2 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Project'}
                  </button>
                </div>
              </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
