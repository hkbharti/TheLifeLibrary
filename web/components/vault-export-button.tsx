'use client';

import { Download } from 'lucide-react';
import type { Note } from '../lib/vault';

export function buildNoteMarkdown(note: Note): string {
  const lines: string[] = [
    '---',
    `title: "${note.title.replace(/"/g, '\\"')}"`,
    `slug: ${note.slug}`,
    `topic: "${note.topic.replace(/"/g, '\\"')}"`,
    `difficulty: ${note.difficulty || 'Medium'}`,
  ];
  if (note.tags && note.tags.length > 0) {
    lines.push(`tags: [${note.tags.map((t) => `"${t}"`).join(', ')}]`);
  }
  if (note.timeComplexity) lines.push(`time_complexity: "${note.timeComplexity}"`);
  if (note.spaceComplexity) lines.push(`space_complexity: "${note.spaceComplexity}"`);
  lines.push('---', '', `# ${note.title}`, '', note.body);

  if (note.edgeCases) {
    lines.push('', '## Edge Cases & Production Notes', '', note.edgeCases);
  }
  if (note.code) {
    lines.push('', '## Primary Implementation', '', '```java', note.code, '```');
  }
  if (note.pythonCode) {
    lines.push('', '## Python 3 Implementation', '', '```python', note.pythonCode, '```');
  }
  lines.push('');
  return lines.join('\n');
}

export default function VaultExportButton({
  note,
  compact = false,
}: {
  note: Note;
  compact?: boolean;
}) {
  function handleExport() {
    const md = buildNoteMarkdown(note);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.slug}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={handleExport}
      className={
        compact
          ? 'inline-flex items-center gap-1 rounded-md border border-hairline bg-surface px-2 py-1 text-[10.5px] font-medium text-muted transition hover:border-brand/50 hover:text-ink'
          : 'inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink transition hover:border-brand/60 hover:text-brand'
      }
      title={`Export ${note.slug}.md`}
    >
      <Download className="h-3.5 w-3.5 text-brand" />
      <span>Export .md</span>
    </button>
  );
}
