import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, Link2, Tag } from 'lucide-react';
import { ownerSession } from '../../../lib/owner';
import { getNoteForViewer } from '../../../lib/vault';
import { CodeBlock, MarkdownProse } from '../../../components/rich-content';
import VaultExportButton from '../../../components/vault-export-button';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const note = await getNoteForViewer(slug, false);
  if (!note) {
    return { title: 'Knowledge Vault Note | Hrishikesh Bharti' };
  }
  const summary = note.body.replace(/\s+/g, ' ').trim().slice(0, 160);
  return {
    title: `${note.title} | Hrishikesh Bharti`,
    description: `${note.topic}${note.difficulty ? ` (${note.difficulty})` : ''} — ${summary}`,
    openGraph: {
      title: `${note.title} | Knowledge Vault`,
      description: summary,
      type: 'article',
      images: ['/opengraph-image'],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${note.title} | Knowledge Vault`,
      description: summary,
      images: ['/opengraph-image'],
    },
  };
}

export default async function NoteDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let isOwner = false;
  try {
    isOwner = Boolean(await ownerSession());
  } catch {
    isOwner = false;
  }

  const note = await getNoteForViewer(slug, isOwner);
  if (!note) notFound();

  return (
    <article className="animate-view mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/vault"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition hover:text-brand"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Knowledge Vault
        </Link>
        <VaultExportButton note={note} />
      </div>

      <div className="space-y-5 rounded-2xl border border-hairline bg-surface p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-brand/30 bg-brand/15 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
            {note.topic}
          </span>
          {note.difficulty && (
            <span
              className={`rounded-md border px-2 py-0.5 text-[10.5px] font-semibold ${
                note.difficulty === 'Easy'
                  ? 'border-mastery/30 bg-mastery/10 text-mastery'
                  : note.difficulty === 'Hard'
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-400'
                  : 'border-progress/30 bg-progress/10 text-progress'
              }`}
            >
              {note.difficulty}
            </span>
          )}
          {note.published === false && (
            <span className="rounded-md border border-progress/35 bg-progress/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-progress">
              DRAFT (OWNER PREVIEW)
            </span>
          )}
          <span className="font-mono text-[11px] text-muted">/{note.slug}</span>
        </div>

        <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{note.title}</h1>

        {note.tags && note.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {note.tags.map((tag) => (
              <Link
                key={tag}
                href={`/search?q=${encodeURIComponent(tag)}&type=note`}
                className="inline-flex items-center gap-1 rounded-md border border-hairline bg-obsidian px-2 py-0.5 text-[11px] font-medium text-muted transition hover:border-brand/50 hover:text-brand"
              >
                <Tag className="h-3 w-3 text-brand" />
                #{tag}
              </Link>
            ))}
          </div>
        )}

        {(note.timeComplexity || note.spaceComplexity) && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {note.timeComplexity && (
              <div className="rounded-xl border border-hairline bg-obsidian px-3.5 py-2.5">
                <div className="text-[10px] uppercase tracking-wider text-muted">Time Complexity</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-mastery">{note.timeComplexity}</div>
              </div>
            )}
            {note.spaceComplexity && (
              <div className="rounded-xl border border-hairline bg-obsidian px-3.5 py-2.5">
                <div className="text-[10px] uppercase tracking-wider text-muted">Space Complexity</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-brand">{note.spaceComplexity}</div>
              </div>
            )}
          </div>
        )}

        <MarkdownProse content={note.body} />

        {note.edgeCases && (
          <div className="rounded-xl border border-hairline bg-obsidian p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-progress">
              Edge Cases &amp; Production Notes
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted">{note.edgeCases}</p>
          </div>
        )}

        {note.code && (
          <div className="pt-1">
            <CodeBlock code={note.code} label="Primary Implementation (Java / SQL)" />
          </div>
        )}

        {note.pythonCode && (
          <div className="pt-1">
            <CodeBlock code={note.pythonCode} label="Python 3 Implementation" />
          </div>
        )}

        {note.backlinks && note.backlinks.length > 0 && (
          <div className="border-t border-hairline pt-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-brand">
              <Link2 className="h-3.5 w-3.5" />
              Backlinks — Referenced by ({note.backlinks.length})
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {note.backlinks.map((bl) => (
                <Link
                  key={bl.slug}
                  href={`/vault/${bl.slug}`}
                  className="group flex items-center justify-between rounded-xl border border-hairline bg-obsidian p-3 transition hover:border-brand/50"
                >
                  <div>
                    <div className="text-xs font-semibold text-ink group-hover:text-brand">{bl.title}</div>
                    <div className="text-[10.5px] text-muted">{bl.topic}</div>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted group-hover:text-brand" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
