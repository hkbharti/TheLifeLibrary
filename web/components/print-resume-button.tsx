'use client';

import { Printer } from 'lucide-react';

export default function PrintResumeButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-obsidian px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-brand/60 hover:text-brand"
    >
      <Printer className="h-4 w-4 text-brand" />
      Print A4
    </button>
  );
}
