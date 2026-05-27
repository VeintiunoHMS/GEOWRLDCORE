import type { RegionBounds } from '@/types';

export const HYPERX_TILE_PICK_PROP = 'hyperxTileId';
export const TWIN_V2_EXPORT_VERSION = '0.2.0';
export const MAX_TILE_COUNT = 100;

export type TerrainType =
  | 'water'
  | 'coast'
  | 'road'
  | 'urban'
  | 'vegetation'
  | 'mixed'
  | 'unknown';

export type TileSource = 'geocoder' | 'satellite' | 'manual' | 'rule-based';

export type TileState =
  | 'idle'
  | 'hovered'
  | 'selected'
  | 'mapping'
  | 'mapped'
  | 'confirmed'
  | 'preloading'
  | 'ready3D'
  | 'generated3D';

export type GenerationStatus =
  | 'idle'
  | 'preloading'
  | 'ready'
  | 'generating'
  | 'complete';

export type TwinOptionAction =
  | 'mapTerrain'
  | 'textureMapping'
  | 'markAreaPoints'
  | 'confirmArea'
  | 'generate3D';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface TilePreloadStatus {
  phase: 'pending' | 'building' | 'complete' | 'error';
  percent: number;
  startedAt?: string;
  completedAt?: string;
  extrusionHeightM?: number;
}

export interface TileBlock {
  id: string;
  regionId: string;
  row: number;
  col: number;
  boundaryPolygon: GeoPoint[];
  bounds: RegionBounds;
  centerLat: number;
  centerLng: number;
  areaSqKm: 1;
  terrainType: TerrainType;
  textureStyle: string;
  confidenceScore: number;
  source: TileSource;
  state: TileState;
  manualPoints: ManualPoint[];
  preloadStatus: TilePreloadStatus;
  lastUpdated: string;
}

export interface ManualPoint {
  id: string;
  tileId: string;
  lat: number;
  lng: number;
  label: string;
  pointType: string;
  notes: string;
  createdAt: string;
}

export interface TwinGenerationState {
  regionId: string;
  tiles: TileBlock[];
  selectedTileId: string | null;
  hoveredTileId: string | null;
  selectedTiles: string[];
  mappedTiles: string[];
  confirmedArea: string[];
  terrainMap: Record<string, TerrainType>;
  textureMap: Record<string, string>;
  manualPoints: ManualPoint[];
  preloadProgress: number;
  generationStatus: GenerationStatus;
  twinRevealed: boolean;
  manualPointMode: boolean;
  exportVersion: typeof TWIN_V2_EXPORT_VERSION;
}

export interface FloatingOptionNode {
  id: string;
  action: TwinOptionAction;
  label: string;
  shortLabel: string;
  angleDeg: number;
  radiusPx: number;
}

export interface TileMeshDescriptor {
  tileId: string;
  extrusionHeightM: number;
  terrainType: TerrainType;
  textureStyle: string;
}
