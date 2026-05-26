/**
 * Imagery provider resolution — Ion → ArcGIS → OSM (always returns a provider).
 */

import {
  Ion,
  OpenStreetMapImageryProvider,
  ArcGisMapServerImageryProvider,
  ArcGisBaseMapType,
  createWorldImageryAsync,
  IonWorldImageryStyle,
  type ImageryProvider,
} from 'cesium';

const ION_TIMEOUT_MS = 12_000;
const ARCGIS_WORLD_IMAGERY =
  'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer';

function delayReject(ms: number): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(`timeout ${ms}ms`)), ms);
  });
}

export function configureIonToken(): string | null {
  const token = (import.meta.env.VITE_CESIUM_ION_TOKEN as string | undefined)?.trim();
  if (token) Ion.defaultAccessToken = token;
  return token || null;
}

export async function resolveImageryProvider(): Promise<{
  provider: ImageryProvider;
  label: string;
}> {
  configureIonToken();

  if (Ion.defaultAccessToken) {
    try {
      const provider = await Promise.race([
        createWorldImageryAsync({ style: IonWorldImageryStyle.AERIAL }),
        delayReject(ION_TIMEOUT_MS),
      ]);
      return { provider, label: 'Cesium Ion · Aerial' };
    } catch {
      /* fall through */
    }
  }

  try {
    const provider = await ArcGisMapServerImageryProvider.fromBasemapType(
      ArcGisBaseMapType.SATELLITE,
    );
    return { provider, label: 'ArcGIS · Satellite' };
  } catch {
    /* continue */
  }

  try {
    const provider = await ArcGisMapServerImageryProvider.fromUrl(ARCGIS_WORLD_IMAGERY);
    return { provider, label: 'ArcGIS · World Imagery' };
  } catch {
    /* continue */
  }

  const provider = new OpenStreetMapImageryProvider({
    url: 'https://tile.openstreetmap.org/',
  });
  return { provider, label: 'OpenStreetMap' };
}
