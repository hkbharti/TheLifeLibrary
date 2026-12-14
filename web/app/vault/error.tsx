'use client';

export default function VaultError({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="mx-auto max-w-lg rounded-2xl border border-rose-500/35 bg-surface p-6 text-center">
      <h1 className="font-display text-lg font-bold text-ink">Knowledge Vault temporarily unavailable</h1>
      <p className="mt-2 text-xs text-muted">Could not load published notes from the API. Please try again.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white"
      >
        Retry
      </button>
    </section>
  );
}
