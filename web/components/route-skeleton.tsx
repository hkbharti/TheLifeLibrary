export function RouteSkeleton({ title = 'Loading workspace...' }: { title?: string }) {
  return (
    <section className="space-y-5 animate-pulse" aria-busy="true" aria-label={title}>
      <div className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="h-5 w-52 rounded-lg bg-obsidian" />
            <div className="h-3 w-80 max-w-full rounded bg-obsidian" />
          </div>
          <div className="h-8 w-32 rounded-xl bg-obsidian" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-20 rounded-xl border border-hairline bg-obsidian" />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="h-44 rounded-2xl border border-hairline bg-surface p-5">
            <div className="h-4 w-40 rounded bg-obsidian" />
            <div className="mt-3 h-3 w-full rounded bg-obsidian" />
            <div className="mt-2 h-3 w-5/6 rounded bg-obsidian" />
            <div className="mt-6 h-2 w-full rounded-full bg-obsidian" />
          </div>
        ))}
      </div>
    </section>
  );
}
