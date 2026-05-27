import type { TwinGenerationState } from './types';
import { flattenManualPoints } from './manualAreaPointEngine';

export function buildExportPayload(state: TwinGenerationState): TwinGenerationState {
  return {
    ...state,
    manualPoints: flattenManualPoints(state.tiles),
    exportVersion: '0.2.0',
  };
}

export function exportTwinStateJson(state: TwinGenerationState): string {
  const payload = buildExportPayload(state);
  return JSON.stringify(payload, null, 2);
}

export function downloadTwinState(state: TwinGenerationState): void {
  const json = exportTwinStateJson(state);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hyperx-twin-${state.regionId}-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
