import { Rectangle, Math as CesiumMath, type Viewer } from 'cesium';
import type { ResolvedLocation } from '@/types';

export function getCurrentViewLocation(viewer: Viewer): ResolvedLocation | null {
  const rect = viewer.camera.computeViewRectangle(viewer.scene.globe.ellipsoid);
  if (!rect) return null;

  const west = CesiumMath.toDegrees(rect.west);
  const east = CesiumMath.toDegrees(rect.east);
  const south = CesiumMath.toDegrees(rect.south);
  const north = CesiumMath.toDegrees(rect.north);

  const carto = viewer.camera.positionCartographic;
  const lat = CesiumMath.toDegrees(carto.latitude);
  const lng = CesiumMath.toDegrees(carto.longitude);

  return {
    name: 'Current View',
    displayName: `Current view · ${lat.toFixed(3)}°, ${lng.toFixed(3)}°`,
    lat,
    lng,
    bounds: { west, south, east, north },
    confidence: 'high',
    source: 'current_view',
    type: 'region',
  };
}

export function rectangleFromBounds(bounds: ResolvedLocation['bounds']): Rectangle {
  return Rectangle.fromDegrees(bounds.west, bounds.south, bounds.east, bounds.north);
}
