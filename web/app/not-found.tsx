import Link from 'next/link';
import { ArrowLeft, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <section className="animate-view mx-auto my-12 max-w-xl rounded-2xl border border-hairline bg-surface p-8 text-center">
      <div className="mx-auto inline-flex rounded-full border border-brand/30 bg-brand/15 px-3 py-1 font-mono text-xs font-semibold text-brand">
        404 • NOT FOUND
      </div>
      <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">Page not found</h1>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        The route or entry you requested does not exist, or it is a private Owner-only draft.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Overview
        </Link>
        <Link
          href="/search"
          className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-obsidian px-4 py-2 text-xs font-medium text-ink transition hover:border-brand/60 hover:text-brand"
        >
          <Search className="h-3.5 w-3.5 text-brand" />
          Search Knowledge Hub
        </Link>
      </div>
    </section>
  );
}
