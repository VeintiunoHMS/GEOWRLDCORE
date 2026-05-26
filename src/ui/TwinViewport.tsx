import { useEffect, useRef } from 'react';
import { CesiumBridge } from '@/render/CesiumBridge';
import { infoLayerEngine } from '@/engines/infoLayer';
import { regionLockEngine } from '@/engines/regionLock';
import { getHyperEngine, useHyperStore } from '@/store/hyperStore';

const bridge = new CesiumBridge();

export function getCesiumBridge(): CesiumBridge {
  return bridge;
}

export function TwinViewport() {
  const containerRef = useRef<HTMLDivElement>(null);
  const scene = useHyperStore((s) => s.scene);
  const regionLock = useHyperStore((s) => s.regionLock);
  const lodLevel = useHyperStore((s) => s.lodLevel);
  const setLod = useHyperStore((s) => s.setLod);
  const temporalIndex = useHyperStore((s) => s.temporalIndex);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let removeCam: (() => void) | undefined;
    let ro: ResizeObserver | undefined;
    let cancelled = false;

    void bridge.init(el).then(() => {
      if (cancelled) return;
      removeCam = bridge.trackCamera((alt, lat, lon) => {
        const decision = getHyperEngine().updateLOD({
          altitudeM: alt,
          lat,
          lon,
        });
        bridge.applyLOD(decision);
        setLod(decision);
        const current = getHyperEngine().getScene();
        if (decision.showRegionalTwin && current?.layer) {
          bridge.setRegionalTwinLayer(current.layer);
        } else if (!decision.showRegionalTwin) {
          bridge.clearRegionalTwin();
        }
      });
      ro = new ResizeObserver(() => bridge.resize());
      ro.observe(el);
    });

    return () => {
      cancelled = true;
      removeCam?.();
      ro?.disconnect();
    };
  }, [setLod]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (!regionLock) {
      infoLayerEngine.clearFromGlobe(bridge);
      return;
    }

    void bridge.init(el).then(() => {
      regionLockEngine.applyToGlobe(bridge);
      infoLayerEngine.applyToGlobe(bridge, regionLock);
    });
  }, [regionLock]);

  useEffect(() => {
    if (!scene) return;
    bridge.flyToRegion(scene.region);
    bridge.drawRegionBoundary(scene.region);
    bridge.setRegionalTwinLayer(scene.layer);
    const decision = getHyperEngine().updateLOD({
      altitudeM: 450_000,
      lat: scene.region.center.lat,
      lon: scene.region.center.lon,
    });
    bridge.applyLOD(decision);
    setLod(decision);
  }, [scene, setLod]);

  useEffect(() => {
    if (!scene) return;
    const scaled = getHyperEngine().setTemporalIndex(temporalIndex);
    if (scaled) bridge.setRegionalTwinLayer(scaled);
  }, [temporalIndex, scene]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      <div ref={containerRef} className="absolute inset-0" />
      <div className="hyper-scanline pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute bottom-3 right-3 rounded border border-hyper-border/60 bg-hyper-panel/70 px-2 py-1 font-mono text-[10px] text-hyper-cyan/90">
        LOD · {lodLevel.toUpperCase()}
      </div>
    </div>
  );
}
