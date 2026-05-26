/**
 * Elevation grid sampling — stub for v1 (seeded demo heights from lat/lon).
 * Live SRTM/USGS requires VITE_USGS_API_KEY (not wired in v1).
 */

import type { GeoSample, RegionBounds } from '@/types';

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function seeded(row: number, col: number): number {
  const n = Math.sin(row * 12.9898 + col * 78.233) * 43758.5453;
  return clamp01((n - Math.floor(n)) * 0.9 + 0.05);
}

export function sampleElevationGrid(
  bounds: RegionBounds,
  rows = 24,
  cols = 24,
): GeoSample[] {
  const samples: GeoSample[] = [];
  const latStep = (bounds.north - bounds.south) / rows;
  const lonStep = (bounds.east - bounds.west) / cols;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lat = bounds.south + (r + 0.5) * latStep;
      const lon = bounds.west + (c + 0.5) * lonStep;
      const intensity = seeded(r, c);
      samples.push({
        lat,
        lon,
        elevationM: 50 + intensity * 400,
        intensity,
      });
    }
  }
  return samples;
}

export const ELEVATION_GRID_STUB = true;
