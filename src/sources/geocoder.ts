/**
 * Nominatim / OSM geocoder — region name → bounds + center.
 */

import type { GeocodeResult, RegionBounds } from '@/types';

const NOMINATIM =
  import.meta.env.DEV ? '/nominatim/search' : 'https://nominatim.openstreetmap.org/search';

/** Known regions when offline or Nominatim rate-limited. */
const FALLBACK_REGIONS: Record<string, GeocodeResult> = {
  kutch: {
    name: 'Kutch',
    displayName: 'Kutch, Gujarat, India',
    center: { lat: 23.7337, lon: 69.8597 },
    bounds: { west: 68.1, south: 22.75, east: 71.95, north: 24.75 },
    bboxSource: 'fallback',
  },
  'juhu beach': {
    name: 'Juhu Beach',
    displayName: 'Juhu Beach, Mumbai, Maharashtra, India',
    center: { lat: 19.0988, lon: 72.8267 },
    bounds: { west: 72.805, south: 19.075, east: 72.848, north: 19.118 },
    bboxSource: 'fallback',
  },
  juhu: {
    name: 'Juhu Beach',
    displayName: 'Juhu Beach, Mumbai, Maharashtra, India',
    center: { lat: 19.0988, lon: 72.8267 },
    bounds: { west: 72.805, south: 19.075, east: 72.848, north: 19.118 },
    bboxSource: 'fallback',
  },
};

function parseBbox(bbox: string[]): RegionBounds {
  const [south, north, west, east] = bbox.map(Number);
  return { west, south, east, north };
}

function normalizeKey(name: string): string {
  return name.trim().toLowerCase().replace(/^\[|\]$/g, '');
}

function findFallback(key: string): GeocodeResult | undefined {
  if (FALLBACK_REGIONS[key]) return FALLBACK_REGIONS[key];
  for (const [id, region] of Object.entries(FALLBACK_REGIONS)) {
    if (key.includes(id)) return region;
  }
  return undefined;
}

export async function geocodeRegion(query: string): Promise<GeocodeResult> {
  const key = normalizeKey(query);
  const fallback = findFallback(key);
  if (fallback) return { ...fallback, name: query.replace(/^\[|\]$/g, '').trim() || fallback.name };

  const params = new URLSearchParams({
    q: query.replace(/^\[|\]$/g, '').trim(),
    format: 'json',
    limit: '1',
    polygon_geojson: '0',
  });

  try {
    const res = await fetch(`${NOMINATIM}?${params}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`Nominatim ${res.status}`);
    const data = (await res.json()) as Array<{
      display_name: string;
      lat: string;
      lon: string;
      boundingbox?: string[];
    }>;
    const hit = data[0];
    if (!hit) {
      if (fallback) return fallback;
      throw new Error('No geocode results');
    }

    const lat = Number(hit.lat);
    const lon = Number(hit.lon);
    let bounds: RegionBounds;
    if (hit.boundingbox && hit.boundingbox.length >= 4) {
      bounds = parseBbox(hit.boundingbox);
    } else {
      const pad = 1.2;
      bounds = {
        west: lon - pad,
        east: lon + pad,
        south: lat - pad,
        north: lat + pad,
      };
    }

    return {
      name: query.replace(/^\[|\]$/g, '').trim(),
      displayName: hit.display_name,
      center: { lat, lon },
      bounds,
      bboxSource: 'nominatim',
    };
  } catch (err) {
    if (fallback) return fallback;
    throw err instanceof Error ? err : new Error('Geocode failed');
  }
}
