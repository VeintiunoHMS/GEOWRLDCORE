import type { ActiveRegionLock } from '@/engines/regionLock/types';
import { clampBoundsToMaxSpan, computeSpanKm } from '@/engines/hyperxTwinGenerator';
import { MAX_TWIN_SPAN_KM } from '@/engines/hyperxTwinGenerator/twinTypes';
import type { RegionBounds } from '@/types';
import { buildOneKmTileGrid, tileId } from './geoUtils';
import type { TileBlock } from './types';
import { MAX_TILE_COUNT } from './types';

function emptyPreload() {
  return { phase: 'pending' as const, percent: 0 };
}

export function buildTilesForRegion(
  lock: ActiveRegionLock,
  boundsOverride?: RegionBounds,
): TileBlock[] {
  const { region } = lock;
  let bounds = boundsOverride ? { ...boundsOverride } : { ...region.bounds };
  const spanKm = computeSpanKm(bounds, region.center.lat);

  if (spanKm > MAX_TWIN_SPAN_KM) {
    bounds = clampBoundsToMaxSpan(bounds, region.center, MAX_TWIN_SPAN_KM);
  }

  const cells = buildOneKmTileGrid(bounds, MAX_TILE_COUNT);
  const now = new Date().toISOString();

  return cells.map((cell) => ({
    id: tileId(cell.row, cell.col),
    regionId: region.id,
    row: cell.row,
    col: cell.col,
    boundaryPolygon: cell.boundaryPolygon,
    bounds: cell.bounds,
    centerLat: cell.centerLat,
    centerLng: cell.centerLng,
    areaSqKm: 1 as const,
    terrainType: 'unknown',
    textureStyle: 'hx-unknown-muted',
    confidenceScore: 0,
    source: 'rule-based',
    state: 'idle',
    manualPoints: [],
    preloadStatus: emptyPreload(),
    lastUpdated: now,
  }));
}

export function getTileById(tiles: TileBlock[], id: string): TileBlock | undefined {
  return tiles.find((t) => t.id === id);
}

export function updateTile(
  tiles: TileBlock[],
  id: string,
  patch: Partial<TileBlock>,
): TileBlock[] {
  return tiles.map((t) =>
    t.id === id ? { ...t, ...patch, lastUpdated: new Date().toISOString() } : t,
  );
}
