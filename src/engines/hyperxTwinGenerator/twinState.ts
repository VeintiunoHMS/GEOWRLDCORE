import type { HyperxTwinLayer, TwinObject } from './twinTypes';

/** In-memory twin layer + active selection (structured data store). */
export class TwinState {
  private layer: HyperxTwinLayer | null = null;
  private activeObjectId: string | null = null;

  setLayer(layer: HyperxTwinLayer | null): void {
    this.layer = layer;
    this.activeObjectId = null;
    if (layer) {
      for (const o of layer.objects) o.active = false;
    }
  }

  getLayer(): HyperxTwinLayer | null {
    return this.layer;
  }

  getActiveObjectId(): string | null {
    return this.activeObjectId;
  }

  setActiveObjectId(id: string | null): void {
    this.activeObjectId = id;
    if (!this.layer) return;
    for (const o of this.layer.objects) {
      o.active = o.id === id;
    }
  }

  getActiveObject(): TwinObject | null {
    if (!this.layer || !this.activeObjectId) return null;
    return this.layer.objects.find((o) => o.id === this.activeObjectId) ?? null;
  }

  clear(): void {
    this.layer = null;
    this.activeObjectId = null;
  }
}

export const twinState = new TwinState();
