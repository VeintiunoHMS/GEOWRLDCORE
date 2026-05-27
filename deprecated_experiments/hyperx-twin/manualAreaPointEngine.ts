import { pointInBounds } from './geoUtils';
import type { ManualPoint, TileBlock } from './types';

let pointCounter = 0;

export function createManualPoint(
  tileId: string,
  lat: number,
  lng: number,
  opts?: { label?: string; pointType?: string; notes?: string },
): ManualPoint {
  pointCounter += 1;
  return {
    id: `mp-${tileId}-${pointCounter}-${Date.now()}`,
    tileId,
    lat,
    lng,
    label: opts?.label ?? `Point ${pointCounter}`,
    pointType: opts?.pointType ?? 'manual',
    notes: opts?.notes ?? '',
    createdAt: new Date().toISOString(),
  };
}

export function addPointToTile(tiles: TileBlock[], point: ManualPoint): TileBlock[] {
  return tiles.map((t) =>
    t.id === point.tileId ? { ...t, manualPoints: [...t.manualPoints, point] } : t,
  );
}

export function tryAddPointAtClick(
  tiles: TileBlock[],
  selectedTileId: string | null,
  lat: number,
  lng: number,
): { tiles: TileBlock[]; point: ManualPoint | null; allPoints: ManualPoint[] } {
  if (!selectedTileId) {
    return { tiles, point: null, allPoints: flattenManualPoints(tiles) };
  }
  const tile = tiles.find((t) => t.id === selectedTileId);
  if (!tile || !pointInBounds(lat, lng, tile.bounds)) {
    return { tiles, point: null, allPoints: flattenManualPoints(tiles) };
  }
  const point = createManualPoint(selectedTileId, lat, lng);
  const nextTiles = addPointToTile(tiles, point);
  return { tiles: nextTiles, point, allPoints: flattenManualPoints(nextTiles) };
}

export function flattenManualPoints(tiles: TileBlock[]): ManualPoint[] {
  return tiles.flatMap((t) => t.manualPoints);
}
