/** HYPERengineX — core types (geo OSINT only, no flight/ship intel). */

export type LODLevel = 'globe' | 'region' | 'detail';

export interface CameraState {
  altitudeM: number;
  lat: number;
  lon: number;
}

export interface LODDecision {
  level: LODLevel;
  regionKey: string | null;
  showRegionalTwin: boolean;
  showGlobeImagery: boolean;
}

export interface RegionBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface GeocodeResult {
  name: string;
  displayName: string;
  center: { lat: number; lon: number };
  bounds: RegionBounds;
  bboxSource: 'nominatim' | 'fallback';
}

export type LocationConfidence = 'high' | 'med' | 'low';

export type LocationSource = 'nominatim' | 'fallback' | 'coordinates' | 'current_view';

export type LocationType =
  | 'city'
  | 'district'
  | 'region'
  | 'landmark'
  | 'coordinates'
  | 'unknown';

export interface ResolvedLocation {
  name: string;
  displayName: string;
  lat: number;
  lng: number;
  bounds: RegionBounds;
  confidence: LocationConfidence;
  source: LocationSource;
  type: LocationType;
}

export type LocationResolveStatus = 'idle' | 'resolved' | 'awaiting_selection' | 'unresolved';

export interface ParsedQuery {
  raw: string;
  regionName: string;
  zoomHint: 'globe' | 'region' | 'detail';
}

export type OSINTSourceId =
  | 'geocoder'
  | 'satellite'
  | 'terrain'
  | 'elevation'
  | 'sentinel'
  | 'usgs';

export type OSINTStatus = 'pending' | 'running' | 'ok' | 'stub' | 'error';

export interface OSINTPipelineStep {
  id: OSINTSourceId;
  label: string;
  status: OSINTStatus;
  detail?: string;
}

export interface GeoSample {
  lat: number;
  lon: number;
  elevationM?: number;
  intensity: number;
}

export interface RegionalGridCell {
  row: number;
  col: number;
  lat: number;
  lon: number;
  intensity: number;
  heightM: number;
}

export interface RegionalTwinLayer {
  key: string;
  name: string;
  bounds: RegionBounds;
  cells: RegionalGridCell[];
  cellSizeDeg: number;
  generatedAt: string;
}

export interface TemporalSlice {
  id: string;
  label: string;
  timestamp: string;
  /** Per-cell intensity multiplier 0–1 for 4D playback. */
  scale: number;
}

export interface TwinSceneDescription {
  region: GeocodeResult;
  layer: RegionalTwinLayer;
  temporalSlices: TemporalSlice[];
  imageryProvider: string;
  terrainProvider: string;
}

export interface GeoOSINTBundle {
  geocode: GeocodeResult;
  samples: GeoSample[];
  pipeline: OSINTPipelineStep[];
  imageryProvider: string;
  terrainProvider: string;
}
