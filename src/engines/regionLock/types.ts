import type { RegionBounds } from '@/types';

export interface RegionLockDefinition {
  id: string;
  name: string;
  displayName: string;
  center: { lat: number; lon: number };
  bounds: RegionBounds;
  bboxSource: 'nominatim' | 'fallback';
}

/** Active region lock state (Engine 01). */
export interface ActiveRegionLock {
  region: RegionLockDefinition;
  lockedAt: string;
  status: 'active';
}
