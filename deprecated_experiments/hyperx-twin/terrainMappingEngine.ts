import type { RegionBounds } from '@/types';
import type { TerrainType, TileBlock, TileSource } from './types';

function zoneCenter(bounds: RegionBounds): { lat: number; lng: number } {
  return {
    lat: (bounds.north + bounds.south) / 2,
    lng: (bounds.east + bounds.west) / 2,
  };
}

function gridDims(tiles: TileBlock[]): { rows: number; cols: number } {
  const rows = Math.max(...tiles.map((t) => t.row)) + 1;
  const cols = Math.max(...tiles.map((t) => t.col)) + 1;
  return { rows, cols };
}

/** Rule-based terrain classification — no fake satellite inference. */
export function classifyTileTerrain(
  tile: TileBlock,
  regionId: string,
  allTiles: TileBlock[],
): { terrainType: TerrainType; confidenceScore: number; source: TileSource } {
  const id = regionId.toLowerCase();
  const { rows, cols } = gridDims(allTiles);
  const { row, col } = tile;

  if (id.includes('juhu')) {
    if (row >= rows - 2) {
      return row === rows - 1
        ? { terrainType: 'water', confidenceScore: 0.68, source: 'rule-based' }
        : { terrainType: 'coast', confidenceScore: 0.65, source: 'rule-based' };
    }
    if (col === 0 || col === cols - 1) {
      return { terrainType: 'road', confidenceScore: 0.62, source: 'rule-based' };
    }
    if (row <= 1 && (col === 1 || col === 3)) {
      return { terrainType: 'urban', confidenceScore: 0.58, source: 'rule-based' };
    }
    if (row === 2 && col === 2) {
      return { terrainType: 'mixed', confidenceScore: 0.55, source: 'rule-based' };
    }
    if (row === 1 && col === 2) {
      return { terrainType: 'vegetation', confidenceScore: 0.6, source: 'rule-based' };
    }
    if (row <= 1) {
      return { terrainType: 'urban', confidenceScore: 0.57, source: 'rule-based' };
    }
    return { terrainType: 'vegetation', confidenceScore: 0.54, source: 'rule-based' };
  }

  const { lat, lng } = zoneCenter(tile.bounds);
  const latMid = (tile.bounds.north + tile.bounds.south) / 2;
  const lngMid = (tile.bounds.east + tile.bounds.west) / 2;

  if (row === rows - 1) {
    return { terrainType: 'coast', confidenceScore: 0.5, source: 'rule-based' };
  }
  if (row === 0 || col === 0 || col === cols - 1) {
    return { terrainType: 'road', confidenceScore: 0.52, source: 'rule-based' };
  }
  if (Math.abs(lat - latMid) < 0.0005 && Math.abs(lng - lngMid) < 0.0005) {
    return { terrainType: 'mixed', confidenceScore: 0.48, source: 'rule-based' };
  }
  if ((row + col) % 3 === 0) {
    return { terrainType: 'urban', confidenceScore: 0.5, source: 'rule-based' };
  }
  return { terrainType: 'unknown', confidenceScore: 0.45, source: 'rule-based' };
}

export function mapTerrainForTile(
  tile: TileBlock,
  regionId: string,
  allTiles: TileBlock[],
): TileBlock {
  const result = classifyTileTerrain(tile, regionId, allTiles);
  return {
    ...tile,
    terrainType: result.terrainType,
    confidenceScore: result.confidenceScore,
    source: result.source,
    state: 'mapped',
    lastUpdated: new Date().toISOString(),
  };
}
