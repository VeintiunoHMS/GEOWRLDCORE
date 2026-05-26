import type { RegionBounds } from '@/types';

export type TwinObjectType =
  | 'road'
  | 'building'
  | 'open_area'
  | 'water_coast'
  | 'public_point'
  | 'unknown';

export interface TwinObject {
  id: string;
  type: TwinObjectType;
  label: string;
  lat: number;
  lng: number;
  confidence: number;
  texture: string;
  clickable: boolean;
  active: boolean;
  zoneId: string;
}

export interface TwinZone {
  id: string;
  row: number;
  col: number;
  bounds: RegionBounds;
  type: TwinObjectType;
  texture: string;
}

export interface HyperxTwinLayer {
  regionId: string;
  regionName: string;
  bounds: RegionBounds;
  spanKm: number;
  zones: TwinZone[];
  objects: TwinObject[];
  generatedAt: string;
}

export interface TwinGenerateResult {
  layer: HyperxTwinLayer | null;
  error: string | null;
}

export const MAX_TWIN_SPAN_KM = 10;
