/**
 * GeoOSINTCollector — geo-only OSINT pipeline (no flights/ships/news).
 */

import { geocodeRegion } from '@/sources/geocoder';
import { resolveImageryProvider } from '@/sources/imagery';
import { resolveTerrainProvider } from '@/sources/terrain';
import { sampleElevationGrid, ELEVATION_GRID_STUB } from '@/sources/elevationGrid';
import type { GeoOSINTBundle, OSINTPipelineStep } from '@/types';

function step(
  id: OSINTPipelineStep['id'],
  label: string,
  status: OSINTPipelineStep['status'],
  detail?: string,
): OSINTPipelineStep {
  return { id, label, status, detail };
}

export class GeoOSINTCollector {
  async collect(regionQuery: string): Promise<GeoOSINTBundle> {
    const pipeline: OSINTPipelineStep[] = [
      step('geocoder', 'GEOCODER', 'running'),
      step('satellite', 'SATELLITE', 'pending'),
      step('terrain', 'TERRAIN', 'pending'),
      step('elevation', 'ELEVATION', 'pending'),
      step('sentinel', 'SENTINEL', 'stub', 'Needs Copernicus API — v1 stub'),
      step('usgs', 'USGS', 'stub', 'Needs VITE_USGS_API_KEY — v1 stub'),
    ];

    const geocode = await geocodeRegion(regionQuery);
    pipeline[0] = step('geocoder', 'GEOCODER', 'ok', geocode.displayName);

    pipeline[1] = step('satellite', 'SATELLITE', 'running');
    const imagery = await resolveImageryProvider();
    pipeline[1] = step('satellite', 'SATELLITE', 'ok', imagery.label);

    pipeline[2] = step('terrain', 'TERRAIN', 'running');
    const terrain = await resolveTerrainProvider();
    pipeline[2] = step('terrain', 'TERRAIN', 'ok', terrain.label);

    pipeline[3] = step(
      'elevation',
      'ELEVATION',
      ELEVATION_GRID_STUB ? 'stub' : 'ok',
      ELEVATION_GRID_STUB ? 'Demo elevation grid' : 'Live sampling',
    );

    const samples = sampleElevationGrid(geocode.bounds);

    return {
      geocode,
      samples,
      pipeline,
      imageryProvider: imagery.label,
      terrainProvider: terrain.label,
    };
  }
}
