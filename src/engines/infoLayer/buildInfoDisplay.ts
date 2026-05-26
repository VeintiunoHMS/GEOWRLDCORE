import type { ActiveRegionLock } from '@/engines/regionLock/types';
import type { InfoLayerDisplay } from './types';

function formatLat(lat: number): string {
  return `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? 'N' : 'S'}`;
}

function formatLon(lon: number): string {
  return `${Math.abs(lon).toFixed(4)}° ${lon >= 0 ? 'E' : 'W'}`;
}

function kmPerDegreeLat(): number {
  return 111.32;
}

function kmPerDegreeLon(lat: number): number {
  return kmPerDegreeLat() * Math.cos((lat * Math.PI) / 180);
}

function formatLockedAt(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export function buildInfoDisplay(lock: ActiveRegionLock): InfoLayerDisplay {
  const { region, lockedAt } = lock;
  const { center, bounds } = region;
  const spanLatKm = (bounds.north - bounds.south) * kmPerDegreeLat();
  const spanLonKm = (bounds.east - bounds.west) * kmPerDegreeLon(center.lat);

  return {
    regionName: region.name,
    regionNameUpper: region.name.toUpperCase(),
    displayName: region.displayName,
    status: 'LOCKED',
    coordinates: {
      lat: center.lat,
      lon: center.lon,
      latLabel: formatLat(center.lat),
      lonLabel: formatLon(center.lon),
    },
    bbox: {
      north: bounds.north,
      south: bounds.south,
      east: bounds.east,
      west: bounds.west,
      spanLatKm: Math.round(spanLatKm * 10) / 10,
      spanLonKm: Math.round(spanLonKm * 10) / 10,
    },
    bboxSource: region.bboxSource,
    lockedAt,
    lockedAtLabel: formatLockedAt(lockedAt),
  };
}
