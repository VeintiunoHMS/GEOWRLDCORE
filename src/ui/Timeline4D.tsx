import { useHyperStore } from '@/store/hyperStore';

export function Timeline4D() {
  const scene = useHyperStore((s) => s.scene);
  const temporalIndex = useHyperStore((s) => s.temporalIndex);
  const setTemporalIndex = useHyperStore((s) => s.setTemporalIndex);

  const slices = scene?.temporalSlices ?? [];
  const max = Math.max(0, slices.length - 1);
  const label = slices[temporalIndex]?.label ?? '—';

  if (slices.length === 0) {
    return (
      <div className="rounded border border-hyper-border/50 bg-hyper-panel/60 px-4 py-3 font-mono text-xs text-white/40">
        4D timeline — generate a twin to scrub temporal slices
      </div>
    );
  }

  return (
    <div className="rounded border border-hyper-border bg-hyper-panel/90 px-4 py-3 backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-hyper-phosphor">
        <span>4D · {slices.length} days</span>
        <span className="text-hyper-cyan">{label}</span>
      </div>
      <input
        type="range"
        min={0}
        max={max}
        value={temporalIndex}
        onChange={(e) => setTemporalIndex(Number(e.target.value))}
        className="h-1 w-full cursor-pointer appearance-none rounded bg-white/10 accent-hyper-cyan"
      />
      <div className="mt-1 flex justify-between font-mono text-[9px] text-white/35">
        <span>{slices[0]?.label}</span>
        <span>{slices[max]?.label}</span>
      </div>
    </div>
  );
}
