import type { RegionBounds } from '@/types';
import type { GeoPoint } from './types';

const KM_PER_DEG_LAT = 111.32;

export function kmPerDegreeLat(): number {
  return KM_PER_DEG_LAT;
}

export function kmPerDegreeLon(lat: number): number {
  return KM_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180);
}

export function degreesForKmAtLat(km: number, lat: number): { dLat: number; dLon: number } {
  return {
    dLat: km / kmPerDegreeLat(),
    dLon: km / kmPerDegreeLon(lat),
  };
}

export function tileId(row: number, col: number): string {
  return `tile-${row}-${col}`;
}

export function boundsFromPolygon(ring: GeoPoint[]): RegionBounds {
  const lats = ring.map((p) => p.lat);
  const lngs = ring.map((p) => p.lng);
  return {
    south: Math.min(...lats),
    north: Math.max(...lats),
    west: Math.min(...lngs),
    east: Math.max(...lngs),
  };
}

export function polygonFromBounds(bounds: RegionBounds): GeoPoint[] {
  const { west, south, east, north } = bounds;
  return [
    { lat: south, lng: west },
    { lat: south, lng: east },
    { lat: north, lng: east },
    { lat: north, lng: west },
  ];
}

export function pointInBounds(lat: number, lng: number, bounds: RegionBounds): boolean {
  return lat >= bounds.south && lat <= bounds.north && lng >= bounds.west && lng <= bounds.east;
}

export function zoneCenter(bounds: RegionBounds): { lat: number; lng: number } {
  return {
    lat: (bounds.north + bounds.south) / 2,
    lng: (bounds.east + bounds.west) / 2,
  };
}

export interface TileGridCell {
  row: number;
  col: number;
  bounds: RegionBounds;
  boundaryPolygon: GeoPoint[];
  centerLat: number;
  centerLng: number;
}

/**
 * Build ~1 km² axis-aligned tiles anchored at SW of region bounds.
 */
export function buildOneKmTileGrid(
  bounds: RegionBounds,
  maxTiles: number,
): TileGridCell[] {
  const anchorLat = bounds.south;
  const anchorLng = bounds.west;
  const { dLat, dLon } = degreesForKmAtLat(1, anchorLat);

  const cells: TileGridCell[] = [];
  let row = 0;

  for (let lat0 = anchorLat; lat0 < bounds.north - 1e-9; row++) {
    const lat1 = Math.min(lat0 + dLat, bounds.north);
    let col = 0;
    for (let lng0 = anchorLng; lng0 < bounds.east - 1e-9; col++) {
      const lng1 = Math.min(lng0 + dLon, bounds.east);
      const cellBounds: RegionBounds = {
        south: lat0,
        north: lat1,
        west: lng0,
        east: lng1,
      };
      const center = zoneCenter(cellBounds);
      cells.push({
        row,
        col,
        bounds: cellBounds,
        boundaryPolygon: polygonFromBounds(cellBounds),
        centerLat: center.lat,
        centerLng: center.lng,
      });
      if (cells.length >= maxTiles) return cells;
      lng0 = lng1;
    }
    lat0 = lat1;
  }

  return cells;
}

export function nearestTileId(
  lat: number,
  lng: number,
  tiles: Array<{ id: string; centerLat: number; centerLng: number }>,
): string | null {
  if (tiles.length === 0) return null;
  let best = tiles[0]!;
  let bestD = Number.POSITIVE_INFINITY;
  for (const t of tiles) {
    const dLat = t.centerLat - lat;
    const dLng = t.centerLng - lng;
    const d = dLat * dLat + dLng * dLng;
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best.id;
}
