import type { TileBlock, TileState } from './types';

const LOCKED_STATES: TileState[] = [
  'mapped',
  'confirmed',
  'preloading',
  'ready3D',
  'generated3D',
  'mapping',
];

function resolveDisplayState(
  tile: TileBlock,
  selectedId: string | null,
  hoveredId: string | null,
): TileState {
  if (LOCKED_STATES.includes(tile.state) && tile.state !== 'mapping') {
    if (tile.id === hoveredId && tile.id !== selectedId) return 'hovered';
    return tile.state;
  }
  if (tile.id === selectedId) return 'selected';
  if (tile.id === hoveredId) return 'hovered';
  return 'idle';
}

export function setHoveredTile(
  tiles: TileBlock[],
  selectedTileId: string | null,
  hoveredTileId: string | null,
): TileBlock[] {
  return tiles.map((t) => ({
    ...t,
    state: resolveDisplayState(t, selectedTileId, hoveredTileId),
  }));
}

export function selectTile(
  tiles: TileBlock[],
  tileId: string | null,
): { tiles: TileBlock[]; selectedTileId: string | null } {
  const selectedTileId = tileId;
  const next = tiles.map((t) => ({
    ...t,
    state: resolveDisplayState(t, selectedTileId, null),
  }));
  return { tiles: next, selectedTileId };
}

export function clearSelection(tiles: TileBlock[]): {
  tiles: TileBlock[];
  selectedTileId: null;
} {
  const next = tiles.map((t) => ({
    ...t,
    state: LOCKED_STATES.includes(t.state) ? t.state : ('idle' as TileState),
  }));
  return { tiles: next, selectedTileId: null };
}

export function pickTileIdFromEntity(
  entity: { properties?: Record<string, { getValue?: (t: unknown) => unknown }> },
  clock: unknown,
): string | null {
  const prop = entity.properties?.hyperxTileId;
  if (prop && typeof prop.getValue === 'function') {
    const id = prop.getValue(clock);
    if (typeof id === 'string') return id;
  }
  return null;
}
