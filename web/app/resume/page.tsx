import Link from 'next/link';
import { Download, ExternalLink, FolderGit2 } from 'lucide-react';
import PrintResumeButton from '../../components/print-resume-button';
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

export const metadata = { title: 'Résumé | Hrishikesh Bharti' };

export default function ResumePage() {
  return (
    <article id="resume-printable" className="animate-view mx-auto max-w-4xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-hairline bg-surface p-6">
        <div>
          <span className="text-[11px] uppercase tracking-wider text-brand">Curriculum Vitae</span>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-ink sm:text-3xl">{resumeHeadline.name}</h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">{resumeHeadline.subtitle}</p>
          <address className="mt-3 flex flex-wrap gap-3 text-xs not-italic text-brand">
            <a href={`mailto:${profileLinks.email}`} className="hover:underline">
              {profileLinks.email}
            </a>
            <a href={`tel:${profileLinks.phone.replace(/-/g, '')}`} className="hover:underline">
              {profileLinks.phone}
            </a>
            <a href={profileLinks.linkedin} target="_blank" rel="noopener noreferrer" className="hover:underline">
              LinkedIn
            </a>
            <a href={profileLinks.github} target="_blank" rel="noopener noreferrer" className="hover:underline">
              GitHub
            </a>
          </address>
        </div>

        <div className="print-hide flex flex-wrap items-center gap-2">
          <PrintResumeButton />
          <a
            href="/hrishikesh-bharti-resume.pdf"
            download="Hrishikesh-Bharti-Resume.pdf"
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white"
          >
            <Download className="h-4 w-4" />
            Download résumé (PDF)
          </a>
        </div>
      </header>

      <section className="space-y-2 rounded-2xl border border-hairline bg-surface p-6">
        <h2 className="border-b border-hairline pb-2 font-display text-base font-bold text-ink">Summary</h2>
        <p className="pt-1 text-xs leading-relaxed text-muted sm:text-sm">{resumeHeadline.summary}</p>
      </section>

      <section className="space-y-3 rounded-2xl border border-hairline bg-surface p-6">
        <h2 className="border-b border-hairline pb-2 font-display text-base font-bold text-ink">Technical Skills</h2>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {skillGroups.map(({ name, items }) => (
            <div key={name} className="rounded-xl border border-hairline bg-obsidian p-3.5">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-brand">{name}</dt>
              <dd className="mt-1 text-xs text-muted">{items.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="space-y-4 rounded-2xl border border-hairline bg-surface p-6">
        <h2 className="border-b border-hairline pb-2 font-display text-base font-bold text-ink">Experience</h2>
        {experience.map(({ company, role, dates, location, highlights, awards }) => (
          <div key={company} className="rounded-xl border border-hairline bg-obsidian p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-ink">
                {role} · <span className="text-brand">{company}</span>
              </h3>
              <span className="text-xs text-muted">
                {dates} · {location}
              </span>
            </div>
            <ul className="mt-2.5 list-disc space-y-1 pl-5 text-xs text-muted">
              {highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
              {awards?.map((award) => (
                <li key={award} className="font-medium text-progress">
                  Team award · {award}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="space-y-3 rounded-2xl border border-hairline bg-surface p-6">
        <h2 className="border-b border-hairline pb-2 font-display text-base font-bold text-ink">Projects</h2>
        <div className="space-y-3">
          {featuredProjectsResume.map((proj) => (
            <div key={proj.slug} className="rounded-xl border border-hairline bg-obsidian p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-ink">
                  <Link href={proj.href} className="hover:text-brand">
                    {proj.name}
                  </Link>
                </h3>
                <div className="print-hide flex items-center gap-2 text-[11px]">
                  <a
                    href={proj.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-muted hover:text-brand"
                  >
                    <FolderGit2 className="h-3 w-3" />
                    GitHub
                  </a>
                  {proj.demoUrl && (
                    <a
                      href={proj.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-brand hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Live Demo
                    </a>
                  )}
                </div>
              </div>
              <p className="mt-1 text-xs italic text-brand">{proj.stack.join(', ')}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-muted">
                {proj.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="space-y-2 rounded-2xl border border-hairline bg-surface p-6">
          <h2 className="border-b border-hairline pb-2 font-display text-base font-bold text-ink">Education</h2>
          <h3 className="pt-1 font-display text-sm font-bold text-ink">{education.institution}</h3>
          <p className="text-xs font-medium text-brand">{education.degree}</p>
          <p className="text-xs text-muted">{education.details}</p>
          <p className="text-xs text-muted">{education.coursework}</p>
        </section>

        <section className="space-y-2 rounded-2xl border border-hairline bg-surface p-6">
          <h2 className="border-b border-hairline pb-2 font-display text-base font-bold text-ink">
            Certifications &amp; Languages
          </h2>
          <ul className="list-disc space-y-1 pl-5 pt-1 text-xs text-muted">
            {certifications.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <p className="pt-2 text-xs text-ink">Languages · {spokenLanguages.join(', ')}</p>
        </section>
      </div>
    </article>
  );
}
