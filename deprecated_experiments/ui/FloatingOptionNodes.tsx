import { useEffect, useState } from 'react';
import {
  SceneTransforms,
  Cartesian3,
  type Viewer,
} from 'cesium';
import {
  buildOptionNodesForTile,
  nodeScreenOffset,
  type FloatingOptionNode,
} from '@/engines/hyperx-twin';
import { useHyperStore } from '@/store/hyperStore';

interface Props {
  viewer: Viewer | null;
}

export function FloatingOptionNodes({ viewer }: Props) {
  const twinV2 = useHyperStore((s) => s.twinV2);
  const runTwinAction = useHyperStore((s) => s.runTwinAction);
  const selectTile = useHyperStore((s) => s.selectTile);
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const [nodes, setNodes] = useState<FloatingOptionNode[]>([]);

  const tileId = twinV2?.selectedTileId ?? null;
  const tile = twinV2?.tiles.find((t) => t.id === tileId);

  useEffect(() => {
    if (!viewer || !tile) {
      setAnchor(null);
      setNodes([]);
      return;
    }

    const update = () => {
      const pos = Cartesian3.fromDegrees(tile.centerLng, tile.centerLat, 0);
      const canvasPos = SceneTransforms.worldToWindowCoordinates(
        viewer.scene,
        pos,
      );
      if (!canvasPos) {
        setAnchor(null);
        return;
      }
      setAnchor({ x: canvasPos.x, y: canvasPos.y });
      setNodes(buildOptionNodesForTile(tile.id));
    };

    update();
    const remove = viewer.camera.changed.addEventListener(update);
    return () => remove();
  }, [viewer, tile]);

  if (!anchor || !tile || nodes.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      <svg className="pointer-events-none absolute inset-0 h-full w-full">
        {nodes.map((n) => {
          const off = nodeScreenOffset(n.angleDeg, n.radiusPx);
          const nx = anchor.x + off.x;
          const ny = anchor.y + off.y;
          return (
            <line
              key={n.id}
              x1={anchor.x}
              y1={anchor.y}
              x2={nx}
              y2={ny}
              stroke="rgba(0,229,255,0.45)"
              strokeWidth={1}
            />
          );
        })}
      </svg>

      <button
        type="button"
        className="pointer-events-auto absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-hyper-cyan/80 bg-hyper-cyan/30"
        style={{ left: anchor.x, top: anchor.y }}
        aria-label="Deselect tile"
        onClick={() => selectTile(null)}
      />

      {nodes.map((n) => {
        const off = nodeScreenOffset(n.angleDeg, n.radiusPx);
        const left = anchor.x + off.x;
        const top = anchor.y + off.y;
        return (
          <button
            key={n.id}
            type="button"
            className="pointer-events-auto absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5"
            style={{ left, top }}
            onClick={() => runTwinAction(n.action)}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-hyper-cyan/70 bg-hyper-panel/95 font-mono text-[9px] text-hyper-cyan shadow-glow-sm transition hover:border-hyper-phosphor hover:text-hyper-phosphor">
              {n.shortLabel}
            </span>
            <span className="max-w-[72px] truncate font-mono text-[8px] uppercase tracking-wider text-white/45">
              {n.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
