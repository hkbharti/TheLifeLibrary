'use client';

import { useHub } from '../hub-provider';

export function ToastStack() {
  const { toasts } = useHub();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-center gap-2 rounded-xl border border-brand/40 bg-surface px-4 py-2.5 text-xs font-medium text-ink shadow-modal animate-view"
        >
          <span className="h-2 w-2 rounded-full bg-mastery" />
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
