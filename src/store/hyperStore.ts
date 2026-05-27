import { create } from 'zustand';
import { HyperEngine } from '@/core/HyperEngine';
import { geocodeToRegionLock } from '@/engines/regionLock/resolveFromOSINT';
import { regionLockEngine, type ActiveRegionLock } from '@/engines/regionLock';
import {
  resolveLocations,
  resolvedToGeocode,
  shouldAutoLock,
} from '@/sources/locationResolver';
import type {
  LODDecision,
  LODLevel,
  LocationResolveStatus,
  OSINTPipelineStep,
  ResolvedLocation,
  TwinSceneDescription,
} from '@/types';

const engine = new HyperEngine();

interface HyperState {
  query: string;
  loading: boolean;
  error: string | null;
  pipeline: OSINTPipelineStep[];
  scene: TwinSceneDescription | null;
  regionLock: ActiveRegionLock | null;
  lodLevel: LODLevel;
  temporalIndex: number;
  imageryLabel: string;
  meshEnabled: boolean;
  locationCandidates: ResolvedLocation[];
  selectedCandidateIndex: number;
  locationStatus: LocationResolveStatus;
  resolvedLocation: ResolvedLocation | null;
  setQuery: (q: string) => void;
  submitQuery: () => Promise<void>;
  selectLocationCandidate: (index: number) => void;
  lockResolvedLocation: (location: ResolvedLocation) => void;
  grabCurrentViewLock: (location: ResolvedLocation) => void;
  setRegionLock: (lock: ActiveRegionLock | null) => void;
  setTemporalIndex: (i: number) => void;
  setLod: (d: LODDecision) => void;
  setMeshEnabled: (enabled: boolean) => void;
}

engine.subscribe((e) => {
  const { setState } = useHyperStore;
  if (e.type === 'loading') setState({ loading: e.active });
  if (e.type === 'pipeline') setState({ pipeline: e.steps, error: null });
  if (e.type === 'scene') {
    setState({
      scene: e.scene,
      imageryLabel: e.scene.imageryProvider,
      temporalIndex: engine.getTemporal().index(),
    });
  }
  if (e.type === 'error') setState({ error: e.message });
  if (e.type === 'lod') setState({ lodLevel: e.decision.level });
});

function applyLock(
  set: (p: Partial<HyperState>) => void,
  lock: ActiveRegionLock,
  resolved: ResolvedLocation,
): void {
  set({
    regionLock: lock,
    resolvedLocation: resolved,
    locationStatus: 'resolved',
    locationCandidates: [],
    loading: false,
    error: null,
    pipeline: [
      {
        id: 'geocoder',
        label: 'GEOCODER',
        status: 'ok',
        detail: lock.region.displayName,
      },
    ],
  });
}

export const useHyperStore = create<HyperState>((set, get) => ({
  query: '',
  loading: false,
  error: null,
  pipeline: [],
  scene: null,
  regionLock: null,
  lodLevel: 'globe',
  temporalIndex: 0,
  imageryLabel: '—',
  meshEnabled: true,
  locationCandidates: [],
  selectedCandidateIndex: 0,
  locationStatus: 'idle',
  resolvedLocation: null,

  setQuery: (q) => set({ query: q }),

  setRegionLock: (lock) => set({ regionLock: lock }),

  setMeshEnabled: (enabled) => set({ meshEnabled: enabled }),

  lockResolvedLocation: (location) => {
    const region = geocodeToRegionLock(resolvedToGeocode(location));
    const lock = regionLockEngine.lockFromDefinition(region);
    applyLock(set, lock, location);
  },

  grabCurrentViewLock: (location) => {
    get().lockResolvedLocation(location);
  },

  selectLocationCandidate: (index) => {
    const candidates = get().locationCandidates;
    const pick = candidates[index];
    if (!pick) return;
    set({ selectedCandidateIndex: index });
    get().lockResolvedLocation(pick);
  },

  submitQuery: async () => {
    const q = get().query.trim();
    if (!q) return;

    set({
      loading: true,
      error: null,
      locationStatus: 'idle',
      locationCandidates: [],
      resolvedLocation: null,
      pipeline: [{ id: 'geocoder', label: 'GEOCODER', status: 'running' }],
    });

    try {
      const candidates = await resolveLocations(q);

      if (candidates.length === 0) {
        set({
          loading: false,
          error: 'No region found for that query',
          locationStatus: 'unresolved',
          pipeline: [
            { id: 'geocoder', label: 'GEOCODER', status: 'error', detail: 'No results' },
          ],
        });
        return;
      }

      if (shouldAutoLock(candidates)) {
        get().lockResolvedLocation(candidates[0]!);
        return;
      }

      const needsPick =
        candidates.length > 1 || candidates[0]!.confidence === 'low';

      if (needsPick) {
        set({
          loading: false,
          locationCandidates: candidates,
          selectedCandidateIndex: 0,
          locationStatus: 'awaiting_selection',
          resolvedLocation: candidates[0] ?? null,
          pipeline: [
            {
              id: 'geocoder',
              label: 'GEOCODER',
              status: 'ok',
              detail: `${candidates.length} matches — select one`,
            },
          ],
        });
        return;
      }

      get().lockResolvedLocation(candidates[0]!);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Region lock failed';
      set({
        loading: false,
        error: message,
        locationStatus: 'unresolved',
        pipeline: [{ id: 'geocoder', label: 'GEOCODER', status: 'error', detail: message }],
      });
    }
  },

  setTemporalIndex: (i) => {
    engine.setTemporalIndex(i);
    set({ temporalIndex: i });
  },

  setLod: (d) => set({ lodLevel: d.level }),
}));

export function getHyperEngine(): HyperEngine {
  return engine;
}
