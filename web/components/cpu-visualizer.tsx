'use client';

import { useMemo, useState } from 'react';
import { useHub } from './hub-provider';

type CpuAlgo = 'FCFS' | 'SJF' | 'SRT' | 'RR';

type CpuProcess = {
  pid: string;
  at: number;
  bt: number;
  color: string;
};

type SolvedProcess = CpuProcess & {
  rem: number;
  ct: number;
  tat: number;
  wt: number;
};

type GanttSegment = {
  pid: string;
  start: number;
  end: number;
  color: string;
};

const DEFAULT_PROCESSES: CpuProcess[] = [
  { pid: 'P1', at: 0, bt: 5, color: '#6366F1' },
  { pid: 'P2', at: 1, bt: 3, color: '#10B981' },
  { pid: 'P3', at: 2, bt: 6, color: '#F59E0B' },
  { pid: 'P4', at: 4, bt: 2, color: '#EC4899' },
];

export default function CpuVisualizer() {
  const { showToast } = useHub();
  const [algo, setAlgo] = useState<CpuAlgo>('FCFS');
  const [processes, setProcesses] = useState<CpuProcess[]>(DEFAULT_PROCESSES);

  const { solved, gantt, totalDuration, uniqueTicks, avgWt, avgTat } = useMemo(() => {
    const procs: SolvedProcess[] = processes.map((p) => ({
      ...p,
      rem: p.bt,
      ct: 0,
      tat: 0,
      wt: 0,
    }));
    const n = procs.length;
    const segments: GanttSegment[] = [];
    let time = 0;
    let completed = 0;

    if (algo === 'FCFS') {
      const sorted = [...procs].sort((a, b) => a.at - b.at);
      sorted.forEach((p) => {
        if (time < p.at) {
          segments.push({ pid: 'IDLE', start: time, end: p.at, color: '#18181B' });
          time = p.at;
        }
        const start = time;
        time += p.bt;
        p.ct = time;
        p.tat = p.ct - p.at;
        p.wt = p.tat - p.bt;
        segments.push({ pid: p.pid, start, end: time, color: p.color });
      });
    } else if (algo === 'SJF') {
      const done = new Array(n).fill(false);
      while (completed < n) {
        let idx = -1;
        let minBt = Infinity;
        for (let i = 0; i < n; i++) {
          if (!done[i] && procs[i].at <= time && procs[i].bt < minBt) {
            minBt = procs[i].bt;
            idx = i;
          }
        }
        if (idx === -1) {
          const nextAt = Math.min(...procs.filter((_, i) => !done[i]).map((p) => p.at));
          segments.push({ pid: 'IDLE', start: time, end: nextAt, color: '#18181B' });
          time = nextAt;
        } else {
          const p = procs[idx];
          const start = time;
          time += p.bt;
          p.ct = time;
          p.tat = p.ct - p.at;
          p.wt = p.tat - p.bt;
          done[idx] = true;
          completed++;
          segments.push({ pid: p.pid, start, end: time, color: p.color });
        }
      }
    } else if (algo === 'SRT') {
      while (completed < n) {
        let idx = -1;
        let minRem = Infinity;
        for (let i = 0; i < n; i++) {
          if (procs[i].at <= time && procs[i].rem > 0 && procs[i].rem < minRem) {
            minRem = procs[i].rem;
            idx = i;
          }
        }
        if (idx === -1) {
          if (segments.length > 0 && segments[segments.length - 1].pid === 'IDLE') {
            segments[segments.length - 1].end += 1;
          } else {
            segments.push({ pid: 'IDLE', start: time, end: time + 1, color: '#18181B' });
          }
          time++;
        } else {
          const p = procs[idx];
          if (segments.length > 0 && segments[segments.length - 1].pid === p.pid) {
            segments[segments.length - 1].end += 1;
          } else {
            segments.push({ pid: p.pid, start: time, end: time + 1, color: p.color });
          }
          p.rem--;
          time++;
          if (p.rem === 0) {
            p.ct = time;
            p.tat = p.ct - p.at;
            p.wt = p.tat - p.bt;
            completed++;
          }
        }
      }
    } else if (algo === 'RR') {
      const quantum = 2;
      const queue: number[] = [];
      const visited = new Array(n).fill(false);

      const enqueueArrivals = (currT: number) => {
        procs
          .map((p, i) => ({ p, i }))
          .filter((item) => !visited[item.i] && item.p.at <= currT)
          .sort((a, b) => a.p.at - b.p.at)
          .forEach((item) => {
            visited[item.i] = true;
            queue.push(item.i);
          });
      };

      enqueueArrivals(0);
      while (completed < n) {
        if (queue.length === 0) {
          const nextAt = Math.min(...procs.filter((_, i) => !visited[i]).map((p) => p.at));
          segments.push({ pid: 'IDLE', start: time, end: nextAt, color: '#18181B' });
          time = nextAt;
          enqueueArrivals(time);
        }
        const idx = queue.shift()!;
        const p = procs[idx];
        const slice = Math.min(quantum, p.rem);
        const start = time;
        time += slice;
        p.rem -= slice;
        segments.push({ pid: p.pid, start, end: time, color: p.color });
        enqueueArrivals(time);

        if (p.rem > 0) {
          queue.push(idx);
        } else {
          p.ct = time;
          p.tat = p.ct - p.at;
          p.wt = p.tat - p.bt;
          completed++;
        }
      }
    }

    const totalDur = segments.length > 0 ? segments[segments.length - 1].end : 1;
    const ticks = Array.from(new Set([0, ...segments.map((s) => s.end)]));
    const meanWt = (procs.reduce((acc, p) => acc + p.wt, 0) / n).toFixed(2);
    const meanTat = (procs.reduce((acc, p) => acc + p.tat, 0) / n).toFixed(2);

    return {
      solved: procs,
      gantt: segments,
      totalDuration: totalDur,
      uniqueTicks: ticks,
      avgWt: meanWt,
      avgTat: meanTat,
    };
  }, [algo, processes]);

  function updateField(index: number, field: 'at' | 'bt', rawVal: string) {
    const parsed = parseInt(rawVal, 10);
    const val = Math.max(field === 'bt' ? 1 : 0, Math.min(20, Number.isNaN(parsed) ? 0 : parsed));
    setProcesses((prev) => prev.map((p, i) => (i === index ? { ...p, [field]: val } : p)));
  }

  return (
    <div className="space-y-4 rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg font-bold text-ink">CPU Scheduling Visualizer v2</h3>
            <span className="rounded-md border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10.5px] font-semibold text-mastery">
              LIVE ON RENDER • 6 POLICIES
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            Java 21, Spring Boot, REST API, Docker, Jenkins &amp; GHCR • 2023 – 2026 (v2)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <a
            href="https://cpu-scheduling-visualizer-v2.onrender.com"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-brand px-2.5 py-1 text-[11px] font-semibold text-brandInk transition hover:bg-brandHover hover:text-white"
          >
            Live v2 App ↗
          </a>
          <a
            href="https://github.com/hkbharti/cpu_scheduling_algo_visualizer/tree/v2"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-hairline bg-obsidian px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-brand/50 hover:text-brand"
          >
            GitHub v2 ↗
          </a>
          <button
            type="button"
            onClick={() => {
              setProcesses(DEFAULT_PROCESSES);
              showToast('Reset CPU processes P1–P4 to default values');
            }}
            className="rounded-lg border border-hairline bg-obsidian px-2.5 py-1 text-[11px] text-muted transition hover:text-ink"
          >
            Reset
          </button>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-muted">
        Standalone <strong className="text-ink">Java 21 &amp; Spring Boot</strong> visualizer helping students compare{' '}
        <strong className="text-ink">FCFS, SJF, SRTF, Round Robin (q=1/2/4), Priority &amp; Multilevel Queue</strong>{' '}
        with synchronized Gantt timelines, context-switch overhead, JSON import/export, guided experiments, and
        step-by-step <strong className="text-ink">Trace Replay</strong>. Try the quick in-browser preview below or launch
        the full v2 simulator above.
      </p>

      {/* Algorithm Selector Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            ['FCFS', 'FCFS'],
            ['SJF', 'SJF (Non-Preemptive)'],
            ['SRT', 'SRT (Preemptive)'],
            ['RR', 'Round Robin (q=2)'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setAlgo(key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              algo === key
                ? 'bg-brand text-brandInk shadow-sm'
                : 'border border-hairline bg-obsidian text-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Editable Process Table */}
      <div className="overflow-x-auto rounded-xl border border-hairline bg-obsidian">
        <table className="w-full text-left text-xs tabular-nums">
          <thead className="border-b border-hairline bg-surface/60 text-[10.5px] uppercase text-muted">
            <tr>
              <th className="px-3 py-2">Process</th>
              <th className="px-3 py-2">Arrival (AT)</th>
              <th className="px-3 py-2">Burst (BT)</th>
              <th className="px-3 py-2">Completion (CT)</th>
              <th className="px-3 py-2">Turnaround (TAT)</th>
              <th className="px-3 py-2">Waiting (WT)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline/70">
            {processes.map((orig, idx) => {
              const s = solved.find((p) => p.pid === orig.pid)!;
              return (
                <tr key={orig.pid}>
                  <td className="flex items-center gap-2 px-3 py-2 font-semibold text-ink">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: orig.color }} />
                    {orig.pid}
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={orig.at}
                      onChange={(e) => updateField(idx, 'at', e.target.value)}
                      aria-label={`${orig.pid} arrival time`}
                      className="w-12 rounded border border-hairline bg-surface px-1.5 py-0.5 text-center text-ink focus:border-brand focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={orig.bt}
                      onChange={(e) => updateField(idx, 'bt', e.target.value)}
                      aria-label={`${orig.pid} burst time`}
                      className="w-12 rounded border border-hairline bg-surface px-1.5 py-0.5 text-center text-ink focus:border-brand focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-2 text-ink">{s.ct}</td>
                  <td className="px-3 py-2 text-brand">{s.tat}</td>
                  <td className="px-3 py-2 text-mastery">{s.wt}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Live Gantt Chart */}
      <div className="space-y-2 rounded-xl border border-hairline bg-obsidian p-3.5">
        <div className="flex items-center justify-between text-[10.5px] text-muted">
          <span>LIVE GANTT EXECUTION TIMELINE</span>
          <span className="text-ink tabular-nums">Total Execution: {totalDuration} ms</span>
        </div>
        <div className="flex h-9 w-full overflow-hidden rounded-lg border border-hairline bg-surface">
          {gantt.map((seg, i) => {
            const widthPct = ((seg.end - seg.start) / totalDuration) * 100;
            const isIdle = seg.pid === 'IDLE';
            return (
              <div
                key={`${seg.pid}-${i}`}
                style={{ width: `${widthPct}%`, backgroundColor: isIdle ? '#18181B' : seg.color }}
                className={`flex items-center justify-center border-r border-obsidian/80 text-[11px] font-bold transition-all duration-300 ${
                  isIdle ? 'text-muted' : 'text-white'
                }`}
                title={`${seg.pid}: ${seg.start}ms → ${seg.end}ms`}
              >
                {widthPct >= 6 ? seg.pid : ''}
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-[10px] text-muted tabular-nums">
          {uniqueTicks.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      </div>

      {/* Averages */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center justify-between rounded-xl border border-hairline bg-obsidian px-3.5 py-2.5">
          <span className="text-xs text-muted">Avg Waiting Time</span>
          <span className="text-sm font-bold text-mastery tabular-nums">{avgWt} ms</span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-hairline bg-obsidian px-3.5 py-2.5">
          <span className="text-xs text-muted">Avg Turnaround Time</span>
          <span className="text-sm font-bold text-brand tabular-nums">{avgTat} ms</span>
        </div>
      </div>
    </div>
  );
}
