/** Optimization rules for the global polytope membrane overlay. */
export const POLYTOPE_MESH_RULES = {
  maxPolylineSegments: 580,
  maxPointCount: 700,
  layerAltitudesM: [85_000, 105_000] as const,
  maxCellSpanDeg: 12,
  verticesPerCell: 4,
  meshColorHex: '#A8ADB8',
  pointPixelSize: 1.4,
  lineWidth: 1,
} as const;

export type PolytopeMeshRules = typeof POLYTOPE_MESH_RULES;
