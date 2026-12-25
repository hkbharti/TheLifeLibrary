'use client';

import { computeLineDiff, type DiffResult } from '../lib/text-diff';
import type { NoteRevision } from '../lib/vault';

export type CurrentNoteSnapshot = {
  title: string;
  topic: string;
  difficulty: string;
  timeComplexity: string;
  spaceComplexity: string;
  tagsText: string;
  edgeCases: string;
  body: string;
  code: string;
  pythonCode: string;
};

function DiffBlock({ label, diff }: { label: string; diff: DiffResult }) {
  if (!diff.changed) return null;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10.5px]">
        <span className="font-semibold text-ink">{label}</span>
        <span className="font-mono tabular-nums">
          <span className="text-mastery">+{diff.added}</span>
          <span className="mx-1 text-muted">/</span>
          <span className="text-rose-400">-{diff.removed}</span>
        </span>
      </div>
      <div className="max-h-56 overflow-auto rounded-lg border border-hairline bg-obsidian font-mono text-[11px] leading-relaxed">
        {diff.lines.map((line, idx) => (
          <div
            key={idx}
            className={`whitespace-pre-wrap break-words px-2.5 py-0.5 ${
              line.kind === 'added'
                ? 'bg-mastery/15 text-mastery'
                : line.kind === 'removed'
                  ? 'bg-rose-500/15 text-rose-400 line-through decoration-rose-400/40'
                  : 'text-muted'
            }`}
          >
            <span className="mr-2 inline-block w-3 select-none opacity-75">
              {line.kind === 'added' ? '+' : line.kind === 'removed' ? '-' : ' '}
            </span>
            {line.text || ' '}
          </div>
        ))}
      </div>
    </div>
  );
}

export function VaultRevisionDiff({
  revision,
  current,
  targetLabel = 'Current Editor',
}: {
  revision: NoteRevision;
  current: CurrentNoteSnapshot;
  targetLabel?: string;
}) {
  const revTags = (revision.tags ?? []).join(', ');
  const metaChanges: { field: string; before: string; after: string }[] = [];

  if (revision.title !== current.title) {
    metaChanges.push({ field: 'Title', before: revision.title, after: current.title });
  }
  if (revision.topic !== current.topic) {
    metaChanges.push({ field: 'Topic', before: revision.topic, after: current.topic });
  }
  if ((revision.difficulty ?? 'Medium') !== current.difficulty) {
    metaChanges.push({ field: 'Difficulty', before: revision.difficulty ?? 'Medium', after: current.difficulty });
  }
  if (revTags !== current.tagsText.trim()) {
    metaChanges.push({ field: 'Tags', before: revTags || '(none)', after: current.tagsText.trim() || '(none)' });
  }
  if ((revision.timeComplexity ?? '') !== current.timeComplexity) {
    metaChanges.push({
      field: 'Time Big-O',
      before: revision.timeComplexity || '(none)',
      after: current.timeComplexity || '(none)',
    });
  }
  if ((revision.spaceComplexity ?? '') !== current.spaceComplexity) {
    metaChanges.push({
      field: 'Space Big-O',
      before: revision.spaceComplexity || '(none)',
      after: current.spaceComplexity || '(none)',
    });
  }
  if ((revision.edgeCases ?? '') !== current.edgeCases) {
    metaChanges.push({
      field: 'Edge Cases',
      before: revision.edgeCases || '(none)',
      after: current.edgeCases || '(none)',
    });
  }

  const bodyDiff = computeLineDiff(revision.body ?? '', current.body ?? '');
  const codeDiff = computeLineDiff(revision.code ?? '', current.code ?? '');
  const pythonDiff = computeLineDiff(revision.pythonCode ?? '', current.pythonCode ?? '');

  const hasAnyDiff = metaChanges.length > 0 || bodyDiff.changed || codeDiff.changed || pythonDiff.changed;

  return (
    <div className="mt-3 space-y-3 border-t border-hairline pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-ink">
          Changes: <span className="font-mono text-rose-400">Rev #{revision.id}</span> →{' '}
          <span className="font-mono text-mastery">{targetLabel}</span>
        </span>
        <span className="text-[10px] text-muted">Red = in Rev #{revision.id} · Green = in {targetLabel}</span>
      </div>

      {!hasAnyDiff ? (
        <p className="rounded-lg border border-hairline bg-obsidian px-3 py-2 text-xs text-muted">
          No differences — Rev #{revision.id} matches {targetLabel} identically.
        </p>
      ) : (
        <>
          {metaChanges.length > 0 && (
            <div className="space-y-1.5 rounded-lg border border-hairline bg-obsidian p-2.5 text-[11px]">
              {metaChanges.map((m) => (
                <div key={m.field} className="flex flex-wrap items-baseline gap-1.5">
                  <span className="font-semibold text-ink">{m.field}:</span>
                  <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10.5px] text-rose-400 line-through">
                    {m.before}
                  </span>
                  <span className="text-muted">→</span>
                  <span className="rounded bg-mastery/15 px-1.5 py-0.5 font-mono text-[10.5px] text-mastery">
                    {m.after}
                  </span>
                </div>
              ))}
            </div>
          )}

          <DiffBlock label="Intuition & Explanation (Body)" diff={bodyDiff} />
          <DiffBlock label="Primary Code (Java / SQL)" diff={codeDiff} />
          <DiffBlock label="Python 3 Code" diff={pythonDiff} />
        </>
      )}
    </div>
  );
}
