'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Copy,
  KeyRound,
  Lightbulb,
  Lock,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  highlightCodeHtml,
  VAULT_CATEGORIES,
} from '../lib/hub-data';
import type { Note } from '../lib/vault';
import { useHub } from './hub-provider';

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

export default function VaultWorkspace({
  publishedNotes,
  isSampleMode,
}: {
  publishedNotes: Note[] | null;
  isSampleMode: boolean;
}) {
  const {
    isOwner,
    dsaEntries,
    selectedDsaId,
    setSelectedDsaId,
    copyToClipboard,
    showToast,
    navigateToTarget,
  } = useHub();

  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<string>('All');
  const [codeLang, setCodeLang] = useState<'java' | 'python'>('java');
  const [lockedTitle, setLockedTitle] = useState<string>('Recruiter Overview Mode Active');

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

  const filteredPublished = useMemo(() => {
    if (!publishedNotes) return null;
    const q = query.trim().toLowerCase();
    return publishedNotes.filter((n) => {
      const matchTopic = topic === 'All' || n.topic.toLowerCase() === topic.toLowerCase();
      const matchQuery =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.topic.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q);
      return matchTopic && matchQuery;
    });
  }, [publishedNotes, query, topic]);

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

          <div className="flex items-center gap-2.5">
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
              Showing <span className="font-semibold text-ink">{filtered.length}</span> entries
            </div>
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

      {/* ROLE-AWARE VAULT CONTENT */}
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
              <div className="mt-1 text-2xl font-bold text-mastery tabular-nums">{publishedNotes?.length ?? 0}</div>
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
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-300">
                <Lock className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-sm font-bold text-ink">{lockedTitle}</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Full code implementations, personal intuition notes, edge cases, and ML semantic links are private to
                  Owner Mode.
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
                    <span className="inline-flex items-center gap-1 text-[10.5px] text-muted transition group-hover:text-amber-300">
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

          {/* Right Sticky ML Semantic Connections Rail (3 cols) */}
          {activeEntry && (
            <aside className="space-y-4 lg:sticky lg:top-20 lg:col-span-3">
              <div className="space-y-3 rounded-2xl border border-brand/35 bg-surface p-4">
                <div>
                  <div className="flex items-center gap-1.5 font-display text-xs font-bold text-ink">
                    <Sparkles className="h-3.5 w-3.5 text-brand" />
                    ML Semantic Connections
                  </div>
                  <p className="mt-0.5 text-[10px] text-muted">all-MiniLM-L6-v2 • pgvector HNSW</p>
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
                        <span className="rounded bg-mastery/15 px-1.5 py-0.5 text-[10px] font-semibold text-mastery tabular-nums">
                          {Math.round(parseFloat(link.score) * 100)}% match
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-medium text-ink">{link.title}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-hairline bg-surface p-4">
                <div className="text-[10.5px] uppercase tracking-wider text-muted">Indexed Keywords</div>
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

      {/* Database-Backed Published Notes from Spring Boot */}
      {filteredPublished !== null && (
        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <h2 className="font-display text-sm font-bold text-ink">Published Notes Feed</h2>
              <p className="text-xs text-muted">
                {isSampleMode
                  ? 'Local example notes (configure HUB_API_URL to load from Spring Boot + PostgreSQL)'
                  : 'Served live from Spring Boot /api/public/notes'}
              </p>
            </div>
            <span className="rounded-md border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10px] font-semibold text-mastery">
              {filteredPublished.length} published
            </span>
          </div>

          {filteredPublished.length === 0 ? (
            <p className="mt-3 text-xs text-muted">No published notes match the current search filter.</p>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {filteredPublished.map((note) => (
                <Link
                  key={note.slug}
                  href={`/vault/${note.slug}`}
                  className="group rounded-xl border border-hairline bg-obsidian p-3.5 transition hover:border-brand/60 hover:bg-surfaceHover"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded border border-brand/30 bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand">
                      {note.topic}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted group-hover:text-brand" />
                  </div>
                  <div className="mt-2 font-display text-xs font-bold text-ink group-hover:text-brand">
                    {note.title}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-muted">{note.body}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
