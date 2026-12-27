'use client';

import Link from 'next/link';
import { ArrowUpRight, FileText, Mail, Phone, Search, Zap } from 'lucide-react';
import { profileLinks } from '../lib/portfolio';
import { useHub } from './hub-provider';

export default function SiteFooter() {
  const { copyToClipboard, setBriefOpen, setResumeOpen } = useHub();

  return (
    <footer className="mt-auto border-t border-hairline bg-surface/60 print:hidden">
      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 px-4 py-6 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8 xl:px-10">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-bold text-ink">Hrishikesh Bharti</span>
            <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 font-mono text-[10px] text-muted">
              Java 21 • Spring Boot 4 • Next.js 16 • PostgreSQL
            </span>
          </div>
          <p className="text-xs text-muted">
            Personal Portfolio &amp; Knowledge Hub — built with Auth0 / OIDC RBAC and live PostgreSQL persistence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={profileLinks.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink transition hover:border-brand/60 hover:text-brand"
          >
            GitHub
            <ArrowUpRight className="h-3.5 w-3.5 text-brand" />
          </a>
          <a
            href={profileLinks.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink transition hover:border-brand/60 hover:text-brand"
          >
            LinkedIn
            <ArrowUpRight className="h-3.5 w-3.5 text-brand" />
          </a>
          <button
            type="button"
            onClick={() =>
              copyToClipboard(profileLinks.email, `Email copied: ${profileLinks.email}`)
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink transition hover:border-brand/60 hover:text-brand"
          >
            <Mail className="h-3.5 w-3.5 text-brand" />
            Copy Email
          </button>
          <button
            type="button"
            onClick={() => copyToClipboard(profileLinks.phone, `Phone copied: ${profileLinks.phone}`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink transition hover:border-mastery/60 hover:text-mastery"
          >
            <Phone className="h-3.5 w-3.5 text-mastery" />
            Copy Phone
          </button>
          <button
            type="button"
            onClick={() => setBriefOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand/35 bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
          >
            <Zap className="h-3.5 w-3.5" />
            30s Brief
          </button>
          <button
            type="button"
            onClick={() => setResumeOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-muted transition hover:border-mastery/60 hover:text-ink"
          >
            <FileText className="h-3.5 w-3.5 text-mastery" />
            Résumé
          </button>
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-muted transition hover:border-brand/60 hover:text-ink"
          >
            <Search className="h-3.5 w-3.5 text-brand" />
            Search
          </Link>
        </div>
      </div>
    </footer>
  );
}
