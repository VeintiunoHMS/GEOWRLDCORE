import { create } from 'zustand';
import { HyperEngine } from '@/core/HyperEngine';
import {
  generateTwinForLock,
  twinState,
  type HyperxTwinLayer,
} from '@/engines/hyperxTwinGenerator';
import { regionLockEngine, type ActiveRegionLock } from '@/engines/regionLock';
import type {
  LODDecision,
  LODLevel,
  OSINTPipelineStep,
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
  hyperxTwin: HyperxTwinLayer | null;
  twinError: string | null;
  activeTwinObjectId: string | null;
  lodLevel: LODLevel;
  temporalIndex: number;
  imageryLabel: string;
  setQuery: (q: string) => void;
  submitQuery: () => Promise<void>;
  setRegionLock: (lock: ActiveRegionLock | null) => void;
  setActiveTwinObject: (id: string | null) => void;
  setTemporalIndex: (i: number) => void;
  setLod: (d: LODDecision) => void;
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

export const useHyperStore = create<HyperState>((set, get) => ({
  query: '',
  loading: false,
  error: null,
  pipeline: [],
  scene: null,
  regionLock: null,
  hyperxTwin: null,
  twinError: null,
  activeTwinObjectId: null,
  lodLevel: 'globe',
  temporalIndex: 0,
  imageryLabel: '—',

  setQuery: (q) => set({ query: q }),

  setRegionLock: (lock) => set({ regionLock: lock }),

  setActiveTwinObject: (id) => {
    twinState.setActiveObjectId(id);
    set({ activeTwinObjectId: id });
  },

  submitQuery: async () => {
    const q = get().query.trim();
    if (!q) return;
    set({
      loading: true,
      error: null,
      pipeline: [{ id: 'geocoder', label: 'GEOCODER', status: 'running' }],
    });

    try {
      const lock = await regionLockEngine.searchAndLock(q);
      if (!lock) {
        set({
          loading: false,
          error: 'No region found for that query',
          pipeline: [{ id: 'geocoder', label: 'GEOCODER', status: 'error', detail: 'No results' }],
        });
        return;
      }
      const twinResult = generateTwinForLock(lock);
      twinState.setLayer(twinResult.layer);

      set({
        regionLock: lock,
        hyperxTwin: twinResult.layer,
        twinError: twinResult.error,
        activeTwinObjectId: null,
        loading: false,
        error: null,
        pipeline: [
          {
            id: 'geocoder',
            label: 'GEOCODER',
            status: 'ok',
            detail: lock.region.displayName,
          },
          {
            id: 'elevation',
            label: 'HYPERX TWIN',
            status: twinResult.layer ? 'ok' : 'stub',
            detail: twinResult.layer
              ? `${twinResult.layer.objects.length} mapped points`
              : twinResult.error ?? 'Not generated',
          },
        ],
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Region lock failed';
      set({
        loading: false,
        error: message,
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
