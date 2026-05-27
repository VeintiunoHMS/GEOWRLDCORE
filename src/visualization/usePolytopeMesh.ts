import { useEffect } from 'react';
import type { Viewer } from 'cesium';
import { polytopeMeshOverlay } from './PolytopeMeshOverlay';

const PULSE_INTERVAL_MS = 100;

export function usePolytopeMesh(viewer: Viewer | null, meshEnabled: boolean): void {
  useEffect(() => {
    if (!viewer) return;

    polytopeMeshOverlay.attach(viewer);
    polytopeMeshOverlay.setEnabled(meshEnabled);

    return () => {
      polytopeMeshOverlay.destroy();
    };
  }, [viewer, meshEnabled]);

  useEffect(() => {
    if (!viewer || !meshEnabled) return;

    const t0 = performance.now() / 1000;
    const pulseTimer = setInterval(() => {
      const t = performance.now() / 1000 - t0;
      polytopeMeshOverlay.tickPulse(t);
    }, PULSE_INTERVAL_MS);

    return () => clearInterval(pulseTimer);
  }, [viewer, meshEnabled]);
}
