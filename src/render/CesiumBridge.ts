/**
 * CesiumBridge — photorealistic globe + regional voxel twin.
 */

import {
  Viewer,
  Color,
  Cartesian3,
  ImageryLayer,
  Math as CesiumMath,
  PolygonHierarchy,
  type Viewer as ViewerType,
  type Entity,
} from 'cesium';
import { resolveImageryProvider } from '@/sources/imagery';
import { resolveTerrainProvider } from '@/sources/terrain';
import type { LODDecision, RegionalTwinLayer, GeocodeResult } from '@/types';

function intensityColor(t: number): Color {
  if (t < 0.15) return Color.fromBytes(255, 255, 255, 235);
  if (t < 0.4) return Color.fromBytes(255, 200, 200, 230);
  if (t < 0.65) return Color.fromBytes(255, 100, 90, 225);
  if (t < 0.85) return Color.fromBytes(200, 40, 50, 220);
  return Color.fromBytes(120, 10, 30, 215);
}

export class CesiumBridge {
  private viewer: ViewerType | null = null;
  private regionalEntities: Entity[] = [];
  private boundaryEntity: Entity | null = null;
  private activeLayerKey: string | null = null;
  private readyPromise: Promise<ViewerType> | null = null;

  async init(container: HTMLElement): Promise<ViewerType> {
    if (this.viewer && !this.viewer.isDestroyed()) return this.viewer;
    if (this.readyPromise) return this.readyPromise;

    this.readyPromise = (async () => {
      const { provider: imageryProvider } = await resolveImageryProvider();
      const { provider: terrainProvider } = await resolveTerrainProvider();

      const viewer = new Viewer(container, {
        timeline: false,
        animation: false,
        homeButton: false,
        geocoder: false,
        navigationHelpButton: false,
        sceneModePicker: false,
        baseLayerPicker: false,
        infoBox: false,
        selectionIndicator: false,
        fullscreenButton: false,
        vrButton: false,
        baseLayer: new ImageryLayer(imageryProvider),
        terrainProvider,
        creditContainer: document.createElement('div'),
        requestRenderMode: false,
      });

      this.applyCinematicScene(viewer);
      this.setDefaultEarthView(viewer);

      const canvas = viewer.scene.canvas;
      canvas.style.position = 'absolute';
      canvas.style.inset = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';

      this.viewer = viewer;
      return viewer;
    })();

    return this.readyPromise;
  }

  getViewer(): ViewerType | null {
    return this.viewer;
  }

  destroy(): void {
    this.clearRegionalTwin();
    if (this.viewer && !this.viewer.isDestroyed()) {
      this.viewer.destroy();
    }
    this.viewer = null;
    this.readyPromise = null;
  }

  resize(): void {
    if (!this.viewer || this.viewer.isDestroyed()) return;
    try {
      this.viewer.resize();
      this.viewer.scene.requestRender();
    } catch {
      /* ignore */
    }
  }

  setDefaultEarthView(viewer = this.viewer!): void {
    viewer.camera.setView({
      destination: Cartesian3.fromDegrees(68, 23, 18_000_000),
      orientation: {
        heading: CesiumMath.toRadians(0),
        pitch: CesiumMath.toRadians(-55),
        roll: 0,
      },
    });
  }

  flyToRegion(region: GeocodeResult, duration = 2.5): void {
    if (!this.viewer) return;
    const { center } = region;
    void this.viewer.camera.flyTo({
      destination: Cartesian3.fromDegrees(center.lon, center.lat, 450_000),
      duration,
    });
  }

  applyLOD(decision: LODDecision): void {
    if (!this.viewer) return;
    const globe = this.viewer.scene.globe;
    globe.show = true;
    if (decision.showGlobeImagery) {
      globe.showGroundAtmosphere = true;
      if (this.viewer.scene.skyAtmosphere) {
        this.viewer.scene.skyAtmosphere.show = true;
      }
    }
    if (!decision.showRegionalTwin) {
      this.clearRegionalTwin();
    }
  }

