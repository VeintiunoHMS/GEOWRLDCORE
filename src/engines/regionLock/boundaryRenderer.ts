import {
  Cartesian3,
  Color,
  PolygonHierarchy,
  PolylineGlowMaterialProperty,
  type Entity,
  type Viewer,
} from 'cesium';
import type { RegionLockDefinition } from './types';

const LOCK_CYAN = Color.fromCssColorString('#00E5FF');

function boundsToPositions(region: RegionLockDefinition): Cartesian3[] {
  const { west, south, east, north } = region.bounds;
  return Cartesian3.fromDegreesArray([
    west,
    south,
    east,
    south,
    east,
    north,
    west,
    north,
    west,
    south,
  ]);
}

/** Glowing rectangle boundary for the locked region (V1). */
export class RegionLockBoundaryRenderer {
  private outlineEntity: Entity | null = null;
  private fillEntity: Entity | null = null;

  draw(viewer: Viewer, region: RegionLockDefinition): void {
    this.clear(viewer);
    const positions = boundsToPositions(region);

    this.fillEntity = viewer.entities.add({
      polygon: {
        hierarchy: new PolygonHierarchy(positions),
        material: LOCK_CYAN.withAlpha(0.14),
        outline: false,
        height: 0,
      },
    });

    this.outlineEntity = viewer.entities.add({
      polyline: {
        positions,
        width: 6,
        material: new PolylineGlowMaterialProperty({
          glowPower: 0.25,
          taperPower: 0.35,
          color: LOCK_CYAN,
        }),
        clampToGround: true,
      },
    });
  }

  clear(viewer: Viewer): void {
    if (this.outlineEntity) {
      viewer.entities.remove(this.outlineEntity);
      this.outlineEntity = null;
    }
    if (this.fillEntity) {
      viewer.entities.remove(this.fillEntity);
      this.fillEntity = null;
    }
  }
}
