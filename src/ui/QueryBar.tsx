import { getCurrentViewLocation } from '@/visualization/useCurrentViewBounds';
import { useHyperStore } from '@/store/hyperStore';
import { getCesiumBridge } from './TwinViewport';

function confidenceLabel(c: string | undefined): string {
  if (!c) return '—';
  return c.toUpperCase();
}

function sourceLabel(s: string | undefined): string {
  if (!s) return '—';
  return s.replace('_', ' ').toUpperCase();
}

function statusLabel(status: string): string {
  switch (status) {
    case 'resolved':
      return 'LOCATION RESOLVED';
    case 'awaiting_selection':
      return 'AWAITING SELECTION';
    case 'unresolved':
      return 'UNRESOLVED';
    default:
      return '—';
  }
}

export function QueryBar() {
  const query = useHyperStore((s) => s.query);
  const loading = useHyperStore((s) => s.loading);
  const locationStatus = useHyperStore((s) => s.locationStatus);
  const resolvedLocation = useHyperStore((s) => s.resolvedLocation);
  const locationCandidates = useHyperStore((s) => s.locationCandidates);
  const selectedCandidateIndex = useHyperStore((s) => s.selectedCandidateIndex);
  const setQuery = useHyperStore((s) => s.setQuery);
  const submitQuery = useHyperStore((s) => s.submitQuery);
  const selectLocationCandidate = useHyperStore((s) => s.selectLocationCandidate);
  const grabCurrentViewLock = useHyperStore((s) => s.grabCurrentViewLock);

  const displaySource = resolvedLocation?.source ?? locationCandidates[0]?.source;
  const displayConfidence =
    resolvedLocation?.confidence ?? locationCandidates[0]?.confidence;

  const handleGrabView = () => {
    const viewer = getCesiumBridge().getViewer();
    if (!viewer) return;
    const loc = getCurrentViewLocation(viewer);
    if (loc) grabCurrentViewLock(loc);
  };

  return (
    <div className="flex w-full max-w-2xl flex-col items-end gap-2">
      <form
        className="flex w-full items-center gap-2"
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
            placeholder="City, region, landmark, or lat, lng"
            className="w-full rounded border border-hyper-border bg-hyper-panel py-2.5 pl-7 pr-4 font-mono text-sm text-white shadow-glow-sm backdrop-blur-md placeholder:text-white/30 focus:border-hyper-cyan focus:outline-none focus:ring-1 focus:ring-hyper-cyan/40"
            disabled={loading}
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-hyper-cyan/70">
            ]
          </span>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={handleGrabView}
          className="rounded border border-hyper-border/60 bg-hyper-panel/80 px-3 py-2.5 font-mono text-[10px] uppercase tracking-wider text-white/60 transition hover:border-hyper-cyan/50 hover:text-hyper-cyan disabled:opacity-40"
        >
          Grab View
        </button>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="rounded border border-hyper-cyan/50 bg-hyper-cyan/10 px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-hyper-cyan transition hover:bg-hyper-cyan/20 disabled:opacity-40"
        >
          {loading ? 'Locking…' : 'Generate'}
        </button>
      </form>

      {locationCandidates.length > 1 && locationStatus === 'awaiting_selection' && (
        <select
          className="w-full rounded border border-hyper-border bg-hyper-panel px-2 py-1.5 font-mono text-[10px] text-white"
          value={selectedCandidateIndex}
          onChange={(e) => selectLocationCandidate(Number(e.target.value))}
        >
          {locationCandidates.map((c, i) => (
            <option key={`${c.displayName}-${i}`} value={i}>
              {c.displayName.slice(0, 72)} ({c.confidence})
            </option>
          ))}
        </select>
      )}

      <div className="font-mono text-[9px] uppercase tracking-wider text-white/45">
        <span className="text-hyper-cyan/70">{statusLabel(locationStatus)}</span>
        {displayConfidence && (
          <>
            <span className="mx-2 text-white/20">·</span>
            <span>CONFIDENCE: {confidenceLabel(displayConfidence)}</span>
          </>
        )}
        {displaySource && (
          <>
            <span className="mx-2 text-white/20">·</span>
            <span>SOURCE: {sourceLabel(displaySource)}</span>
          </>
        )}
      </div>
    </div>
  );
}
