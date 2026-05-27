import type { TileBlock, TwinGenerationState } from './types';

const PRELOAD_THRESHOLD = 80;

export function canGenerate3D(state: TwinGenerationState): boolean {
  if (state.confirmedArea.length === 0 && state.mappedTiles.length === 0) return false;
  if (state.preloadProgress < PRELOAD_THRESHOLD) return false;
  if (state.generationStatus === 'generating') return false;
  return true;
}

export function isTwinRevealed(state: TwinGenerationState | null): boolean {
  return state?.twinRevealed === true;
}

export function markGenerating(tiles: TileBlock[], confirmedIds: string[]): TileBlock[] {
  const set = new Set(confirmedIds);
  return tiles.map((t) => {
    if (!set.has(t.id) && !t.state.startsWith('ready')) {
      if (t.state === 'mapped' || t.state === 'ready3D' || t.state === 'confirmed') {
        return t;
      }
    }
    if (set.has(t.id) || t.state === 'ready3D' || t.state === 'confirmed' || t.state === 'mapped') {
      return { ...t, state: 'generated3D' as const, lastUpdated: new Date().toISOString() };
    }
    return t;
  });
}

export function applyGenerationReveal(
  tiles: TileBlock[],
  confirmedArea: string[],
  mappedTiles: string[],
): {
  tiles: TileBlock[];
  twinRevealed: true;
  generationStatus: 'complete';
} {
  const target = new Set([...confirmedArea, ...mappedTiles]);
  const next = tiles.map((t) => {
    if (target.has(t.id)) {
      return {
        ...t,
        state: 'generated3D' as const,
        lastUpdated: new Date().toISOString(),
      };
    }
    return t;
  });
  return {
    tiles: next,
    twinRevealed: true,
    generationStatus: 'complete',
  };
}
