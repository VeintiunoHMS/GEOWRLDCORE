import type { TerrainType, TileBlock } from './types';

export const TEXTURE_BY_TERRAIN: Record<TerrainType, string> = {
  water: 'hx-water-flat',
  coast: 'hx-coast-shore',
  road: 'hx-road-gray',
  urban: 'hx-urban-grid',
  vegetation: 'hx-veg-patch',
  mixed: 'hx-mixed-blend',
  unknown: 'hx-unknown-muted',
};

export function textureForTerrain(terrain: TerrainType): string {
  return TEXTURE_BY_TERRAIN[terrain] ?? TEXTURE_BY_TERRAIN.unknown;
}

export function mapTextureForTile(tile: TileBlock): TileBlock {
  const textureStyle = textureForTerrain(tile.terrainType);
  return {
    ...tile,
    textureStyle,
    state: tile.state === 'idle' ? 'mapped' : tile.state,
    lastUpdated: new Date().toISOString(),
  };
}
