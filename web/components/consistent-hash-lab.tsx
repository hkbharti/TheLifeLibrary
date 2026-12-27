'use client';

import { useMemo, useState } from 'react';
import { Plus, RotateCcw, Server, Trash2 } from 'lucide-react';

type RingNode = {
  id: string;
  color: string;
};

const NODE_PALETTE = ['#6366F1', '#10B981', '#F59E0B', '#EC4899', '#06B6D4', '#8B5CF6'];

const DEFAULT_NODES: RingNode[] = [
  { id: 'node-us-east', color: '#6366F1' },
  { id: 'node-eu-west', color: '#10B981' },
  { id: 'node-ap-south', color: '#F59E0B' },
];

const SAMPLE_KEYS = [
  'user:1001',
  'user:2048',
  'order:9912',
  'order:4421',
  'session:ab89',
  'session:f41c',
  'book:ddia',
  'book:atomic',
  'note:lsm-tree',
  'note:b-tree',
  'cache:feed-7',
  'cache:rank-3',
  'job:ci-882',
  'job:sync-19',
  'metric:cpu-4',
  'metric:mem-9',
];

/** Deterministic 32-bit FNV-1a hash mapped to [0, 360) degrees on the hash ring. */
function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function hashToAngle(input: string): number {
  return (fnv1a32(input) / 0xffffffff) * 360;
}

type VNodePoint = {
  vnodeKey: string;
  nodeId: string;
  color: string;
  angle: number;
};

function computeAssignments(nodes: RingNode[], vnodesPerNode: number, keys: string[]) {
  const vnodes: VNodePoint[] = [];
  for (const node of nodes) {
    for (let v = 0; v < vnodesPerNode; v++) {
      const vnodeKey = `${node.id}#v${v}`;
      vnodes.push({
        vnodeKey,
        nodeId: node.id,
        color: node.color,
        angle: hashToAngle(vnodeKey),
      });
    }
  }
  vnodes.sort((a, b) => a.angle - b.angle);

  const assignments: Record<string, { nodeId: string; color: string; angle: number }> = {};
  for (const key of keys) {
    const angle = hashToAngle(key);
    if (vnodes.length === 0) continue;
    const target = vnodes.find((vn) => vn.angle >= angle) ?? vnodes[0];
    assignments[key] = { nodeId: target.nodeId, color: target.color, angle };
  }
  return { vnodes, assignments };
}

