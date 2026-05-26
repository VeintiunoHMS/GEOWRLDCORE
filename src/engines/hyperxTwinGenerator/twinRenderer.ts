import {
  Cartesian2,
  Cartesian3,
  Color,
  ConstantProperty,
  PolygonHierarchy,
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  LabelStyle,
  type Entity,
  type Viewer,
} from 'cesium';
import type { HyperxTwinLayer, TwinObjectType } from './twinTypes';
import { TWIN_TEXTURE_BY_TYPE } from './twinRules';

const TWIN_PICK_PROP = 'hyperxTwinObjectId';

const FILL_BY_TYPE: Record<TwinObjectType, Color> = {
  road: Color.fromCssColorString('#6b7280').withAlpha(0.38),
  building: Color.fromCssColorString('#374151').withAlpha(0.48),
  open_area: Color.fromCssColorString('#22c55e').withAlpha(0.28),
  water_coast: Color.fromCssColorString('#3b82f6').withAlpha(0.4),
  public_point: Color.fromCssColorString('#eab308').withAlpha(0.32),
  unknown: Color.fromCssColorString('#4b5563').withAlpha(0.22),
};

const POINT_BY_TYPE: Record<TwinObjectType, Color> = {
  road: Color.fromCssColorString('#9ca3af'),
  building: Color.fromCssColorString('#6b7280'),
  open_area: Color.fromCssColorString('#4ade80'),
  water_coast: Color.fromCssColorString('#60a5fa'),
  public_point: Color.fromCssColorString('#facc15'),
  unknown: Color.fromCssColorString('#9ca3af'),
};

function cellPositions(bounds: HyperxTwinLayer['bounds']): Cartesian3[] {
  const { west, south, east, north } = bounds;
  return Cartesian3.fromDegreesArray([west, south, east, south, east, north, west, north]);
}

/** Separate twin overlay renderer — does not modify CesiumBridge / base globe. */
export class TwinRenderer {
  private zoneEntities: Entity[] = [];
  private pointEntities = new Map<string, Entity>();
  private labelEntity: Entity | null = null;
  private clickHandler: ScreenSpaceEventHandler | null = null;

  render(viewer: Viewer, layer: HyperxTwinLayer, activeObjectId: string | null): void {
    this.clear(viewer);

    for (const zone of layer.zones) {
      const fill = FILL_BY_TYPE[zone.type];
      const entity = viewer.entities.add({
        polygon: {
          hierarchy: new PolygonHierarchy(cellPositions(zone.bounds)),
          material: fill,
          outline: true,
          outlineColor: Color.fromCssColorString('#facc15').withAlpha(0.35),
          outlineWidth: 1,
          height: 0,
        },
      });
      (entity as Entity & { hyperxZoneId?: string }).hyperxZoneId = zone.id;
      this.zoneEntities.push(entity);
    }

    for (const obj of layer.objects) {
      const isActive = obj.id === activeObjectId;
      const pointColor = POINT_BY_TYPE[obj.type];
      const entity = viewer.entities.add({
        position: Cartesian3.fromDegrees(obj.lng, obj.lat, 2),
        point: {
          pixelSize: isActive ? 16 : obj.type === 'public_point' ? 12 : 9,
          color: isActive ? Color.WHITE : pointColor,
          outlineColor: isActive ? Color.fromCssColorString('#00E5FF') : Color.BLACK,
          outlineWidth: isActive ? 3 : 1,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        properties: {
          [TWIN_PICK_PROP]: new ConstantProperty(obj.id),
          twinType: new ConstantProperty(obj.type),
          twinTexture: new ConstantProperty(obj.texture ?? TWIN_TEXTURE_BY_TYPE[obj.type]),
        },
      });
      this.pointEntities.set(obj.id, entity);
    }

    const active = layer.objects.find((o) => o.id === activeObjectId);
    if (active) {
      this.labelEntity = viewer.entities.add({
        position: Cartesian3.fromDegrees(active.lng, active.lat, 4),
        label: {
          text: active.label,
          font: '11px IBM Plex Mono, monospace',
          fillColor: Color.WHITE,
          showBackground: true,
          backgroundColor: Color.fromCssColorString('#060c14').withAlpha(0.9),
          backgroundPadding: new Cartesian2(8, 5),
          style: LabelStyle.FILL,
          pixelOffset: new Cartesian2(0, -28),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });
    }
  }

  setupClickHandler(viewer: Viewer, onPick: (objectId: string | null) => void): () => void {
    this.teardownClickHandler();
    const handler = new ScreenSpaceEventHandler(viewer.scene.canvas);
    this.clickHandler = handler;

    handler.setInputAction((movement: { position: Cartesian2 }) => {
      const picked = viewer.scene.pick(movement.position);
      if (!picked || !picked.id) {
        onPick(null);
        return;
      }
      const entity = picked.id as Entity;
      const prop = entity.properties?.[TWIN_PICK_PROP];
      const id =
        prop && typeof prop.getValue === 'function'
          ? prop.getValue(viewer.clock.currentTime)
          : undefined;
      if (typeof id === 'string') {
        onPick(id);
      } else {
        onPick(null);
      }
    }, ScreenSpaceEventType.LEFT_CLICK);

    return () => this.teardownClickHandler();
  }

  teardownClickHandler(): void {
    if (this.clickHandler) {
      this.clickHandler.destroy();
      this.clickHandler = null;
    }
  }

  clear(viewer: Viewer): void {
    for (const e of this.zoneEntities) {
      viewer.entities.remove(e);
    }
    this.zoneEntities = [];
    for (const e of this.pointEntities.values()) {
      viewer.entities.remove(e);
    }
    this.pointEntities.clear();
    if (this.labelEntity) {
      viewer.entities.remove(this.labelEntity);
      this.labelEntity = null;
    }
  }

  destroy(viewer: Viewer): void {
    this.teardownClickHandler();
    this.clear(viewer);
  }
}

export const twinRenderer = new TwinRenderer();
