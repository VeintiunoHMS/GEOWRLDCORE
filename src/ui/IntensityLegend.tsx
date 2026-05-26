const STEPS = [
  { label: '0', color: '#ffffff' },
  { label: '250', color: '#ffc8c8' },
  { label: '1K', color: '#ff645a' },
  { label: '5K', color: '#c82832' },
  { label: '>10K', color: '#780a1e' },
];

export function IntensityLegend() {
  return (
    <div className="rounded border border-hyper-border bg-hyper-panel/90 px-3 py-2 backdrop-blur-md">
      <div className="mb-1 font-mono text-[10px] uppercase tracking-widest text-hyper-cyan/80">
        Intensity
      </div>
      <div className="flex h-24 flex-col justify-between">
        {STEPS.map((s) => (
          <div key={s.label} className="flex items-center gap-2 text-[10px] font-mono">
            <span
              className="h-2 w-2 rounded-sm shadow-glow-sm"
              style={{ backgroundColor: s.color }}
            />
            <span className="text-white/70">{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
