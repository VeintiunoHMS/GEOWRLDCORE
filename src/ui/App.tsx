import { QueryBar } from './QueryBar';
import { TwinViewport } from './TwinViewport';
import { Timeline4D } from './Timeline4D';
import { IntensityLegend } from './IntensityLegend';
import { InfoLayerPanel } from '@/engines/infoLayer';
import { useHyperStore } from '@/store/hyperStore';

function PipelineStatus() {
  const pipeline = useHyperStore((s) => s.pipeline);
  const loading = useHyperStore((s) => s.loading);
  const error = useHyperStore((s) => s.error);
  const imageryLabel = useHyperStore((s) => s.imageryLabel);
  const scene = useHyperStore((s) => s.scene);

  if (!loading && pipeline.length === 0 && !scene) return null;

  const statusColor = (s: string) => {
    if (s === 'ok') return 'text-hyper-phosphor';
    if (s === 'running') return 'text-hyper-cyan animate-pulse';
    if (s === 'stub') return 'text-amber-400/80';
    if (s === 'error') return 'text-red-400';
    return 'text-white/35';
  };

  return (
    <div className="rounded border border-hyper-border bg-hyper-panel/90 px-3 py-2 backdrop-blur-md">
      <div className="mb-1 font-mono text-[10px] uppercase tracking-widest text-hyper-cyan/80">
        Geo OSINT pipeline
      </div>
      <ul className="space-y-0.5 font-mono text-[10px]">
        {pipeline.map((p) => (
          <li key={p.id} className="flex justify-between gap-4">
            <span className="text-white/50">{p.label}</span>
            <span className={statusColor(p.status)}>
              {p.status.toUpperCase()}
              {p.detail ? ` · ${p.detail.slice(0, 40)}` : ''}
            </span>
          </li>
        ))}
      </ul>
      {scene && (
        <p className="mt-2 border-t border-hyper-border/40 pt-2 font-mono text-[9px] text-white/45">
          {scene.region.displayName} · {imageryLabel}
        </p>
      )}
      {error && <p className="mt-1 text-[10px] text-red-400">{error}</p>}
    </div>
  );
}

export default function App() {
  const scene = useHyperStore((s) => s.scene);
  const regionLock = useHyperStore((s) => s.regionLock);
  const meshEnabled = useHyperStore((s) => s.meshEnabled);
  const setMeshEnabled = useHyperStore((s) => s.setMeshEnabled);

  return (
    <div className="flex h-full flex-col">
      <header className="z-20 flex shrink-0 items-center justify-between border-b border-hyper-border/60 bg-hyper-bg/90 px-5 py-3 backdrop-blur-md">
        <div>
          <h1 className="font-mono text-sm font-semibold tracking-[0.2em] text-hyper-cyan">
            HYPERengineX
          </h1>
          <p className="text-[10px] text-white/40">
            Geolocation 3D/4D twin · geo OSINT only
          </p>
        </div>
        <QueryBar />
      </header>

      <main className="relative min-h-0 flex-1">
        <TwinViewport />

        <aside className="pointer-events-none absolute left-4 top-4 z-10 flex flex-col gap-3">
          {regionLock && (
            <div className="pointer-events-auto w-52">
              <InfoLayerPanel
                lock={regionLock}
                meshEnabled={meshEnabled}
                onMeshToggle={setMeshEnabled}
              />
            </div>
          )}
          {!regionLock && (
            <div className="pointer-events-auto w-52 rounded border border-hyper-border/80 bg-hyper-panel/95 px-4 py-3 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setMeshEnabled(!meshEnabled)}
                className="w-full text-left font-mono text-[10px] uppercase tracking-wider text-hyper-cyan"
              >
                POLYTOPE MESH: {meshEnabled ? 'ACTIVE' : 'OFF'}
              </button>
            </div>
          )}
          <div className="pointer-events-auto w-52">
            <PipelineStatus />
          </div>
          {scene && (
            <div className="pointer-events-auto w-28">
              <IntensityLegend />
            </div>
          )}
        </aside>

        {!scene && !regionLock && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <p className="rounded border border-hyper-border/40 bg-hyper-panel/50 px-4 py-2 font-mono text-xs text-white/50 backdrop-blur-sm">
              Photorealistic globe loaded · enter a region and Generate to lock
            </p>
          </div>
        )}
      </main>

      <footer className="z-20 shrink-0 border-t border-hyper-border/60 bg-hyper-bg/90 px-5 py-3 backdrop-blur-md">
        <Timeline4D />
      </footer>
    </div>
  );
}
