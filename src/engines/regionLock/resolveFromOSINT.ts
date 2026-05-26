import { geocodeRegion } from '@/sources/geocoder';
import type { GeocodeResult } from '@/types';
import type { RegionLockDefinition } from './types';

function normalizeQuery(raw: string): string {
  return raw.trim().replace(/^\[|\]$/g, '');
}

function toRegionId(name: string): string {
  const id = name
    .trim()
    .toLowerCase()
    .replace(/[^\w]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return id || 'region';
}

export function geocodeToRegionLock(geocode: GeocodeResult): RegionLockDefinition {
  return {
    id: toRegionId(geocode.name),
    name: geocode.name,
    displayName: geocode.displayName,
    center: { ...geocode.center },
    bounds: { ...geocode.bounds },
    bboxSource: geocode.bboxSource,
  };
}

/**
 * Resolve place via OSINT geocoder (read-only). Does not run full GeoOSINTCollector pipeline.
 */
export async function resolveRegionFromOSINT(query: string): Promise<RegionLockDefinition | null> {
  const q = normalizeQuery(query);
  if (!q) return null;

  try {
    const geocode = await geocodeRegion(q);
    return geocodeToRegionLock(geocode);
  } catch {
    return null;
  }
}
