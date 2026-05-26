import {
  Cartesian2,
  Cartesian3,
  Color,
  HorizontalOrigin,
  LabelStyle,
  NearFarScalar,
  VerticalOrigin,
  type Entity,
  type Viewer,
} from 'cesium';
import type { InfoLayerDisplay } from './types';

const LOCK_CYAN = Color.fromCssColorString('#00E5FF');
const PANEL_BG = Color.fromCssColorString('#060c14').withAlpha(0.88);

/** Globe labels: region name + current location marker (reference-style). */
export class InfoGlobeLabels {
  private entities: Entity[] = [];

  draw(viewer: Viewer, display: InfoLayerDisplay): void {
    this.clear(viewer);
    const { lat, lon } = display.coordinates;
    const position = Cartesian3.fromDegrees(lon, lat);

    const scaleByDistance = new NearFarScalar(50_000, 1.25, 2_500_000, 0.45);

    this.entities.push(
      viewer.entities.add({
        position,
        ellipse: {
          semiMajorAxis: 52_000,
          semiMinorAxis: 52_000,
          height: 0,
          material: LOCK_CYAN.withAlpha(0.04),
          outline: true,
          outlineColor: LOCK_CYAN.withAlpha(0.35),
          outlineWidth: 1,
        },
      }),
    );

    this.entities.push(
      viewer.entities.add({
        position,
        ellipse: {
          semiMajorAxis: 30_000,
          semiMinorAxis: 30_000,
          height: 0,
          material: Color.TRANSPARENT,
          outline: true,
          outlineColor: LOCK_CYAN.withAlpha(0.85),
          outlineWidth: 2,
        },
      }),
    );

    this.entities.push(
      viewer.entities.add({
        position,
        point: {
          pixelSize: 11,
          color: Color.WHITE,
          outlineColor: LOCK_CYAN,
          outlineWidth: 2,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: display.regionNameUpper,
          font: '600 20px Inter, system-ui, sans-serif',
          fillColor: Color.WHITE,
          outlineColor: Color.BLACK,
          outlineWidth: 3,
          style: LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: VerticalOrigin.BOTTOM,
          pixelOffset: new Cartesian2(0, -48),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scaleByDistance,
        },
      }),
    );

    this.entities.push(
      viewer.entities.add({
        position,
        point: {
          pixelSize: 6,
          color: LOCK_CYAN,
          outlineColor: Color.WHITE,
          outlineWidth: 1,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: 'CURRENT LOCATION',
          font: '11px IBM Plex Mono, ui-monospace, monospace',
          fillColor: Color.WHITE,
          showBackground: true,
          backgroundColor: PANEL_BG,
          backgroundPadding: new Cartesian2(10, 6),
          style: LabelStyle.FILL,
          verticalOrigin: VerticalOrigin.CENTER,
          horizontalOrigin: HorizontalOrigin.LEFT,
          pixelOffset: new Cartesian2(72, 0),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scaleByDistance,
        },
      }),
    );
  }

  clear(viewer: Viewer): void {
    for (const e of this.entities) {
      viewer.entities.remove(e);
    }
    this.entities = [];
  }
}