export function ConsistentHashLab() {
  const [nodes, setNodes] = useState<RingNode[]>(DEFAULT_NODES);
  const [vnodesPerNode, setVnodesPerNode] = useState(3);
  const [keys, setKeys] = useState<string[]>(SAMPLE_KEYS.slice(0, 12));
  const [newKeyInput, setNewKeyInput] = useState('');
  const [prevAssignments, setPrevAssignments] = useState<Record<string, string>>({});
  const [lastEvent, setLastEvent] = useState<string>(
    'Add or remove a server node to observe minimal key migration (≈ 1/N keys moved vs. ~75% with naive hash % N).'
  );

  const { vnodes, assignments } = useMemo(
    () => computeAssignments(nodes, vnodesPerNode, keys),
    [nodes, vnodesPerNode, keys]
  );

  const movedKeys = useMemo(() => {
    const moved = new Set<string>();
    for (const key of keys) {
      const prev = prevAssignments[key];
      const cur = assignments[key]?.nodeId;
      if (prev && cur && prev !== cur) {
        moved.add(key);
      }
    }
    return moved;
  }, [keys, prevAssignments, assignments]);

  const distribution = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const n of nodes) counts[n.id] = 0;
    for (const key of keys) {
      const owner = assignments[key]?.nodeId;
      if (owner && owner in counts) counts[owner]++;
    }
    return counts;
  }, [nodes, keys, assignments]);

  function snapshotCurrentOwners() {
    const snap: Record<string, string> = {};
    for (const key of keys) {
      if (assignments[key]) snap[key] = assignments[key].nodeId;
    }
    setPrevAssignments(snap);
  }

  function handleAddNode() {
    if (nodes.length >= 6) return;
    snapshotCurrentOwners();
    const candidates = ['node-us-west', 'node-eu-central', 'node-ap-east', 'node-sa-east', 'node-ca-central'];
    const nextId = candidates.find((c) => !nodes.some((n) => n.id === c)) ?? `node-${nodes.length + 1}`;
    const color = NODE_PALETTE[nodes.length % NODE_PALETTE.length];
    setNodes((prev) => [...prev, { id: nextId, color }]);
    setLastEvent(`Added ${nextId} (${vnodesPerNode} virtual nodes) — only keys directly counter-clockwise migrated.`);
  }

  function handleRemoveNode(id: string) {
    if (nodes.length <= 1) return;
    snapshotCurrentOwners();
    setNodes((prev) => prev.filter((n) => n.id !== id));
    setLastEvent(`Removed ${id} — only keys owned by ${id} shifted clockwise to the next live virtual node.`);
  }

  function handleAddKey(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newKeyInput.trim();
    if (!trimmed || keys.includes(trimmed)) return;
    setKeys((prev) => [...prev, trimmed]);
    setNewKeyInput('');
    setLastEvent(`Hashed key "${trimmed}" onto ring at ${hashToAngle(trimmed).toFixed(1)}°.`);
  }

  function handleReset() {
    setNodes(DEFAULT_NODES);
    setVnodesPerNode(3);
    setKeys(SAMPLE_KEYS.slice(0, 12));
    setPrevAssignments({});
    setLastEvent('Reset ring to 3 nodes × 3 virtual nodes with 12 keys.');
  }

  const cx = 175;
  const cy = 175;
  const ringR = 122;
  const keyR = 96;

  function polar(radius: number, angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
  }

  const movedPct = keys.length > 0 ? Math.round((movedKeys.size / keys.length) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-obsidian p-4">
        <div>
          <h3 className="font-display text-sm font-bold text-ink">
            Consistent Hashing Ring (FNV-1a 32-bit + Virtual Nodes)
          </h3>
          <p className="mt-0.5 text-xs text-muted">{lastEvent}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAddNode}
            disabled={nodes.length >= 6}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Node ({nodes.length}/6)
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-muted hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Live SVG Hash Ring */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-hairline bg-obsidian p-4 lg:col-span-6">
          <svg viewBox="0 0 350 350" className="w-full max-w-[340px]" role="img" aria-label="Consistent Hashing Ring">
            {/* Ring circle */}
            <circle cx={cx} cy={cy} r={ringR} fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth={2} />
            <circle
              cx={cx}
              cy={cy}
              r={keyR}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.09}
              strokeDasharray="3 4"
              strokeWidth={1}
            />

            {/* Center telemetry */}
            <text x={cx} y={cy - 14} textAnchor="middle" className="fill-ink font-mono text-[13px] font-bold">
              {vnodes.length} VNodes
            </text>
            <text x={cx} y={cy + 4} textAnchor="middle" className="fill-muted font-mono text-[10px]">
              {keys.length} Keys Mapped
            </text>
            <text
              x={cx}
              y={cy + 22}
              textAnchor="middle"
              className={`font-mono text-[10.5px] font-semibold ${
                movedKeys.size > 0 ? 'fill-progress' : 'fill-mastery'
              }`}
            >
              {movedKeys.size > 0 ? `${movedKeys.size} moved (${movedPct}%)` : '0% churn'}
            </text>

            {/* Key markers on inner track */}
            {keys.map((key) => {
              const info = assignments[key];
              if (!info) return null;
              const p = polar(keyR, info.angle);
              const isMoved = movedKeys.has(key);
              return (
                <g key={key}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isMoved ? 5.5 : 4}
                    fill={info.color}
                    stroke={isMoved ? '#F59E0B' : '#0c1016'}
                    strokeWidth={isMoved ? 2 : 1.2}
                  >
                    <title>{`${key} → ${info.nodeId} (${info.angle.toFixed(1)}°)`}</title>
                  </circle>
                </g>
              );
            })}

            {/* Virtual node points on outer ring */}
            {vnodes.map((vn) => {
              const p = polar(ringR, vn.angle);
              const lbl = polar(ringR + 18, vn.angle);
              return (
                <g key={vn.vnodeKey}>
                  <circle cx={p.x} cy={p.y} r={6.5} fill={vn.color} stroke="#0c1016" strokeWidth={2}>
                    <title>{`${vn.vnodeKey} (${vn.angle.toFixed(1)}°)`}</title>
                  </circle>
                  <text
                    x={lbl.x}
                    y={lbl.y + 3}
                    textAnchor="middle"
                    className="fill-muted font-mono text-[8.5px]"
                  >
                    {vn.vnodeKey.replace('node-', '')}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[10.5px] text-muted">
            <span>Outer dots = Virtual Server Nodes</span>
            <span>•</span>
            <span>Inner dots = Hashed Keys (clockwise routing)</span>
            <span>•</span>
            <span className="text-progress">Amber ring = Migrated on last change</span>
          </div>
        </div>

        {/* Right: Controls, Load Distribution & Key Inspector */}
        <div className="space-y-4 lg:col-span-6">
          {/* Virtual Nodes Slider */}
          <div className="rounded-xl border border-hairline bg-obsidian p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">Virtual Nodes per Server (Replicas)</span>
              <span className="rounded bg-brand/15 px-2 py-0.5 font-mono text-xs font-bold text-brand">
                {vnodesPerNode} vnodes
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={6}
              value={vnodesPerNode}
              onChange={(e) => {
                snapshotCurrentOwners();
                const next = Number(e.target.value);
                setVnodesPerNode(next);
                setLastEvent(`Updated to ${next} virtual nodes per server — notice load variance tighten.`);
              }}
              className="mt-2.5 w-full accent-brand"
            />
            <p className="mt-1 text-[11px] text-muted">
              More virtual nodes smooth out hot spots across physical servers (DDIA Ch. 6 / Amazon Dynamo).
            </p>
          </div>

          {/* Active Nodes & Key Load Balance */}
          <div className="space-y-2 rounded-xl border border-hairline bg-obsidian p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-ink">
              <span className="inline-flex items-center gap-1.5">
                <Server className="h-3.5 w-3.5 text-brand" />
                Cluster Nodes &amp; Load Distribution
              </span>
              <span className="font-mono text-[10.5px] text-muted">
                Ideal: ~{nodes.length > 0 ? Math.round(100 / nodes.length) : 0}% / node
              </span>
            </div>
            <div className="space-y-2 pt-1">
              {nodes.map((node) => {
                const count = distribution[node.id] ?? 0;
                const share = keys.length > 0 ? Math.round((count / keys.length) * 100) : 0;
                return (
                  <div key={node.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: node.color }} />
                        <span className="font-mono font-semibold text-ink">{node.id}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-muted tabular-nums">
                          {count} keys ({share}%)
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveNode(node.id)}
                          disabled={nodes.length <= 1}
                          className="rounded p-1 text-muted transition hover:text-rose-400 disabled:opacity-30"
                          title={`Simulate failure / remove ${node.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${share}%`, backgroundColor: node.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add Custom Key */}
          <form onSubmit={handleAddKey} className="flex gap-2">
            <input
              type="text"
              value={newKeyInput}
              onChange={(e) => setNewKeyInput(e.target.value)}
              placeholder="Hash custom key (e.g., tenant:acme-42)..."
              className="flex-1 rounded-xl border border-hairline bg-obsidian px-3 py-2 font-mono text-xs text-ink focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-mastery px-3.5 py-2 text-xs font-semibold text-obsidian hover:opacity-90"
            >
              + Hash Key
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
