/**
 * LocationResolver — multi-candidate geocode with confidence scoring.
 */

import type {
  LocationConfidence,
  LocationSource,
  LocationType,
  RegionBounds,
  ResolvedLocation,
} from '@/types';

const NOMINATIM =
  import.meta.env.DEV ? '/nominatim/search' : 'https://nominatim.openstreetmap.org/search';

const FALLBACK_REGIONS: Record<
  string,
  { name: string; displayName: string; center: { lat: number; lon: number }; bounds: RegionBounds }
> = {
  kutch: {
    name: 'Kutch',
    displayName: 'Kutch, Gujarat, India',
    center: { lat: 23.7337, lon: 69.8597 },
    bounds: { west: 68.1, south: 22.75, east: 71.95, north: 24.75 },
  },
  gandhidham: {
    name: 'Gandhidham',
    displayName: 'Gandhidham, Kutch, Gujarat, India',
    center: { lat: 23.075, lon: 70.1337 },
    bounds: { west: 69.95, south: 22.95, east: 70.32, north: 23.2 },
  },
  'juhu beach': {
    name: 'Juhu Beach',
    displayName: 'Juhu Beach, Mumbai, Maharashtra, India',
    center: { lat: 19.0988, lon: 72.8267 },
    bounds: { west: 72.805, south: 19.075, east: 72.848, north: 19.118 },
  },
  juhu: {
    name: 'Juhu Beach',
    displayName: 'Juhu Beach, Mumbai, Maharashtra, India',
    center: { lat: 19.0988, lon: 72.8267 },
    bounds: { west: 72.805, south: 19.075, east: 72.848, north: 19.118 },
  },
};

function normalizeKey(name: string): string {
  return name.trim().toLowerCase().replace(/^\[|\]$/g, '');
}

function parseBbox(bbox: string[]): RegionBounds {
  const [south, north, west, east] = bbox.map(Number);
  return { west, south, east, north };
}

function inferType(
  nominatimClass?: string,
  nominatimType?: string,
): LocationType {
  const c = (nominatimClass ?? '').toLowerCase();
  const t = (nominatimType ?? '').toLowerCase();
  if (c === 'boundary' && (t === 'administrative' || t === 'political')) return 'region';
  if (t === 'city' || t === 'town' || t === 'village') return 'city';
  if (t === 'suburb' || t === 'neighbourhood' || t === 'district') return 'district';
  if (
    t === 'beach' ||
    t === 'peak' ||
    t === 'monument' ||
    t === 'attraction' ||
    c === 'tourism'
  ) {
    return 'landmark';
  }
  return 'unknown';
}

function scoreNominatimHit(
  query: string,
  hit: { display_name: string; boundingbox?: string[]; class?: string; type?: string },
): LocationConfidence {
  const hasBbox = Boolean(hit.boundingbox && hit.boundingbox.length >= 4);
  const q = normalizeKey(query);
  const dn = hit.display_name.toLowerCase();
  const nameMatch = dn.includes(q) || q.split(/\s+/).every((w) => w.length > 2 && dn.includes(w));

  if (hasBbox && nameMatch) return 'high';
  if (hasBbox) return 'med';
  if (nameMatch) return 'med';
  return 'low';
}

/** Parse decimal or simple "lat, lng" / "lat lng" coordinates. */
export function parseCoordinates(query: string): ResolvedLocation | null {
  const trimmed = query.trim().replace(/^\[|\]$/g, '');
  const comma = trimmed.match(/^(-?\d+\.?\d*)\s*[,;\s]\s*(-?\d+\.?\d*)$/);
  if (comma) {
    const lat = Number(comma[1]);
    const lng = Number(comma[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      const pad = 0.15;
      return {
        name: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        displayName: `Coordinates ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        lat,
        lng,
        bounds: {
          west: lng - pad,
          east: lng + pad,
          south: lat - pad,
          north: lat + pad,
        },
        confidence: 'high',
        source: 'coordinates',
        type: 'coordinates',
      };
    }
  }
  return null;
}

function findFallbackCandidates(query: string): ResolvedLocation[] {
  const key = normalizeKey(query);
  const results: ResolvedLocation[] = [];
  for (const [id, region] of Object.entries(FALLBACK_REGIONS)) {
    if (key.includes(id) || id.includes(key)) {
      const confidence: LocationConfidence =
        key === id || key.includes(id) ? 'med' : 'low';
      results.push({
        name: query.replace(/^\[|\]$/g, '').trim() || region.name,
        displayName: region.displayName,
        lat: region.center.lat,
        lng: region.center.lon,
        bounds: { ...region.bounds },
        confidence,
        source: 'fallback',
        type: key.includes('beach') ? 'landmark' : 'region',
      });
    }
  }
  return results;
}

export function resolvedToGeocode(r: ResolvedLocation): import('@/types').GeocodeResult {
  return {
    name: r.name,
    displayName: r.displayName,
    center: { lat: r.lat, lon: r.lng },
    bounds: r.bounds,
    bboxSource: r.source === 'nominatim' ? 'nominatim' : 'fallback',
  };
}

export async function resolveLocations(query: string): Promise<ResolvedLocation[]> {
  const q = query.trim().replace(/^\[|\]$/g, '');
  if (!q) return [];

  const coord = parseCoordinates(q);
  if (coord) return [coord];

  const fallbackHits = findFallbackCandidates(q);
  if (fallbackHits.length === 1 && fallbackHits[0]!.confidence === 'med') {
    return fallbackHits;
  }

  const params = new URLSearchParams({
    q,
    format: 'json',
    limit: '5',
    addressdetails: '1',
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
      class?: string;
      type?: string;
    }>;

    if (data.length === 0) {
      return fallbackHits.length > 0 ? fallbackHits : [];
    }

    const nominatimResults: ResolvedLocation[] = data.map((hit) => {
      const lat = Number(hit.lat);
      const lng = Number(hit.lon);
      let bounds: RegionBounds;
      if (hit.boundingbox && hit.boundingbox.length >= 4) {
        bounds = parseBbox(hit.boundingbox);
      } else {
        const pad = 0.25;
        bounds = {
          west: lng - pad,
          east: lng + pad,
          south: lat - pad,
          north: lat + pad,
        };
      }
      return {
        name: q,
        displayName: hit.display_name,
        lat,
        lng,
        bounds,
        confidence: scoreNominatimHit(q, hit),
        source: 'nominatim' as LocationSource,
        type: inferType(hit.class, hit.type),
      };
    });

    nominatimResults.sort((a, b) => {
      const order = { high: 0, med: 1, low: 2 };
      return order[a.confidence] - order[b.confidence];
    });

    if (nominatimResults.length > 0) return nominatimResults;
    return fallbackHits;
  } catch {
    return fallbackHits.length > 0 ? fallbackHits : [];
  }
}

/** Whether the top candidate can auto-lock without user picking. */
export function shouldAutoLock(candidates: ResolvedLocation[]): boolean {
  if (candidates.length === 0) return false;
  if (candidates.length > 1) return false;
  const top = candidates[0]!;
  return top.confidence === 'high';
}
