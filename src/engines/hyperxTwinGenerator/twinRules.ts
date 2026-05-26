import type { RegionBounds } from '@/types';
import type { TwinObjectType, TwinZone } from './twinTypes';

/** Basic texture/style token per type (MVP — color keys for renderer). */
export const TWIN_TEXTURE_BY_TYPE: Record<TwinObjectType, string> = {
  road: 'twin-road-gray',
  building: 'twin-building-dark',
  open_area: 'twin-open-green',
  water_coast: 'twin-water-blue',
  public_point: 'twin-public-amber',
  unknown: 'twin-unknown-muted',
};

export const TWIN_LABEL_BY_TYPE: Record<TwinObjectType, string> = {
  road: 'Road segment',
  building: 'Building zone',
  open_area: 'Open area',
  water_coast: 'Water / coast',
  public_point: 'Public point',
  unknown: 'Unclassified',
};

const GRID_ROWS = 5;
const GRID_COLS = 5;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function buildZoneGrid(bounds: RegionBounds): Array<{ row: number; col: number; bounds: RegionBounds }> {
  const cells: Array<{ row: number; col: number; bounds: RegionBounds }> = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const tNorth = row / GRID_ROWS;
      const tSouth = (row + 1) / GRID_ROWS;
      const tWest = col / GRID_COLS;
      const tEast = (col + 1) / GRID_COLS;
      cells.push({
        row,
        col,
        bounds: {
          north: lerp(bounds.north, bounds.south, tSouth),
          south: lerp(bounds.north, bounds.south, tNorth),
          west: lerp(bounds.west, bounds.east, tWest),
          east: lerp(bounds.west, bounds.east, tEast),
        },
      });
    }
  }
  return cells;
}

function zoneCenter(bounds: RegionBounds): { lat: number; lng: number } {
  return {
    lat: (bounds.north + bounds.south) / 2,
    lng: (bounds.east + bounds.west) / 2,
  };
}

/** Rule-based type assignment — Juhu Beach tuned; generic grid rules otherwise. */
export function assignZoneType(
  regionId: string,
  row: number,
  col: number,
  rows: number,
  cols: number,
  bounds: RegionBounds,
): TwinObjectType {
  const id = regionId.toLowerCase();

  if (id.includes('juhu')) {
    if (row >= rows - 2) return 'water_coast';
    if (row === 0 && col === 2) return 'public_point';
    if (row === 1 && (col === 1 || col === 3)) return 'public_point';
    if (row === 2 && col === 2) return 'public_point';
    if (row === 2) return 'road';
    if (row === 1 && col === 2) return 'open_area';
    if (col === 0 || col === cols - 1) return 'road';
    if (row <= 1) return 'building';
    return 'open_area';
  }

  const { lat, lng } = zoneCenter(bounds);
  const latMid = (bounds.north + bounds.south) / 2;
  const lngMid = (bounds.east + bounds.west) / 2;

  if (row === Math.floor(rows / 2) && col === Math.floor(cols / 2)) return 'public_point';
  if (row === 0 || col === 0 || row === rows - 1 || col === cols - 1) {
    if (row === rows - 1) return 'water_coast';
    return 'road';
  }
  if (Math.abs(lat - latMid) < 0.0008 && Math.abs(lng - lngMid) < 0.0008) return 'open_area';
  if ((row + col) % 3 === 0) return 'building';
  return 'unknown';
}

export function buildZonesForRegion(regionId: string, bounds: RegionBounds): TwinZone[] {
  const cells = buildZoneGrid(bounds);
  return cells.map(({ row, col, bounds: cellBounds }) => {
    const type = assignZoneType(regionId, row, col, GRID_ROWS, GRID_COLS, cellBounds);
    return {
      id: `zone-${row}-${col}`,
      row,
      col,
      bounds: cellBounds,
      type,
      texture: TWIN_TEXTURE_BY_TYPE[type],
    };
  });
}

export function zoneToObject(zone: TwinZone, regionName: string, index: number): import('./twinTypes').TwinObject {
  const { lat, lng } = zoneCenter(zone.bounds);
  const baseLabel = TWIN_LABEL_BY_TYPE[zone.type];
  const label =
    zone.type === 'public_point'
      ? `${regionName} · Point ${index + 1}`
      : `${baseLabel} ${zone.row + 1}-${zone.col + 1}`;

  return {
    id: `obj-${zone.id}`,
    type: zone.type,
    label,
    lat,
    lng,
    confidence: zone.type === 'unknown' ? 0.45 : 0.72,
    texture: zone.texture,
    clickable: true,
    active: false,
    zoneId: zone.id,
  };
}
