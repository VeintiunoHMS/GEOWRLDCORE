import type { TwinGenerationState } from './types';
import { TWIN_V2_EXPORT_VERSION } from './types';

type Listener = (state: TwinGenerationState | null) => void;

class TwinV2StateHolder {
  private state: TwinGenerationState | null = null;
  private listeners = new Set<Listener>();

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    for (const fn of this.listeners) fn(this.state);
  }

  get(): TwinGenerationState | null {
    return this.state;
  }

  set(next: TwinGenerationState | null): void {
    this.state = next;
    this.emit();
  }

  init(regionId: string, tiles: TwinGenerationState['tiles']): TwinGenerationState {
    const s: TwinGenerationState = {
      regionId,
      tiles,
      selectedTileId: null,
      hoveredTileId: null,
      selectedTiles: [],
      mappedTiles: [],
      confirmedArea: [],
      terrainMap: {},
      textureMap: {},
      manualPoints: tiles.flatMap((t) => t.manualPoints),
      preloadProgress: 0,
      generationStatus: 'idle',
      twinRevealed: false,
      manualPointMode: false,
      exportVersion: TWIN_V2_EXPORT_VERSION,
    };
    this.set(s);
    return s;
  }

  patch(partial: Partial<TwinGenerationState>): TwinGenerationState | null {
    if (!this.state) return null;
    const next = { ...this.state, ...partial };
    this.set(next);
    return next;
  }
}

export const twinV2State = new TwinV2StateHolder();
