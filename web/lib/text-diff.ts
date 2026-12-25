export type DiffLine = {
  kind: 'same' | 'added' | 'removed';
  text: string;
};

export type DiffResult = {
  lines: DiffLine[];
  added: number;
  removed: number;
  changed: boolean;
};

/**
 * Computes a clean line-by-line LCS diff between two text snapshots.
 * Falls back gracefully to a simple before/after block for very large inputs (> 450 lines).
 */
export function computeLineDiff(beforeText: string, afterText: string): DiffResult {
  const normBefore = (beforeText ?? '').replace(/\r\n/g, '\n');
  const normAfter = (afterText ?? '').replace(/\r\n/g, '\n');

  if (normBefore === normAfter) {
    const lines = normAfter === '' ? [] : normAfter.split('\n').map((text) => ({ kind: 'same' as const, text }));
    return { lines, added: 0, removed: 0, changed: false };
  }

  const a = normBefore === '' ? [] : normBefore.split('\n');
  const b = normAfter === '' ? [] : normAfter.split('\n');

  if (a.length * b.length > 200_000) {
    const lines: DiffLine[] = [
      ...a.map((text) => ({ kind: 'removed' as const, text })),
      ...b.map((text) => ({ kind: 'added' as const, text })),
    ];
    return { lines, added: b.length, removed: a.length, changed: true };
  }

  const m = a.length;
  const n = b.length;
  const dp: Uint16Array[] = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let added = 0;
  let removed = 0;

  while (i < m && j < n) {
    if (a[i] === b[j]) {
      lines.push({ kind: 'same', text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({ kind: 'removed', text: a[i] });
      removed++;
      i++;
    } else {
      lines.push({ kind: 'added', text: b[j] });
      added++;
      j++;
    }
  }
  while (i < m) {
    lines.push({ kind: 'removed', text: a[i++] });
    removed++;
  }
  while (j < n) {
    lines.push({ kind: 'added', text: b[j++] });
    added++;
  }

  return { lines, added, removed, changed: added > 0 || removed > 0 };
}
