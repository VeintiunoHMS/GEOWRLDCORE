import type { ActiveRegionLock } from './types';

interface Props {
  lock: ActiveRegionLock;
}

/** Small active label when a region is locked. */
export function RegionLockStatus({ lock }: Props) {
  const label = lock.region.name.toUpperCase();
  return (
    <div className="rounded border border-hyper-cyan/60 bg-hyper-panel/95 px-3 py-2 backdrop-blur-md">
      <p className="font-mono text-[11px] font-semibold tracking-wider text-hyper-cyan">
        {label} REGION LOCKED
      </p>
      <p className="mt-0.5 font-mono text-[10px] text-hyper-phosphor/90">REGION TWIN ACTIVE</p>
      <p className="mt-1 font-mono text-[9px] text-white/40">
        {lock.region.displayName} · {lock.region.bboxSource}
      </p>
    </div>
  );
}
