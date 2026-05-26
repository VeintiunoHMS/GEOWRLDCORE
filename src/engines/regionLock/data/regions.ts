import type { RegionLockDefinition } from '../types';

/** Hardcoded MVP — Kutch, Gujarat, India (approximate bbox). */
export const KUTCH_REGION: RegionLockDefinition = {
  id: 'kutch',
  name: 'Kutch',
  displayName: 'Kutch, Gujarat, India',
  center: { lat: 23.7337, lon: 69.8597 },
  bounds: {
    north: 24.75,
    south: 22.75,
    east: 71.95,
    west: 68.1,
  },
  bboxSource: 'fallback',
};

const REGISTRY: Record<string, RegionLockDefinition> = {
  kutch: KUTCH_REGION,
};

export function getRegionById(id: string): RegionLockDefinition | undefined {
  return REGISTRY[id];
}

export function listLockableRegions(): RegionLockDefinition[] {
  return Object.values(REGISTRY);
}
