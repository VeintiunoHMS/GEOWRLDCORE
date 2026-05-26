import type { ActiveRegionLock } from '@/engines/regionLock/types';
import type { RegionBounds } from '@/types';
import { buildZonesForRegion, zoneToObject } from './twinRules';
import type { HyperxTwinLayer, TwinGenerateResult } from './twinTypes';
import { MAX_TWIN_SPAN_KM } from './twinTypes';

function kmPerDegreeLat(): number {
  return 111.32;
}

function kmPerDegreeLon(lat: number): number {
  return kmPerDegreeLat() * Math.cos((lat * Math.PI) / 180);
}

export function computeSpanKm(bounds: RegionBounds, centerLat: number): number {
  const latKm = (bounds.north - bounds.south) * kmPerDegreeLat();
  const lonKm = (bounds.east - bounds.west) * kmPerDegreeLon(centerLat);
  return Math.max(latKm, lonKm);
}

/** Shrink bounds to max span km around center (for geocodes larger than twin limit). */
export function clampBoundsToMaxSpan(
  _bounds: RegionBounds,
  center: { lat: number; lon: number },
  maxKm: number,
): RegionBounds {
  const halfLat = maxKm / 2 / kmPerDegreeLat();
  const halfLon = maxKm / 2 / kmPerDegreeLon(center.lat);
  return {
    north: center.lat + halfLat,
    south: center.lat - halfLat,
    east: center.lon + halfLon,
    west: center.lon - halfLon,
  };
}

/**
 * Rule-based local twin shell for locked regions ≤ MAX_TWIN_SPAN_KM (or clamped).
 */
export function generateTwinForLock(lock: ActiveRegionLock): TwinGenerateResult {
  const { region } = lock;
  let bounds = { ...region.bounds };
  const spanKm = computeSpanKm(bounds, region.center.lat);

  if (spanKm > MAX_TWIN_SPAN_KM) {
    bounds = clampBoundsToMaxSpan(bounds, region.center, MAX_TWIN_SPAN_KM);
  }

  const effectiveSpan = computeSpanKm(bounds, region.center.lat);
  if (effectiveSpan > MAX_TWIN_SPAN_KM * 1.05) {
    return {
      layer: null,
      error: `Region too large for twin layer (max ${MAX_TWIN_SPAN_KM} km)`,
    };
  }

  const zones = buildZonesForRegion(region.id, bounds);
  const objects = zones.map((z, i) => zoneToObject(z, region.name, i));

  const layer: HyperxTwinLayer = {
    regionId: region.id,
    regionName: region.name,
    bounds,
    spanKm: Math.round(effectiveSpan * 100) / 100,
    zones,
    objects,
    generatedAt: new Date().toISOString(),
  };

  return { layer, error: null };
}
