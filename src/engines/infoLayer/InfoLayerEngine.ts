import type { CesiumBridge } from '@/render/CesiumBridge';
import type { ActiveRegionLock } from '@/engines/regionLock/types';
import { buildInfoDisplay } from './buildInfoDisplay';
import { InfoGlobeLabels } from './globeLabels';
import type { InfoLayerDisplay, InfoLayerState } from './types';

/**
 * Engine 01 — Info layer: identify locked location and show LOCKED status (UI + globe labels).
 */
export class InfoLayerEngine {
  private state: InfoLayerState | null = null;
  private readonly globeLabels = new InfoGlobeLabels();

  getState(): InfoLayerState | null {
    return this.state;
  }

  getDisplay(): InfoLayerDisplay | null {
    return this.state?.display ?? null;
  }

  sync(lock: ActiveRegionLock): InfoLayerState {
    const display = buildInfoDisplay(lock);
    this.state = { lock, display };
    return this.state;
  }

  clear(): void {
    this.state = null;
  }

  applyToGlobe(bridge: CesiumBridge, lock: ActiveRegionLock): void {
    const viewer = bridge.getViewer();
    if (!viewer) return;
    const { display } = this.sync(lock);
    this.globeLabels.draw(viewer, display);
  }

  clearFromGlobe(bridge: CesiumBridge): void {
    const viewer = bridge.getViewer();
    if (viewer) this.globeLabels.clear(viewer);
    this.clear();
  }
}

export const infoLayerEngine = new InfoLayerEngine();
