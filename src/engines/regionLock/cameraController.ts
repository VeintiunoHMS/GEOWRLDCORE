import { Math as CesiumMath, Rectangle, type Viewer } from 'cesium';
import type { RegionLockDefinition } from './types';

const DEFAULT_DURATION_S = 2.5;

/** God's-eye fly: frame the full locked bounding box. */
export function flyToRegionLock(
  viewer: Viewer,
  region: RegionLockDefinition,
  duration = DEFAULT_DURATION_S,
): void {
  const { bounds } = region;
  const rect = Rectangle.fromDegrees(bounds.west, bounds.south, bounds.east, bounds.north);

  void viewer.camera.flyTo({
    destination: rect,
    orientation: {
      heading: CesiumMath.toRadians(0),
      pitch: CesiumMath.toRadians(-50),
      roll: 0,
    },
    duration,
  });
}
