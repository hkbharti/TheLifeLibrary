import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowUpRight, BookOpen, Code2, Flame, LogOut, ShieldCheck } from 'lucide-react';
import { api, ownerSession } from '../../lib/owner';
import { getNotes } from '../../lib/vault';

export const dynamic = 'force-dynamic';

export default async function Studio() {
  const session = await ownerSession();
  if (!session) redirect('/login');

  const recentNotes = (await getNotes())?.slice(0, 5);

  return (
    <section className="animate-view space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-mastery/35 bg-surface p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-mastery/35 bg-mastery/15 text-mastery">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <span className="rounded border border-mastery/35 bg-mastery/15 px-2 py-0.5 text-[10px] font-bold text-mastery">
              OWNER STUDIO
            </span>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-ink">Workspace Dashboard</h1>
          </div>
        </div>

        <form method="post" action={api + '/logout'}>
          <input type="hidden" name="_csrf" value={session.csrf} />
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-obsidian px-4 py-2 text-xs font-semibold text-ink transition hover:border-rose-500/50 hover:text-rose-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </form>
      </header>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/vault"
          className="group rounded-2xl border border-hairline bg-surface p-5 transition hover:border-brand/60"
        >
          <div className="flex items-center justify-between">
            <Code2 className="h-5 w-5 text-brand" />
            <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-brand" />
          </div>
          <h2 className="mt-3 font-display text-sm font-bold text-ink">Knowledge Vault Workbench</h2>
          <p className="mt-1 text-xs text-muted">Full Java 21 / Python 3 solutions, intuition notes, and semantic links.</p>
        </Link>

        <Link
          href="/books"
          className="group rounded-2xl border border-hairline bg-surface p-5 transition hover:border-progress/60"
        >
          <div className="flex items-center justify-between">
            <BookOpen className="h-5 w-5 text-progress" />
            <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-progress" />
          </div>
          <h2 className="mt-3 font-display text-sm font-bold text-ink">Digital Bookshelf &amp; Chapters</h2>
          <p className="mt-1 text-xs text-muted">Log reading progress and manage chapter-by-chapter takeaways.</p>
        </Link>

        <Link
          href="/habits"
          className="group rounded-2xl border border-hairline bg-surface p-5 transition hover:border-mastery/60"
        >
          <div className="flex items-center justify-between">
            <Flame className="h-5 w-5 text-mastery" />
            <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-mastery" />
          </div>
          <h2 className="mt-3 font-display text-sm font-bold text-ink">Habits &amp; 52-Week Heatmap</h2>
          <p className="mt-1 text-xs text-muted">Track daily deep work, DSA practice, reading, and streaks.</p>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-2xl border border-hairline bg-surface p-6 lg:col-span-7" aria-labelledby="published-title">
          <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
            <h2 id="published-title" className="font-display text-base font-bold text-ink">
              Recently published (PostgreSQL)
            </h2>
            <Link href="/vault" className="text-xs font-semibold text-brand hover:underline">
              Open Knowledge Vault →
            </Link>
          </div>
          {recentNotes === undefined ? (
            <p className="mt-4 text-xs text-muted">Published notes are temporarily unavailable.</p>
          ) : recentNotes.length === 0 ? (
            <p className="mt-4 text-xs text-muted">No notes have been published yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-hairline">
              {recentNotes.map((note) => (
                <li key={note.slug} className="flex items-center justify-between gap-4 py-3 text-xs">
                  <Link href={`/vault/${note.slug}`} className="font-semibold text-ink hover:text-brand">
                    {note.title}
                  </Link>
                  <span className="rounded border border-brand/30 bg-brand/10 px-2 py-0.5 text-[10px] text-brand">
                    {note.topic}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <nav className="rounded-2xl border border-hairline bg-surface p-6 lg:col-span-5" aria-labelledby="public-pages-title">
          <h2 id="public-pages-title" className="border-b border-hairline pb-3 font-display text-base font-bold text-ink">
            Public pages
          </h2>
          <ul className="mt-3 divide-y divide-hairline text-xs">
            {[
              ['/', 'Overview'],
              ['/projects', 'Projects'],
              ['/resume', 'Résumé'],
              ['/books', 'Bookshelf'],
              ['/habits', 'Habits'],
            ].map(([href, label]) => (
              <li key={href} className="py-3">
                <Link href={href} className="flex items-center justify-between font-medium text-ink hover:text-brand">
                  <span>{label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
