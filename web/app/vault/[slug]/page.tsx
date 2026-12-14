import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getNote } from '../../../lib/vault';

export const dynamic = 'force-dynamic';

export default async function NotePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const note = await getNote(slug);
  if (!note) notFound();

  return (
    <article className="card">
      <Link href="/vault">← Knowledge vault</Link>
      <p className="eyebrow section">{note.topic}</p>
      <h1>{note.title}</h1>
      <p style={{ whiteSpace: 'pre-wrap' }}>{note.body}</p>
      {note.code && <pre><code>{note.code}</code></pre>}
    </article>
  );
}
