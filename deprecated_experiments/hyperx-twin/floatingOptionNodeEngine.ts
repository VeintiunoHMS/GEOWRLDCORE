import type { FloatingOptionNode, TwinOptionAction } from './types';

const OPTIONS: Array<{
  action: TwinOptionAction;
  label: string;
  shortLabel: string;
  angleDeg: number;
}> = [
  { action: 'mapTerrain', label: 'Map Terrain', shortLabel: 'TERR', angleDeg: -90 },
  { action: 'textureMapping', label: 'Texture Mapping', shortLabel: 'TEX', angleDeg: -18 },
  { action: 'markAreaPoints', label: 'Mark Area Points', shortLabel: 'PTS', angleDeg: 54 },
  { action: 'confirmArea', label: 'Confirm Area', shortLabel: 'CFM', angleDeg: 126 },
  { action: 'generate3D', label: 'Generate 3D', shortLabel: '3D', angleDeg: 198 },
];

const DEFAULT_RADIUS_PX = 72;

export function buildOptionNodesForTile(
  tileId: string,
  radiusPx = DEFAULT_RADIUS_PX,
): FloatingOptionNode[] {
  return OPTIONS.map((o) => ({
    id: `${tileId}-${o.action}`,
    action: o.action,
    label: o.label,
    shortLabel: o.shortLabel,
    angleDeg: o.angleDeg,
    radiusPx,
  }));
}

export function nodeScreenOffset(
  angleDeg: number,
  radiusPx: number,
): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Math.cos(rad) * radiusPx,
    y: Math.sin(rad) * radiusPx,
  };
}
