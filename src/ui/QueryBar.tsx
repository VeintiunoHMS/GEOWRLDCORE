import { useHyperStore } from '@/store/hyperStore';

export function QueryBar() {
  const query = useHyperStore((s) => s.query);
  const loading = useHyperStore((s) => s.loading);
  const setQuery = useHyperStore((s) => s.setQuery);
  const submitQuery = useHyperStore((s) => s.submitQuery);

  return (
    <form
      className="flex w-full max-w-2xl items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        void submitQuery();
      }}
    >
      <div className="relative flex-1">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-hyper-cyan/70">
          [
        </span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter region (e.g. Kutch)"
          className="w-full rounded border border-hyper-border bg-hyper-panel py-2.5 pl-7 pr-4 font-mono text-sm text-white shadow-glow-sm backdrop-blur-md placeholder:text-white/30 focus:border-hyper-cyan focus:outline-none focus:ring-1 focus:ring-hyper-cyan/40"
          disabled={loading}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-hyper-cyan/70">
          ]
        </span>
      </div>
      <button
        type="submit"
        disabled={loading || !query.trim()}
        className="rounded border border-hyper-cyan/50 bg-hyper-cyan/10 px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-hyper-cyan transition hover:bg-hyper-cyan/20 disabled:opacity-40"
      >
        {loading ? 'Locking…' : 'Generate'}
      </button>
    </form>
  );
}