  setRegionalTwinLayer(layer: RegionalTwinLayer | null): void {
    if (!this.viewer) return;
    if (!layer) {
      this.clearRegionalTwin();
      return;
    }
    if (this.activeLayerKey === layer.key && this.regionalEntities.length > 0) {
      return;
    }
    this.clearRegionalTwin();
    this.activeLayerKey = layer.key;

    for (const cell of layer.cells) {
      const color = intensityColor(cell.intensity);
      const half = layer.cellSizeDeg / 2;
      const positions = Cartesian3.fromDegreesArray([
        cell.lon - half,
        cell.lat - half,
        cell.lon + half,
        cell.lat - half,
        cell.lon + half,
        cell.lat + half,
        cell.lon - half,
        cell.lat + half,
      ]);

      const entity = this.viewer.entities.add({
        polygon: {
          hierarchy: new PolygonHierarchy(positions),
          height: 0,
          extrudedHeight: cell.heightM,
          material: color,
          outline: true,
          outlineColor: Color.fromCssColorString('#00E5FF').withAlpha(0.5),
          outlineWidth: 1,
        },
      });
      this.regionalEntities.push(entity);
    }

  }

  drawRegionBoundary(region: GeocodeResult): void {
    if (!this.viewer) return;
    if (this.boundaryEntity) {
      this.viewer.entities.remove(this.boundaryEntity);
    }
    const { bounds } = region;
    const positions = Cartesian3.fromDegreesArray([
      bounds.west,
      bounds.south,
      bounds.east,
      bounds.south,
      bounds.east,
      bounds.north,
      bounds.west,
      bounds.north,
      bounds.west,
      bounds.south,
    ]);
    this.boundaryEntity = this.viewer.entities.add({
      polyline: {
        positions,
        width: 2,
        material: Color.fromCssColorString('#00E5FF').withAlpha(0.85),
      },
    });
  }

  clearRegionalTwin(): void {
    if (!this.viewer) return;
    for (const e of this.regionalEntities) {
      this.viewer.entities.remove(e);
    }
    this.regionalEntities = [];
    this.activeLayerKey = null;
  }

  trackCamera(onChange: (alt: number, lat: number, lon: number) => void): () => void {
    if (!this.viewer) return () => {};
    const remove = this.viewer.camera.changed.addEventListener(() => {
      const carto = this.viewer!.camera.positionCartographic;
      onChange(carto.height, CesiumMath.toDegrees(carto.latitude), CesiumMath.toDegrees(carto.longitude));
    });
    return () => this.viewer?.camera.changed.removeEventListener(remove);
  }

  private applyCinematicScene(viewer: ViewerType): void {
    const scene = viewer.scene;
    scene.backgroundColor = Color.fromCssColorString('#000003');
    scene.globe.show = true;
    scene.globe.enableLighting = true;
    scene.globe.dynamicAtmosphereLighting = true;
    scene.globe.dynamicAtmosphereLightingFromSun = true;
    scene.globe.showGroundAtmosphere = true;
    scene.globe.atmosphereLightIntensity = 18;

    if (scene.skyAtmosphere) {
      scene.skyAtmosphere.show = true;
      scene.skyAtmosphere.hueShift = -0.03;
      scene.skyAtmosphere.saturationShift = 0.08;
      scene.skyAtmosphere.brightnessShift = -0.02;
    }

    scene.fog.enabled = true;
    scene.fog.density = 1.2e-7;
    scene.fog.minimumBrightness = 0.03;

    if (scene.sun) scene.sun.show = true;
    if (scene.moon) scene.moon.show = true;
    if (scene.skyBox) scene.skyBox.show = true;

    const base = viewer.imageryLayers.get(0);
    if (base) {
      base.brightness = 1.05;
      base.contrast = 1.08;
      base.saturation = 1.12;
    }
  }
}
