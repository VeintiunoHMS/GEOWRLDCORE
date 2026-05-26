import type { CesiumBridge } from '@/render/CesiumBridge';
import { RegionLockBoundaryRenderer } from './boundaryRenderer';
import { RegionLockCenterMarker } from './centerMarker';
import { flyToRegionLock } from './cameraController';
import { resolveRegionFromOSINT } from './resolveFromOSINT';
import type { ActiveRegionLock, RegionLockDefinition } from './types';

/**
 * Engine 01 — Region Lock: OSINT geocode → fly → boundary → active state.
 */
export class RegionLockEngine {
  private active: ActiveRegionLock | null = null;
  private readonly boundary = new RegionLockBoundaryRenderer();
  private readonly centerMarker = new RegionLockCenterMarker();

  getActive(): ActiveRegionLock | null {
    return this.active;
  }

  /** Read-only resolve (no lock state). */
  async resolve(query: string): Promise<RegionLockDefinition | null> {
    return resolveRegionFromOSINT(query);
  }

  /**
   * Search query via OSINT geocoder, then activate region lock.
   * Does not invoke GeoOSINTCollector / twin pipeline.
   */
  async searchAndLock(query: string): Promise<ActiveRegionLock | null> {
    const region = await resolveRegionFromOSINT(query);
    if (!region) return null;

    this.active = {
      region,
      lockedAt: new Date().toISOString(),
      status: 'active',
    };
    return this.active;
  }

  clear(): void {
    this.active = null;
  }

  applyToGlobe(bridge: CesiumBridge): void {
    const lock = this.active;
    const viewer = bridge.getViewer();
    if (!lock || !viewer) return;

    flyToRegionLock(viewer, lock.region);
    this.boundary.draw(viewer, lock.region);
    this.centerMarker.draw(viewer, lock.region);
  }

  clearFromGlobe(bridge: CesiumBridge): void {
    const viewer = bridge.getViewer();
    if (viewer) {
      this.boundary.clear(viewer);
      this.centerMarker.clear(viewer);
    }
    this.clear();
  }
}

export const regionLockEngine = new RegionLockEngine();
