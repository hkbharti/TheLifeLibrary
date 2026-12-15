'use client';

import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="animate-view mx-auto my-12 max-w-xl rounded-2xl border border-rose-500/35 bg-surface p-8 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-400">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h1 className="mt-4 font-display text-xl font-extrabold text-ink">Something went wrong</h1>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        {error?.message || 'An unexpected error occurred while rendering this view.'}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Try Again
        </button>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-obsidian px-4 py-2 text-xs font-medium text-ink transition hover:border-brand/60"
        >
          Return to Overview
        </Link>
      </div>
    </section>
  );
}
