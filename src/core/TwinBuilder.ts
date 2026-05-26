/**
 * TwinBuilder — geo samples → regional voxel extrusion layer.
 */

import type { GeoSample, RegionBounds, RegionalGridCell, RegionalTwinLayer } from '@/types';

const DEFAULT_CELL_DEG = 0.35;
const MAX_CELLS = 900;

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function demoIntensity(row: number, col: number): number {
  const n = Math.sin(row * 12.9898 + col * 78.233) * 43758.5453;
  return clamp01((n - Math.floor(n)) * 0.85 + 0.05);
}

function cellCenter(
  south: number,
  west: number,
  row: number,
  col: number,
  cellDeg: number,
): { lat: number; lon: number } {
  return {
    lat: south + (row + 0.5) * cellDeg,
    lon: west + (col + 0.5) * cellDeg,
  };
}

function clusterSamples(
  samples: GeoSample[],
  bounds: RegionBounds,
  cellDeg: number,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const s of samples) {
    if (s.lat < bounds.south || s.lat > bounds.north) continue;
    if (s.lon < bounds.west || s.lon > bounds.east) continue;
    const col = Math.floor((s.lon - bounds.west) / cellDeg);
    const row = Math.floor((s.lat - bounds.south) / cellDeg);
    const k = `${row}:${col}`;
    counts.set(k, (counts.get(k) ?? 0) + s.intensity);
  }
  const max = Math.max(1, ...counts.values());
  const norm = new Map<string, number>();
  for (const [k, v] of counts) norm.set(k, clamp01(v / max));
  return norm;
}

export class TwinBuilder {
  buildLayer(
    bounds: RegionBounds,
    key: string,
    name: string,
    samples: GeoSample[],
    cellDeg = DEFAULT_CELL_DEG,
    useDemoFill = true,
  ): RegionalTwinLayer {
    const cluster = clusterSamples(samples, bounds, cellDeg);
    const cols = Math.ceil((bounds.east - bounds.west) / cellDeg);
    const rows = Math.ceil((bounds.north - bounds.south) / cellDeg);
    const cells: RegionalGridCell[] = [];
    const maxH = 120_000;

    outer: for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        if (cells.length >= MAX_CELLS) break outer;
        const { lat, lon } = cellCenter(bounds.south, bounds.west, row, col, cellDeg);
        const k = `${row}:${col}`;
        let intensity = cluster.get(k) ?? 0;
        if (intensity < 0.08 && useDemoFill) {
          intensity = demoIntensity(row, col) * 0.75;
        }
        if (intensity < 0.12) continue;
        cells.push({
          row,
          col,
          lat,
          lon,
          intensity,
          heightM: 1_500 + intensity * maxH,
        });
      }
    }

    return {
      key,
      name,
      bounds,
      cells,
      cellSizeDeg: cellDeg,
      generatedAt: new Date().toISOString(),
    };
  }
}
