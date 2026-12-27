import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, BookOpen, CheckCircle2, ExternalLink, FolderGit2, Pencil, Scale, Sparkles } from 'lucide-react';
import { ASCII_BLUEPRINT_FULL } from '../../../lib/hub-data';
import { ownerSession } from '../../../lib/owner';
import { getAdrsForProject } from '../../../lib/project-adrs';
import { getOwnerInterviewQasForProject } from '../../../lib/project-interview-qa.server';
import { getUniqueHighlightsForProject } from '../../../lib/project-unique-features';
import { getProjectBySlug } from '../../../lib/projects';
import CpuVisualizer from '../../../components/cpu-visualizer';
import { ProjectInterviewPrep } from '../../../components/project-interview-prep';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug, false);
  if (!project) {
    return { title: 'Project Case Study | Hrishikesh Bharti' };
  }
  const description = project.tagline ? `${project.tagline} — ${project.summary}` : project.summary;
  return {
    title: `${project.title} | Hrishikesh Bharti`,
    description,
    openGraph: {
      title: `${project.title} | Hrishikesh Bharti`,
      description,
      type: 'article',
      images: project.screenshotUrl ? [project.screenshotUrl] : ['/opengraph-image'],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${project.title} | Hrishikesh Bharti`,
      description,
      images: project.screenshotUrl ? [project.screenshotUrl] : ['/opengraph-image'],
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let isOwner = false;
  try {
    isOwner = Boolean(await ownerSession());
  } catch {
    isOwner = false;
  }

  const project = await getProjectBySlug(slug, isOwner);
  if (!project) notFound();
  const adrs = getAdrsForProject(project.slug);
  const uniqueHighlights = getUniqueHighlightsForProject(project.slug);
  // Strictly server-gated: public visitors never receive private interview Q&A payloads.
  const ownerInterviewQas = isOwner ? getOwnerInterviewQasForProject(project.slug) : [];

  return (
    <article className="animate-view space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition hover:text-brand"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Projects
        </Link>
        {isOwner && (
          <Link
            href={`/projects?edit=${encodeURIComponent(project.slug)}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand/40 bg-brand/15 px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Project
          </Link>
        )}
      </div>

      <header className="space-y-4 rounded-2xl border border-brand/40 bg-surface p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-brand/30 bg-brand/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-brand">
            {project.category}
          </span>
          {project.collectionName && (
            <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 text-[10.5px] font-medium text-ink">
              {project.collectionName}
            </span>
          )}
          <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 text-[10.5px] font-medium text-muted">
            {project.statusLabel}
          </span>
          {project.metricBadge && (
            <span className="rounded-md border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10.5px] font-semibold text-mastery">
              {project.metricBadge}
            </span>
          )}
          {project.timeframe && <span className="text-xs text-muted">{project.timeframe}</span>}
          {!project.published && (
            <span className="rounded-md border border-progress/35 bg-progress/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-progress">
              DRAFT (OWNER PREVIEW)
            </span>
          )}
        </div>

        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{project.title}</h1>
          {project.tagline && <p className="mt-1 text-sm font-medium text-brand">{project.tagline}</p>}
        </div>

        <p className="max-w-3xl text-sm leading-relaxed text-muted">{project.summary}</p>

        {project.techStack.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {project.techStack.map((item) => (
              <span
                key={item}
                className="rounded-md border border-hairline bg-obsidian px-2.5 py-1 text-xs font-medium text-ink"
              >
                {item}
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 border-t border-hairline pt-4">
          {project.repoUrl && (
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-obsidian px-4 py-2 text-xs font-semibold text-ink transition hover:border-brand/50 hover:text-brand"
            >
              <FolderGit2 className="h-3.5 w-3.5 text-brand" />
              View Repository
            </a>
          )}
          {project.demoUrl && (
            project.demoUrl.startsWith('/') ? (
              <Link
                href={project.demoUrl}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Live View
              </Link>
            ) : (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Live Demo
              </a>
            )
          )}
        </div>
      </header>

      {project.screenshotUrl && (
        <section className="overflow-hidden rounded-2xl border border-hairline bg-surface p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={project.screenshotUrl}
            alt={`${project.title} screenshot`}
            className="max-h-[460px] w-full rounded-xl object-cover"
          />
        </section>
      )}

      {/* Interactive Preview Section */}
      {project.previewType === 'cpu-visualizer' && <CpuVisualizer />}

      {project.previewType === 'architecture' && (
        <section className="rounded-2xl border border-hairline bg-surface p-6">
          <h2 className="font-display text-base font-bold text-ink">System Architecture Blueprint</h2>
          <pre className="mt-3 overflow-x-auto rounded-xl border border-hairline bg-obsidian p-4 font-mono text-xs leading-relaxed text-ink">
            {project.previewSnippet || ASCII_BLUEPRINT_FULL}
          </pre>
        </section>
      )}

      {project.previewType === 'showcase' && project.previewSnippet && (
        <section className="rounded-2xl border border-hairline bg-surface p-6">
          <h2 className="font-display text-base font-bold text-ink">Architecture &amp; Preview Blueprint</h2>
          <pre className="mt-3 overflow-x-auto rounded-xl border border-hairline bg-obsidian p-4 font-mono text-xs leading-relaxed text-ink">
            {project.previewSnippet}
          </pre>
        </section>
      )}

      {/* Detailed Explanation Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {project.problem && (
          <section className="rounded-2xl border border-hairline bg-surface p-6">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-progress">
              Problem &amp; Constraints
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted">{project.problem}</p>
          </section>
        )}

        {project.architecture && (
          <section className="rounded-2xl border border-hairline bg-surface p-6">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-brand">
              Architecture &amp; Decisions
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted">{project.architecture}</p>
          </section>
        )}
      </div>

      {project.outcomes.length > 0 && (
        <section className="rounded-2xl border border-hairline bg-surface p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-mastery">
            Verified Outcomes &amp; Impact
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-ink">
            {project.outcomes.map((o) => (
              <li key={o} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-mastery" />
                <span>{o}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {uniqueHighlights.length > 0 && (
        <section className="space-y-4 rounded-2xl border border-mastery/30 bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-mastery">
                <Sparkles className="h-3.5 w-3.5" />
                What Makes This Project Unique
              </div>
              <h2 className="mt-0.5 font-display text-base font-bold text-ink">
                Distinctive Engineering Implementations &amp; Deep Technical Highlights
              </h2>
            </div>
            <span className="rounded-md border border-hairline bg-obsidian px-2.5 py-1 font-mono text-[10.5px] text-muted">
              {uniqueHighlights.length} Key Implementations
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {uniqueHighlights.map((item) => (
              <div key={item.title} className="flex flex-col justify-between space-y-2.5 rounded-xl border border-hairline bg-obsidian p-4">
                <div className="space-y-1.5">
                  <span className="inline-block rounded bg-mastery/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-mastery">
                    {item.badge}
                  </span>
                  <h3 className="font-display text-sm font-bold text-ink">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-muted">{item.explanation}</p>
                </div>
                <div className="rounded-lg border border-hairline bg-surface/70 px-3 py-1.5 text-[11px] text-brand">
                  <strong>Verification:</strong> {item.proof}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {adrs.length > 0 && (
        <section className="space-y-4 rounded-2xl border border-brand/30 bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-brand">
                <Scale className="h-3.5 w-3.5" />
                Architecture Decision Records (ADRs)
              </div>
              <h2 className="mt-0.5 font-display text-base font-bold text-ink">
                Key Engineering Trade-offs &amp; Rationale
              </h2>
            </div>
            <span className="rounded-md border border-hairline bg-obsidian px-2.5 py-1 font-mono text-[10.5px] text-muted">
              {adrs.length} Documented Decisions
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {adrs.map((adr) => (
              <div key={adr.id} className="flex flex-col justify-between space-y-3 rounded-xl border border-hairline bg-obsidian p-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-brand/15 px-2 py-0.5 font-mono text-[10px] font-bold text-brand">
                      {adr.id}
                    </span>
                    <span className="rounded border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10px] font-semibold text-mastery">
                      {adr.status}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-ink">{adr.title}</h3>
                  <p className="text-xs leading-relaxed text-muted">
                    <strong className="text-ink">Context:</strong> {adr.context}
                  </p>
                  <p className="text-xs leading-relaxed text-muted">
                    <strong className="text-brand">Decision:</strong> {adr.decision}
                  </p>
                  <p className="text-xs leading-relaxed text-muted">
                    <strong className="text-progress">Alternatives Rejected:</strong> {adr.alternativesRejected}
                  </p>
                </div>
                <div className="rounded-lg border border-hairline bg-surface/70 px-3 py-2 text-[11px] leading-relaxed text-ink/90">
                  <strong className="text-mastery">Trade-off &amp; Result:</strong> {adr.tradeoff}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Owner-Only Private Interview Q&A Bank — completely omitted for public visitors */}
      {isOwner && ownerInterviewQas.length > 0 && (
        <ProjectInterviewPrep projectTitle={project.title} items={ownerInterviewQas} />
      )}
      {project.relatedNotes && project.relatedNotes.length > 0 && (
        <section className="rounded-2xl border border-hairline bg-surface p-6">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-brand" />
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-brand">
              Related Published Vault Notes
            </h2>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {project.relatedNotes.map((note) => (
              <Link
                key={note.slug}
                href={`/vault/${note.slug}`}
                className="group flex items-center justify-between rounded-xl border border-hairline bg-obsidian p-4 transition hover:border-brand/50"
              >
                <div>
                  <div className="text-xs font-bold text-ink group-hover:text-brand">{note.title}</div>
                  <div className="mt-0.5 text-[11px] text-muted">
                    {note.topic} • {note.difficulty}
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-muted group-hover:text-brand" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Owner-Only Private Interview Q&A Bank — completely omitted for public visitors */}
      {isOwner && ownerInterviewQas.length > 0 && (
        <ProjectInterviewPrep projectTitle={project.title} items={ownerInterviewQas} />
      )}
    </article>
  );
}
