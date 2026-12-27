'use client';

import { useRef } from 'react';
import { Copy, Download, Printer, X } from 'lucide-react';
import {
  certifications,
  education,
  experience,
  featuredProjectsResume,
  profileLinks,
  resumeHeadline,
  skillGroups,
  spokenLanguages,
} from '../../lib/portfolio';
import { useHub } from '../hub-provider';
import { ModalDialog } from './modal-dialog';

export function ResumeModal() {
  const { resumeOpen, setResumeOpen, copyToClipboard } = useHub();
  const printableRef = useRef<HTMLDivElement>(null);

  return (
    <ModalDialog
      open={resumeOpen}
      onClose={() => setResumeOpen(false)}
      labelledBy="resume-modal-title"
      panelClassName="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-hairline bg-surface p-6 shadow-modal animate-view"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
        <div>
          <h3 id="resume-modal-title" className="font-display text-base font-bold text-ink">
            {resumeHeadline.name} — Formatted Curriculum Vitae
          </h3>
          <p className="text-xs text-muted">Print-ready A4 layout • Save as PDF or copy plain text</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/hrishikesh-bharti-resume.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink hover:border-mastery/50"
          >
            <Download className="h-3.5 w-3.5 text-mastery" />
            PDF File
          </a>
          <button
            type="button"
            onClick={() => {
              if (printableRef.current) {
                copyToClipboard(printableRef.current.innerText, 'Full Resume text copied to clipboard');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink hover:border-brand/50"
          >
            <Copy className="h-3.5 w-3.5 text-brand" />
            Copy Text
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={() => setResumeOpen(false)}
            className="rounded-lg p-1.5 text-muted hover:bg-obsidian hover:text-ink"
            aria-label="Close resume modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        id="resume-printable"
        ref={printableRef}
        className="mt-4 space-y-4 rounded-xl border border-hairline bg-obsidian p-6 text-xs leading-relaxed text-muted"
      >
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-hairline pb-3">
          <div>
            <h2 className="font-display text-xl font-extrabold uppercase text-ink">{resumeHeadline.name}</h2>
            <div className="text-xs font-semibold uppercase text-brand">{resumeHeadline.title}</div>
          </div>
          <div className="space-y-0.5 text-[11px] sm:text-right">
            <div>
              {profileLinks.phone} | {profileLinks.email}
            </div>
            <div>linkedin.com/in/rishikesh-bharti | github.com/hkbharti</div>
          </div>
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Summary</div>
          <p className="mt-1">{resumeHeadline.summary}</p>
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Technical Skills</div>
          <div className="mt-1 space-y-0.5">
            {skillGroups.map((group) => (
              <div key={group.name}>
                <strong className="text-ink">{group.name}:</strong> {group.items.join(', ')}
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Experience</div>
          <div className="mt-2 space-y-3">
            {experience.map((job) => (
              <div key={job.company}>
                <div className="flex flex-wrap justify-between font-semibold text-ink">
                  <span>
                    {job.role} — {job.company}
                  </span>
                  <span className="text-[11px] text-muted">
                    {job.dates} | {job.location}
                  </span>
                </div>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {job.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Projects</div>
          <div className="mt-2 space-y-2.5">
            {featuredProjectsResume.map((proj) => (
              <div key={proj.slug}>
                <div className="flex flex-wrap justify-between font-semibold text-ink">
                  <span>{proj.name}</span>
                  <span className="text-[10.5px] font-normal italic text-brand">{proj.stack.join(', ')}</span>
                </div>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {proj.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-hairline pt-3 sm:grid-cols-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Education</div>
            <div className="mt-1 font-semibold text-ink">{education.institution}</div>
            <div>{education.degree}</div>
            <div>{education.details}</div>
            <div>{education.coursework}</div>
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Certifications &amp; Languages</div>
            <div className="mt-1">
              <strong className="text-ink">Certifications:</strong> {certifications.join(', ')}
            </div>
            <div className="mt-1">
              <strong className="text-ink">Languages:</strong> {spokenLanguages.join(', ')}
            </div>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
