/**
 * Terrain provider — Ion World Terrain when token present, else ellipsoid.
 */

import {
  createWorldTerrainAsync,
  EllipsoidTerrainProvider,
  type TerrainProvider,
} from 'cesium';
import { configureIonToken } from './imagery';

const TERRAIN_TIMEOUT_MS = 10_000;

function delayReject(ms: number): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error('terrain timeout')), ms);
  });
}

export async function resolveTerrainProvider(): Promise<{
  provider: TerrainProvider;
  label: string;
}> {
  configureIonToken();

  if (import.meta.env.VITE_CESIUM_ION_TOKEN) {
    try {
      const provider = await Promise.race([
        createWorldTerrainAsync(),
        delayReject(TERRAIN_TIMEOUT_MS),
      ]);
      return { provider, label: 'Cesium World Terrain' };
    } catch {
      /* ellipsoid fallback */
    }
  }

  return {
    provider: new EllipsoidTerrainProvider(),
    label: 'Ellipsoid (stub — set VITE_CESIUM_ION_TOKEN for World Terrain)',
  };
}
