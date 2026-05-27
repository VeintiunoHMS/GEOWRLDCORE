import {
  Color,
  Material,
  PointPrimitiveCollection,
  PolylineCollection,
  type Viewer,
} from 'cesium';
import { POLYTOPE_MESH_RULES } from './polytopeMeshConfig';
import { buildPolytopeMesh } from './polytopeMeshBuilder';

const ASH = Color.fromCssColorString(POLYTOPE_MESH_RULES.meshColorHex);

/** Additive polytope membrane above the globe — does not modify base imagery/terrain. */
export class PolytopeMeshOverlay {
  private viewer: Viewer | null = null;
  private points: PointPrimitiveCollection | null = null;
  private lines: PolylineCollection | null = null;
  private enabled = false;
  private baseAlpha = 0.26;

  attach(viewer: Viewer): void {
    this.viewer = viewer;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.clear();
    else if (this.viewer) this.rebuild();
  }

  tickPulse(timeSec: number): void {
    if (!this.enabled || !this.viewer) return;
    const alpha = this.baseAlpha + 0.06 * (0.5 + 0.5 * Math.sin(timeSec * 1.2));
    const color = ASH.withAlpha(alpha);

    if (this.points) {
      for (let i = 0; i < this.points.length; i++) {
        const p = this.points.get(i);
        if (p) p.color = color;
      }
    }

    this.viewer.scene.requestRender();
  }

  private clear(): void {
    if (!this.viewer) return;
    if (this.points) {
      this.viewer.scene.primitives.remove(this.points);
      this.points = null;
    }
    if (this.lines) {
      this.viewer.scene.primitives.remove(this.lines);
      this.lines = null;
    }
  }

  private rebuild(): void {
    if (!this.viewer || !this.enabled) return;
    this.clear();

    const data = buildPolytopeMesh(this.viewer);
    const pointColor = ASH.withAlpha(this.baseAlpha);
    const lineMaterial = Material.fromType('Color', {
      color: ASH.withAlpha(0.2),
    });

    const points = this.viewer.scene.primitives.add(new PointPrimitiveCollection());
    this.points = points;
    for (const node of data.nodes) {
      points.add({
        position: node.position,
        pixelSize: POLYTOPE_MESH_RULES.pointPixelSize,
        color: pointColor,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      });
    }

    if (data.segments.length > 0) {
      const lines = this.viewer.scene.primitives.add(new PolylineCollection());
      this.lines = lines;
      for (const seg of data.segments) {
        if (seg.length < 2) continue;
        lines.add({
          positions: seg,
          width: POLYTOPE_MESH_RULES.lineWidth,
          material: lineMaterial,
        });
      }
    }

    this.viewer.scene.requestRender();
  }

  destroy(): void {
    this.clear();
    this.viewer = null;
  }
}

export const polytopeMeshOverlay = new PolytopeMeshOverlay();
