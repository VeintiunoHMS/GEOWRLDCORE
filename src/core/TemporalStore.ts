/**
 * TemporalStore — 4D time slices for regional twin playback.
 */

import type { RegionalTwinLayer, TemporalSlice } from '@/types';

export class TemporalStore {
  private slices: TemporalSlice[] = [];
  private activeIndex = 0;

  buildDemoSlices(_regionName: string, days = 30): TemporalSlice[] {
    const base = new Date();
    base.setDate(base.getDate() - days);
    this.slices = Array.from({ length: days }, (_, i) => {
      const d = new Date(base);
      d.setDate(d.getDate() + i);
      const t = i / Math.max(1, days - 1);
      const wave = 0.55 + 0.45 * Math.sin(t * Math.PI * 2);
      return {
        id: `slice-${i}`,
        label: d.toISOString().slice(0, 10),
        timestamp: d.toISOString(),
        scale: clamp01(0.35 + wave * 0.65),
      };
    });
    this.activeIndex = this.slices.length - 1;
    return this.slices;
  }

  all(): TemporalSlice[] {
    return this.slices;
  }

  getActive(): TemporalSlice | null {
    return this.slices[this.activeIndex] ?? null;
  }

  setIndex(i: number): TemporalSlice | null {
    if (this.slices.length === 0) return null;
    this.activeIndex = Math.max(0, Math.min(this.slices.length - 1, i));
    return this.getActive();
  }

  index(): number {
    return this.activeIndex;
  }

  /** Apply temporal scale to layer cell heights (returns new layer ref). */
  applyToLayer(layer: RegionalTwinLayer, scale: number): RegionalTwinLayer {
    const s = clamp01(scale);
    return {
      ...layer,
      cells: layer.cells.map((c) => ({
        ...c,
        heightM: (1_500 + c.intensity * 120_000) * s,
        intensity: clamp01(c.intensity * (0.5 + s * 0.5)),
      })),
    };
  }
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}
