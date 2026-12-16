'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export function ApiOutageBanner({ section }: { section: string }) {
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);

  function handleRetry() {
    setRetrying(true);
    router.refresh();
    setTimeout(() => setRetrying(false), 1500);
  }

  return (
    <div
      role="alert"
      className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
        <div>
          <h2 className="font-display text-sm font-bold text-ink">{section} API Unavailable</h2>
          <p className="mt-0.5 text-xs text-muted">
            Could not load live data from the Spring Boot backend (it may be waking up or unreachable). Editing is
            temporarily disabled to prevent stale writes.
          </p>
        </div>
      </div>
      <button
        type="button"
        disabled={retrying}
        onClick={handleRetry}
        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-600 disabled:opacity-60"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`} />
        {retrying ? 'Retrying…' : 'Retry Connection'}
      </button>
    </div>
  );
}
