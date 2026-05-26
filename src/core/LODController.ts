/**
 * LODController — camera altitude → globe / region / detail twin.
 */

import type { CameraState, LODDecision, LODLevel, RegionBounds } from '@/types';

const ALT_GLOBE = 5_000_000;
const ALT_REGION = 200_000;

export function pointInBounds(
  lat: number,
  lon: number,
  bounds: RegionBounds,
): boolean {
  return (
    lat >= bounds.south &&
    lat <= bounds.north &&
    lon >= bounds.west &&
    lon <= bounds.east
  );
}

export class LODController {
  private lastLevel: LODLevel = 'globe';
  private activeBounds: RegionBounds | null = null;
  private activeKey: string | null = null;

  setActiveRegion(key: string, bounds: RegionBounds): void {
    this.activeKey = key;
    this.activeBounds = bounds;
  }

  clearRegion(): void {
    this.activeKey = null;
    this.activeBounds = null;
  }

  decide(cam: CameraState): LODDecision {
    let level: LODLevel = 'globe';
    if (cam.altitudeM < ALT_REGION) level = 'detail';
    else if (cam.altitudeM < ALT_GLOBE) level = 'region';

    const inRegion =
      this.activeBounds != null &&
      pointInBounds(cam.lat, cam.lon, this.activeBounds);

    const regionKey =
      level === 'detail' && inRegion
        ? this.activeKey
        : level === 'region' && inRegion
          ? this.activeKey
          : null;

    const showRegionalTwin = level === 'detail' && inRegion && this.activeKey != null;

    const decision: LODDecision = {
      level,
      regionKey,
      showRegionalTwin,
      showGlobeImagery: true,
    };

    this.lastLevel = level;
    return decision;
  }

  currentLevel(): LODLevel {
    return this.lastLevel;
  }
}
