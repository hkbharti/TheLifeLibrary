'use client';

import { useState } from 'react';
import { Copy, X } from 'lucide-react';
import { ARCH_NODE_SPECS, ASCII_BLUEPRINT_FULL } from '../../lib/hub-data';
import { useHub } from '../hub-provider';
import { ModalDialog } from './modal-dialog';

export function ArchModal() {
  const { archModal, setArchModal, copyToClipboard } = useHub();
  const [selectedNode, setSelectedNode] = useState<keyof typeof ARCH_NODE_SPECS>('backend');

  const spec = ARCH_NODE_SPECS[selectedNode];

  return (
    <ModalDialog
      open={Boolean(archModal)}
      onClose={() => setArchModal(null)}
      labelledBy="arch-modal-title"
      panelClassName="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-hairline bg-surface p-6 shadow-modal animate-view"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
        <div>
          <span className="text-[11px] uppercase tracking-wider text-brand">System Architecture Blueprint</span>
          <h3 id="arch-modal-title" className="mt-0.5 font-display text-lg font-bold text-ink">
            Hrishikesh Bharti — Modular Java Monolith + Python ML Inference
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-hairline bg-obsidian p-1">
            <button
              type="button"
              onClick={() => setArchModal('topology')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                archModal === 'topology' ? 'bg-brand text-brandInk' : 'text-muted hover:text-ink'
              }`}
            >
              Interactive 4-Tier Topology
            </button>
            <button
              type="button"
              onClick={() => setArchModal('ascii')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                archModal === 'ascii' ? 'bg-brand text-brandInk' : 'text-muted hover:text-ink'
              }`}
            >
              ASCII System Blueprint
            </button>
          </div>
          <button
            type="button"
            onClick={() => setArchModal(null)}
            className="rounded-lg border border-hairline bg-obsidian p-1.5 text-muted hover:text-ink"
            aria-label="Close architecture modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {archModal === 'topology' ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-hairline bg-obsidian p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between text-[10.5px] text-muted">
              <span>CLICK ANY ARCHITECTURAL LAYER TO INSPECT PROTOCOLS &amp; LATENCY BUDGETS</span>
              <span className="font-semibold text-mastery">4 ACTIVE TIERS</span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {(
                [
                  {
                    key: 'client',
                    tier: '01 // Client Layer',
                    badge: 'LIVE',
                    color: 'text-brand',
                    badgeBg: 'bg-mastery/15 text-mastery',
                    title: 'Next.js 16 (App Router)',
                    desc: 'TypeScript, Tailwind CSS, Role-Aware Views, Cmd+K Search Palette.',
                  },
                  {
                    key: 'backend',
                    tier: '02 // API Gateway & Core Backend',
                    badge: 'LIVE • Java 21',
                    color: 'text-mastery',
                    badgeBg: 'bg-mastery/15 text-mastery',
                    title: 'Spring Boot 4',
                    desc: 'Spring Security OIDC/JWT RBAC, Projects & Vault APIs, GitHub Snapshot Cache.',
                  },
                  {
                    key: 'ml',
                    tier: '03 // ML Inference Service',
                    badge: 'PLANNED',
                    color: 'text-progress',
                    badgeBg: 'bg-progress/15 text-progress',
                    title: 'Python FastAPI + all-MiniLM-L6-v2',
                    desc: 'Planned ONNX Runtime semantic embeddings with keyword fallback.',
                  },
                  {
                    key: 'data',
                    tier: '04 // Data & Vector Layer',
                    badge: 'PG LIVE • Vector PLANNED',
                    color: 'text-brand',
                    badgeBg: 'bg-brand/15 text-brand',
                    title: 'PostgreSQL 16 + Flyway (pgvector/Redis Planned)',
                    desc: 'Transactional SQL live today; pgvector HNSW & Redis caching planned.',
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSelectedNode(item.key)}
                  className={`rounded-xl border bg-surface p-4 text-left transition hover:border-brand ${
                    selectedNode === item.key ? 'border-brand' : 'border-hairline'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-semibold uppercase ${item.color}`}>{item.tier}</span>
                    <span className={`rounded px-2 py-0.5 text-[10px] ${item.badgeBg}`}>{item.badge}</span>
                  </div>
                  <div className="mt-1.5 font-display text-sm font-bold text-ink">{item.title}</div>
                  <p className="mt-1 text-xs text-muted">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-hairline bg-obsidian p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-sm font-bold text-ink">{spec.title}</h4>
              <span className="rounded-md border border-brand/30 bg-brand/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-brand">
                {spec.badge}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-mastery tabular-nums">
              <span>Interface: {spec.endpoint}</span>
              <span>•</span>
              <span>SLA / Budget: {spec.latency}</span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-muted">{spec.summary}</p>
          </div>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">End-to-End Request &amp; RBAC Vector Indexing Topology</span>
            <button
              type="button"
              onClick={() => copyToClipboard(ASCII_BLUEPRINT_FULL, 'ASCII System Architecture diagram copied')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink transition hover:border-brand/50 hover:text-brand"
            >
              <Copy className="h-3.5 w-3.5 text-brand" />
              Copy ASCII Diagram
            </button>
          </div>
          <pre className="overflow-x-auto rounded-xl border border-hairline bg-obsidian p-4 font-mono text-xs leading-relaxed text-ink">
            {ASCII_BLUEPRINT_FULL}
          </pre>
        </div>
      )}
    </ModalDialog>
  );
}
