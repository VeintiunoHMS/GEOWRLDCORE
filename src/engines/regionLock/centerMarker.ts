import { Cartesian3, Color, type Entity, type Viewer } from 'cesium';
import type { RegionLockDefinition } from './types';

const LOCK_CYAN = Color.fromCssColorString('#00E5FF');

/** Center ring + dot for the locked region. */
export class RegionLockCenterMarker {
  private entity: Entity | null = null;

  draw(viewer: Viewer, region: RegionLockDefinition): void {
    this.clear(viewer);
    const { lat, lon } = region.center;
    const radiusM = 28_000;

    this.entity = viewer.entities.add({
      position: Cartesian3.fromDegrees(lon, lat),
      point: {
        pixelSize: 10,
        color: Color.WHITE,
        outlineColor: LOCK_CYAN,
        outlineWidth: 2,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
      ellipse: {
        semiMajorAxis: radiusM,
        semiMinorAxis: radiusM,
        height: 0,
        material: LOCK_CYAN.withAlpha(0.06),
        outline: true,
        outlineColor: LOCK_CYAN.withAlpha(0.75),
        outlineWidth: 2,
      },
    });
  }

  clear(viewer: Viewer): void {
    if (this.entity) {
      viewer.entities.remove(this.entity);
      this.entity = null;
    }
  }
}
