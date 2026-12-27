'use client';

import { Mail, Phone, Printer, X, Zap } from 'lucide-react';
import { useHub } from '../hub-provider';
import { ModalDialog } from './modal-dialog';

export function BriefDrawer() {
  const { briefOpen, setBriefOpen, setResumeOpen, copyToClipboard } = useHub();

  return (
    <ModalDialog
      open={briefOpen}
      onClose={() => setBriefOpen(false)}
      labelledBy="brief-drawer-title"
      as="aside"
      backdropClassName="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      panelClassName="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-hairline bg-surface p-6 shadow-modal animate-drawer"
    >
      <div className="space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-hairline pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/35 bg-brand/15 px-2.5 py-0.5 text-[10px] font-semibold text-brand">
              <Zap className="h-3 w-3" />
              30-SECOND EXECUTIVE BRIEF
            </span>
            <h2 id="brief-drawer-title" className="mt-2 font-display text-xl font-extrabold text-ink">
              Hrishikesh Bharti
            </h2>
            <p className="text-xs text-muted">Java Backend Software Engineer • TCS (Banking Services)</p>
          </div>
          <button
            type="button"
            onClick={() => setBriefOpen(false)}
            className="rounded-lg border border-hairline bg-obsidian p-1.5 text-muted hover:text-ink"
            aria-label="Close introduction drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-hairline bg-obsidian p-3">
            <span className="text-[10px] uppercase text-muted">Experience</span>
            <div className="mt-0.5 text-lg font-bold text-ink tabular-nums">2+ Years</div>
            <span className="text-[11px] text-brand">TCS + MetaBrix</span>
          </div>
          <div className="rounded-xl border border-hairline bg-obsidian p-3">
            <span className="text-[10px] uppercase text-muted">Reliability</span>
            <div className="mt-0.5 text-lg font-bold text-mastery tabular-nums">99%</div>
            <span className="text-[11px] text-muted">Prod Java Services</span>
          </div>
          <div className="rounded-xl border border-hairline bg-obsidian p-3">
            <span className="text-[10px] uppercase text-muted">Deploy Effort</span>
            <div className="mt-0.5 text-lg font-bold text-ink tabular-nums">-40%</div>
            <span className="text-[11px] text-muted">Bash Automation</span>
          </div>
          <div className="rounded-xl border border-hairline bg-obsidian p-3">
            <span className="text-[10px] uppercase text-muted">Release Speed</span>
            <div className="mt-0.5 text-lg font-bold text-progress tabular-nums">+30%</div>
            <span className="text-[11px] text-muted">Jenkins &amp; Docker</span>
          </div>
        </div>

        <div className="space-y-1.5 rounded-xl border border-progress/30 bg-progress/10 p-3.5">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-progress">
            Verified Recognition @ TCS
          </div>
          <div className="text-xs font-semibold text-ink">🏆 Team of the Year - QA</div>
          <div className="text-xs font-semibold text-ink">🏆 Delivery Team of the Year</div>
        </div>

        <div className="space-y-2">
          <div className="text-[10.5px] uppercase tracking-wider text-muted">Core Production Stack</div>
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-md border border-brand/35 bg-brand/15 px-2.5 py-1 text-[11px] font-semibold text-brand">
              Java 21
            </span>
            <span className="rounded-md border border-mastery/30 bg-mastery/10 px-2.5 py-1 text-[11px] text-mastery">
              Spring Boot &amp; OIDC
            </span>
            {['PostgreSQL & Flyway', 'Docker & Jenkins CI/CD', 'GitHub Actions', 'Linux & Bash', 'Next.js & TypeScript', 'Python / YOLO / DeepSORT'].map(
              (item) => (
                <span
                  key={item}
                  className="rounded-md border border-hairline bg-obsidian px-2.5 py-1 text-[11px] text-ink"
                >
                  {item}
                </span>
              )
            )}
          </div>
        </div>

        <div className="rounded-xl border border-hairline bg-obsidian p-3.5 text-xs">
          <div className="text-[10px] uppercase tracking-wider text-muted">Education</div>
          <div className="mt-1 font-semibold text-ink">B.Tech Computer Science — LPU (2020–2024)</div>
          <div className="mt-0.5 text-muted">GPA: 7.89 / 10 • ML, AI, DBMS • Certifications: DSA, NLP, DBMS</div>
        </div>
      </div>

      <div className="mt-6 space-y-2 border-t border-hairline pt-4">
        <button
          type="button"
          onClick={() => {
            setBriefOpen(false);
            setResumeOpen(true);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white"
        >
          <Printer className="h-4 w-4" />
          View / Print Resume PDF
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() =>
              copyToClipboard('hrishikesh.bharti.dev@gmail.com', 'Email copied: hrishikesh.bharti.dev@gmail.com')
            }
            className="flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-obsidian px-3 py-2 text-[11px] text-ink transition hover:border-brand/50"
          >
            <Mail className="h-3.5 w-3.5 text-brand" />
            Copy Email
          </button>
          <button
            type="button"
            onClick={() => copyToClipboard('+91-7209739906', 'Phone copied: +91-7209739906')}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-obsidian px-3 py-2 text-[11px] text-ink transition hover:border-mastery/50"
          >
            <Phone className="h-3.5 w-3.5 text-mastery" />
            Copy Phone
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
