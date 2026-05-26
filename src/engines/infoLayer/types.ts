import type { ActiveRegionLock } from '@/engines/regionLock/types';

export type InfoLayerStatus = 'LOCKED';

/** Display model for Engine 01 info layer (UI + globe labels). */
export interface InfoLayerDisplay {
  regionName: string;
  regionNameUpper: string;
  displayName: string;
  status: InfoLayerStatus;
  coordinates: {
    lat: number;
    lon: number;
    latLabel: string;
    lonLabel: string;
  };
  bbox: {
    north: number;
    south: number;
    east: number;
    west: number;
    spanLatKm: number;
    spanLonKm: number;
  };
  bboxSource: string;
  lockedAt: string;
  lockedAtLabel: string;
}

export interface InfoLayerState {
  lock: ActiveRegionLock;
  display: InfoLayerDisplay;
}
