import { canGenerate3D } from '@/engines/hyperx-twin';
import { useHyperStore } from '@/store/hyperStore';

export function TwinV2CommandPanel() {
  const twinV2 = useHyperStore((s) => s.twinV2);
  const runTwinAction = useHyperStore((s) => s.runTwinAction);
  const exportTwinV2Json = useHyperStore((s) => s.exportTwinV2Json);

  if (!twinV2) return null;

  const selected = twinV2.tiles.find((t) => t.id === twinV2.selectedTileId);
  const canGen = canGenerate3D(twinV2);

  return (
    <div className="w-56 rounded border border-hyper-border/80 bg-hyper-panel/95 px-4 py-3 backdrop-blur-md shadow-glow-sm">
      <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-hyper-cyan/80">
        Twin Generator V0.2
      </p>
      <p className="mt-1 font-mono text-[11px] text-white/55">
        {twinV2.tiles.length} tiles · {twinV2.mappedTiles.length} mapped
      </p>

      <div className="mt-3 border-t border-hyper-border/40 pt-3">
        <p className="font-mono text-[10px] uppercase tracking-widest text-white/50">
          Preload
        </p>
        <div className="mt-1 h-1 w-full overflow-hidden rounded bg-white/10">
          <div
            className="h-full bg-hyper-cyan transition-all duration-200"
            style={{ width: `${twinV2.preloadProgress}%` }}
          />
        </div>
        <p className="mt-0.5 font-mono text-[10px] text-hyper-cyan">
          {twinV2.preloadProgress}% · {twinV2.generationStatus}
        </p>
      </div>

      {selected && (
        <div className="mt-3 space-y-0.5 font-mono text-[10px] text-white/55">
          <p>
            <span className="text-white/35">Tile · </span>
            {selected.id}
          </p>
          <p>
            <span className="text-white/35">Terrain · </span>
            {selected.terrainType} ({Math.round(selected.confidenceScore * 100)}%)
          </p>
          <p>
            <span className="text-white/35">Texture · </span>
            {selected.textureStyle}
          </p>
          {twinV2.manualPointMode && (
            <p className="text-hyper-phosphor">Mark mode active — click tile</p>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-col gap-1.5 border-t border-hyper-border/40 pt-3">
        <button
          type="button"
          className="rounded border border-hyper-border/60 bg-hyper-bg/80 px-2 py-1.5 font-mono text-[10px] uppercase tracking-wider text-hyper-cyan hover:border-hyper-cyan/60"
          onClick={() => runTwinAction('confirmArea')}
          disabled={!twinV2.selectedTileId}
        >
          Confirm Area
        </button>
        <button
          type="button"
          className="rounded border border-hyper-phosphor/40 bg-hyper-bg/80 px-2 py-1.5 font-mono text-[10px] uppercase tracking-wider text-hyper-phosphor hover:border-hyper-phosphor disabled:opacity-40"
          onClick={() => runTwinAction('generate3D')}
          disabled={!canGen}
        >
          Generate 3D
        </button>
        <button
          type="button"
          className="rounded border border-hyper-border/60 bg-hyper-bg/80 px-2 py-1.5 font-mono text-[10px] uppercase tracking-wider text-white/60 hover:text-hyper-cyan"
          onClick={exportTwinV2Json}
        >
          Export JSON
        </button>
      </div>

      {twinV2.twinRevealed && (
        <p className="mt-2 font-mono text-[10px] text-hyper-phosphor">Twin layer active</p>
      )}
    </div>
  );
}
