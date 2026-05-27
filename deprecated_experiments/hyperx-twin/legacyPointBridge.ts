import type { TwinObject } from '@/engines/hyperxTwinGenerator';
import { nearestTileId } from './geoUtils';
import { createManualPoint } from './manualAreaPointEngine';
import type { ManualPoint, TileBlock } from './types';

export function attachLegacyTwinPoints(
  tiles: TileBlock[],
  objects: TwinObject[],
): TileBlock[] {
  if (objects.length === 0) return tiles;

  const next = tiles.map((t) => ({ ...t, manualPoints: [...t.manualPoints] }));

  for (const obj of objects) {
    const tileId = nearestTileId(obj.lat, obj.lng, next);
    if (!tileId) continue;

    const point: ManualPoint = createManualPoint(tileId, obj.lat, obj.lng, {
      label: obj.label,
      pointType: 'intel',
      notes: `legacy:${obj.type}:${obj.zoneId}`,
    });

    const idx = next.findIndex((t) => t.id === tileId);
    if (idx >= 0) {
      next[idx] = {
        ...next[idx]!,
        manualPoints: [...next[idx]!.manualPoints, point],
      };
    }
  }

  return next;
}
