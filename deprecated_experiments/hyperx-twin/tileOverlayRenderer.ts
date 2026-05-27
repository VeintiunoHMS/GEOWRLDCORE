import {
  Cartesian3,
  Color,
  ConstantProperty,
  PolygonHierarchy,
  type Entity,
  type Viewer,
} from 'cesium';
import type { ManualPoint, TerrainType, TileBlock, TileState } from './types';
import { HYPERX_TILE_PICK_PROP } from './types';

const CYAN = Color.fromCssColorString('#00E5FF');
const PHOSPHOR = Color.fromCssColorString('#39FF14');

const TERRAIN_FILL: Record<TerrainType, Color> = {
  water: Color.fromCssColorString('#1e3a5f').withAlpha(0.35),
  coast: Color.fromCssColorString('#2563eb').withAlpha(0.32),
  road: Color.fromCssColorString('#4b5563').withAlpha(0.38),
  urban: Color.fromCssColorString('#374151').withAlpha(0.42),
  vegetation: Color.fromCssColorString('#166534').withAlpha(0.3),
  mixed: Color.fromCssColorString('#52525b').withAlpha(0.34),
  unknown: Color.fromCssColorString('#0a1628').withAlpha(0.12),
};

function ringToPositions(ring: TileBlock['boundaryPolygon']): Cartesian3[] {
  const flat: number[] = [];
  for (const p of ring) {
    flat.push(p.lng, p.lat);
  }
  return Cartesian3.fromDegreesArray(flat);
}

function outlineForState(state: TileState, terrain: TerrainType): { color: Color; width: number } {
  switch (state) {
    case 'hovered':
      return { color: CYAN.withAlpha(0.85), width: 2 };
    case 'selected':
    case 'mapping':
      return { color: CYAN.withAlpha(1), width: 2.5 };
    case 'mapped':
      return { color: CYAN.withAlpha(0.65), width: 1.5 };
    case 'confirmed':
      return { color: PHOSPHOR.withAlpha(0.9), width: 2 };
    case 'preloading':
      return { color: CYAN.withAlpha(0.55), width: 1.5 };
    case 'ready3D':
    case 'generated3D':
      return { color: PHOSPHOR.withAlpha(0.75), width: 2 };
    default:
      return {
        color: terrain === 'unknown' ? CYAN.withAlpha(0.28) : CYAN.withAlpha(0.4),
        width: 1,
      };
  }
}

function fillForTile(tile: TileBlock): Color {
  if (tile.state === 'hovered') {
    return (TERRAIN_FILL[tile.terrainType] ?? TERRAIN_FILL.unknown).withAlpha(0.22);
  }
  if (tile.state === 'selected' || tile.state === 'mapping') {
    return CYAN.withAlpha(0.14);
  }
  if (tile.terrainType !== 'unknown') {
    return TERRAIN_FILL[tile.terrainType];
  }
  return CYAN.withAlpha(0.06);
}

/** Cesium overlay for 1 km tile grid — separate from CesiumBridge. */
export class TileOverlayRenderer {
  private tileEntities = new Map<string, Entity>();
  private extrusionEntities = new Map<string, Entity>();
  private pointEntities = new Map<string, Entity>();

  render(
    viewer: Viewer,
    tiles: TileBlock[],
    options?: { showExtrusions?: boolean },
  ): void {
    this.clear(viewer, { keepExtrusions: options?.showExtrusions });

    for (const tile of tiles) {
      const outline = outlineForState(tile.state, tile.terrainType);
      const entity = viewer.entities.add({
        polygon: {
          hierarchy: new PolygonHierarchy(ringToPositions(tile.boundaryPolygon)),
          material: fillForTile(tile),
          outline: true,
          outlineColor: outline.color,
          outlineWidth: outline.width,
          height: 0,
        },
        properties: {
          [HYPERX_TILE_PICK_PROP]: new ConstantProperty(tile.id),
        },
      });
      this.tileEntities.set(tile.id, entity);

      if (options?.showExtrusions && tile.state === 'generated3D') {
        const h = tile.preloadStatus.extrusionHeightM ?? 8;
        const ext = viewer.entities.add({
          polygon: {
            hierarchy: new PolygonHierarchy(ringToPositions(tile.boundaryPolygon)),
            material: (TERRAIN_FILL[tile.terrainType] ?? TERRAIN_FILL.unknown).withAlpha(0.55),
            outline: true,
            outlineColor: PHOSPHOR.withAlpha(0.5),
            outlineWidth: 1,
            height: 0,
            extrudedHeight: h,
          },
        });
        this.extrusionEntities.set(tile.id, ext);
      }
    }

    for (const tile of tiles) {
      for (const pt of tile.manualPoints) {
        this.addPointEntity(viewer, pt);
      }
    }
  }

  renderManualPoints(viewer: Viewer, points: ManualPoint[]): void {
    for (const e of this.pointEntities.values()) {
      viewer.entities.remove(e);
    }
    this.pointEntities.clear();
    for (const pt of points) {
      this.addPointEntity(viewer, pt);
    }
  }

  private addPointEntity(viewer: Viewer, pt: ManualPoint): void {
    const entity = viewer.entities.add({
      position: Cartesian3.fromDegrees(pt.lng, pt.lat, 3),
      point: {
        pixelSize: pt.pointType === 'intel' ? 10 : 8,
        color:
          pt.pointType === 'intel'
            ? Color.fromCssColorString('#facc15')
            : Color.fromCssColorString('#00E5FF'),
        outlineColor: Color.BLACK,
        outlineWidth: 1,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
    this.pointEntities.set(pt.id, entity);
  }

  clear(viewer: Viewer, opts?: { keepExtrusions?: boolean }): void {
    for (const e of this.tileEntities.values()) {
      viewer.entities.remove(e);
    }
    this.tileEntities.clear();

    if (!opts?.keepExtrusions) {
      for (const e of this.extrusionEntities.values()) {
        viewer.entities.remove(e);
      }
      this.extrusionEntities.clear();
    }

    for (const e of this.pointEntities.values()) {
      viewer.entities.remove(e);
    }
    this.pointEntities.clear();
  }

  destroy(viewer: Viewer): void {
    this.clear(viewer);
    for (const e of this.extrusionEntities.values()) {
      viewer.entities.remove(e);
    }
    this.extrusionEntities.clear();
  }
}

export const tileOverlayRenderer = new TileOverlayRenderer();
