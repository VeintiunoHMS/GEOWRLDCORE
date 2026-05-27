import { buildInfoDisplay } from './buildInfoDisplay';
import type { ActiveRegionLock } from '@/engines/regionLock/types';

interface Props {
  lock: ActiveRegionLock;
  meshEnabled?: boolean;
  onMeshToggle?: (enabled: boolean) => void;
}

/** Left-side info overlay — location identity + LOCKED status (Engine 01). */
export function InfoLayerPanel({ lock, meshEnabled, onMeshToggle }: Props) {
  const d = buildInfoDisplay(lock);

  return (
    <div className="w-56 rounded border border-hyper-border/80 bg-hyper-panel/95 px-4 py-3 backdrop-blur-md shadow-glow-sm">
      <p className="font-mono text-2xl font-bold tracking-tight text-white">{d.regionNameUpper}</p>
      <div className="mb-3 mt-2 h-px w-12 bg-hyper-cyan/70" />

      <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-hyper-cyan/80">Status</p>
      <p className="font-mono text-lg font-bold tracking-wide text-hyper-phosphor">{d.status}</p>
      <p className="mt-0.5 font-mono text-[11px] font-semibold text-hyper-cyan">REGION LOCKED</p>

      {onMeshToggle && (
        <button
          type="button"
          onClick={() => onMeshToggle(!meshEnabled)}
          className="mt-3 w-full rounded border border-hyper-border/50 bg-hyper-bg/60 px-2 py-1.5 text-left font-mono text-[10px] uppercase tracking-wider text-hyper-cyan transition hover:border-hyper-cyan/40"
        >
          POLYTOPE MESH: {meshEnabled ? 'ACTIVE' : 'OFF'}
        </button>
      )}

      <div className="mt-4 border-t border-hyper-border/40 pt-3">
        <p className="font-mono text-[10px] uppercase tracking-widest text-white/50">Current location</p>
        <p className="mt-1 font-mono text-sm font-semibold text-white">{d.coordinates.latLabel}</p>
        <p className="font-mono text-sm font-semibold text-white">{d.coordinates.lonLabel}</p>
      </div>

      <div className="mt-3 space-y-1 font-mono text-[10px] text-white/55">
        <p>
          <span className="text-white/35">Identified · </span>
          {d.displayName}
        </p>
        <p>
          <span className="text-white/35">Region span · </span>
          {d.bbox.spanLatKm} × {d.bbox.spanLonKm} km
        </p>
        <p>
          <span className="text-white/35">Source · </span>
          {d.bboxSource}
        </p>
        <p>
          <span className="text-white/35">Locked · </span>
          {d.lockedAtLabel}
        </p>
      </div>
    </div>
  );
}
