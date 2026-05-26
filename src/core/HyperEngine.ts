/**
 * HyperEngine — orchestrates query → OSINT → twin → 4D scene.
 */

import { QueryParser } from './QueryParser';
import { GeoOSINTCollector } from './GeoOSINTCollector';
import { TwinBuilder } from './TwinBuilder';
import { TemporalStore } from './TemporalStore';
import { LODController } from './LODController';
import type {
  TwinSceneDescription,
  CameraState,
  LODDecision,
  RegionalTwinLayer,
} from '@/types';

export type HyperEngineListener = (event: HyperEngineEvent) => void;

export type HyperEngineEvent =
  | { type: 'pipeline'; steps: import('@/types').OSINTPipelineStep[] }
  | { type: 'scene'; scene: TwinSceneDescription }
  | { type: 'lod'; decision: LODDecision }
  | { type: 'error'; message: string }
  | { type: 'loading'; active: boolean };

export class HyperEngine {
  private parser = new QueryParser();
  private collector = new GeoOSINTCollector();
  private builder = new TwinBuilder();
  private temporal = new TemporalStore();
  readonly lod = new LODController();

  private scene: TwinSceneDescription | null = null;
  private listeners = new Set<HyperEngineListener>();

  subscribe(fn: HyperEngineListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(e: HyperEngineEvent): void {
    for (const fn of this.listeners) fn(e);
  }

  getScene(): TwinSceneDescription | null {
    return this.scene;
  }

  getTemporal() {
    return this.temporal;
  }

  async runQuery(raw: string): Promise<TwinSceneDescription | null> {
    const parsed = this.parser.parse(raw);
    if (!parsed.regionName) {
      this.emit({ type: 'error', message: 'Enter a region name' });
      return null;
    }

    this.emit({ type: 'loading', active: true });
    this.emit({
      type: 'pipeline',
      steps: [
        { id: 'geocoder', label: 'GEOCODER', status: 'running' },
        { id: 'satellite', label: 'SATELLITE', status: 'pending' },
        { id: 'terrain', label: 'TERRAIN', status: 'pending' },
        { id: 'elevation', label: 'ELEVATION', status: 'pending' },
      ],
    });

    try {
      const bundle = await this.collector.collect(parsed.regionName);
      this.emit({ type: 'pipeline', steps: bundle.pipeline });

      const key = parsed.regionName.toLowerCase().replace(/\s+/g, '-');
      const layer = this.builder.buildLayer(
        bundle.geocode.bounds,
        key,
        `${parsed.regionName.toUpperCase()} · GEO TWIN`,
        bundle.samples,
        0.35,
        true,
      );

      const temporalSlices = this.temporal.buildDemoSlices(parsed.regionName);
      this.lod.setActiveRegion(key, bundle.geocode.bounds);

      this.scene = {
        region: bundle.geocode,
        layer,
        temporalSlices,
        imageryProvider: bundle.imageryProvider,
        terrainProvider: bundle.terrainProvider,
      };

      this.emit({ type: 'scene', scene: this.scene });
      return this.scene;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Twin generation failed';
      this.emit({ type: 'error', message });
      return null;
    } finally {
      this.emit({ type: 'loading', active: false });
    }
  }

  setTemporalIndex(i: number): RegionalTwinLayer | null {
    if (!this.scene) return null;
    const slice = this.temporal.setIndex(i);
    if (!slice) return null;
    const scaled = this.temporal.applyToLayer(this.scene.layer, slice.scale);
    this.scene = { ...this.scene, layer: scaled };
    this.emit({ type: 'scene', scene: this.scene });
    return scaled;
  }

  updateLOD(cam: CameraState): LODDecision {
    const decision = this.lod.decide(cam);
    this.emit({ type: 'lod', decision });
    return decision;
  }
}
