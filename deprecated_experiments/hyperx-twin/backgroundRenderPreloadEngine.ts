import type { TileBlock, TileMeshDescriptor, TwinGenerationState } from './types';
import { updateTile } from './tileBlockEngine';

const TICK_MS = 48;
const STEPS_PER_TILE = 5;

function extrusionHeightFor(tile: TileBlock): number {
  const base: Record<string, number> = {
    water: 2,
    coast: 5,
    road: 4,
    urban: 18,
    vegetation: 10,
    mixed: 12,
    unknown: 6,
  };
  return base[tile.terrainType] ?? 6;
}

export class BackgroundRenderPreloadEngine {
  private descriptors = new Map<string, TileMeshDescriptor>();
  private activeTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private cancelled = false;

  getDescriptor(tileId: string): TileMeshDescriptor | undefined {
    return this.descriptors.get(tileId);
  }

  getAllDescriptors(): TileMeshDescriptor[] {
    return [...this.descriptors.values()];
  }

  computeProgress(tiles: TileBlock[], mappedTileIds?: string[]): number {
    const active =
      mappedTileIds && mappedTileIds.length > 0
        ? tiles.filter((t) => mappedTileIds.includes(t.id))
        : tiles.filter((t) => t.preloadStatus.phase !== 'pending');
    if (active.length === 0) return 0;
    const sum = active.reduce((a, t) => a + t.preloadStatus.percent, 0);
    return Math.round(sum / active.length);
  }

  reset(): void {
    this.cancelled = true;
    for (const t of this.activeTimers.values()) clearTimeout(t);
    this.activeTimers.clear();
    this.descriptors.clear();
    this.cancelled = false;
  }

  /** Chunked async preload for one tile — does not block UI thread. */
  startPreloadForTile(
    tiles: TileBlock[],
    tileId: string,
    onUpdate: (
      tiles: TileBlock[],
      preloadProgress: number,
      generationStatus: TwinGenerationState['generationStatus'],
    ) => void,
    mappedTileIds?: string[],
  ): void {
    const tile = tiles.find((t) => t.id === tileId);
    if (!tile || tile.preloadStatus.phase === 'complete') return;

    if (this.activeTimers.has(tileId)) return;

    let currentTiles = updateTile(tiles, tileId, {
      state: 'preloading',
      preloadStatus: {
        phase: 'building',
        percent: 0,
        startedAt: new Date().toISOString(),
      },
    });
    onUpdate(currentTiles, this.computeProgress(currentTiles, mappedTileIds), 'preloading');

    let step = 0;
    const height = extrusionHeightFor(tile);

    const tick = () => {
      if (this.cancelled) return;
      step += 1;
      const percent = Math.min(100, Math.round((step / STEPS_PER_TILE) * 100));
      const startedAt =
        currentTiles.find((t) => t.id === tileId)?.preloadStatus.startedAt ??
        new Date().toISOString();

      currentTiles = updateTile(currentTiles, tileId, {
        state: percent >= 100 ? 'ready3D' : 'preloading',
        preloadStatus: {
          phase: percent >= 100 ? 'complete' : 'building',
          percent,
          startedAt,
          completedAt: percent >= 100 ? new Date().toISOString() : undefined,
          extrusionHeightM: height,
        },
      });

      if (percent >= 100) {
        this.descriptors.set(tileId, {
          tileId,
          extrusionHeightM: height,
          terrainType: tile.terrainType,
          textureStyle: tile.textureStyle,
        });
        this.activeTimers.delete(tileId);
      }

      const progress = this.computeProgress(currentTiles, mappedTileIds);
      const genStatus: TwinGenerationState['generationStatus'] =
        progress >= 80 ? 'ready' : 'preloading';

      onUpdate(currentTiles, progress, genStatus);

      if (percent < 100) {
        const timer = setTimeout(tick, TICK_MS);
        this.activeTimers.set(tileId, timer);
      }
    };

    const timer = setTimeout(tick, TICK_MS);
    this.activeTimers.set(tileId, timer);
  }
}

export const backgroundRenderPreloadEngine = new BackgroundRenderPreloadEngine();
