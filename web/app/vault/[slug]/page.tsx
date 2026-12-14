import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getNote } from '../../../lib/vault';

export const dynamic = 'force-dynamic';

export default async function NoteDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const note = await getNote(slug);
  if (!note) notFound();

  return (
    <article className="animate-view mx-auto max-w-3xl space-y-5">
      <Link
        href="/vault"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition hover:text-brand"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Knowledge Vault
      </Link>

      <div className="space-y-4 rounded-2xl border border-hairline bg-surface p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-brand/30 bg-brand/15 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
            {note.topic}
          </span>
          <span className="font-mono text-[11px] text-muted">/{note.slug}</span>
        </div>

        <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{note.title}</h1>

        <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{note.body}</p>

        {note.code && (
          <div className="pt-2">
            <div className="rounded-t-xl border border-b-0 border-hairline bg-obsidian px-3.5 py-2 text-[11px] font-semibold text-muted">
              Code Snippet
            </div>
            <pre className="overflow-x-auto rounded-b-xl border border-hairline bg-[#0B0B0E] p-4 font-mono text-xs leading-relaxed text-[#edf1f6]">
              <code>{note.code}</code>
            </pre>
          </div>
        )}
      </div>
    </article>
  );
}
