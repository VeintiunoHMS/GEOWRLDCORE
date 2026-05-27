import { Cartesian3, type Viewer } from 'cesium';
import { POLYTOPE_MESH_RULES, type PolytopeMeshRules } from './polytopeMeshConfig';
import {
  buildBudgetReport,
  coarsenUntilWithinBudget,
  type OptimizedGrid,
} from './polytopeMeshOptimizer';

export interface MeshNode {
  position: Cartesian3;
  layer: number;
  row: number;
  col: number;
}

export interface PolytopeMeshData {
  nodes: MeshNode[];
  segments: Cartesian3[][];
  layerCount: number;
  gridCols: number;
  gridRows: number;
  cellSpanDeg: number;
}

function latLngToCartesian(
  viewer: Viewer,
  latDeg: number,
  lngDeg: number,
  altitudeM: number,
): Cartesian3 {
  const lat = (latDeg * Math.PI) / 180;
  const lng = (lngDeg * Math.PI) / 180;
  return Cartesian3.fromRadians(lng, lat, altitudeM, viewer.scene.globe.ellipsoid);
}

function nodeKey(layer: number, row: number, col: number): string {
  return `${layer},${row},${col}`;
}

function buildNodeLattice(
  viewer: Viewer,
  grid: OptimizedGrid,
  rules: PolytopeMeshRules,
): { nodes: MeshNode[]; index: Map<string, number> } {
  const nodes: MeshNode[] = [];
  const index = new Map<string, number>();
  const { cols, rows } = grid;

  for (let layer = 0; layer < grid.layerCount; layer++) {
    const alt = rules.layerAltitudesM[layer] ?? rules.layerAltitudesM[0]!;
    for (let row = 0; row <= rows; row++) {
      const lat = 90 - (180 * row) / rows;
      for (let col = 0; col <= cols; col++) {
        const lng = -180 + (360 * col) / cols;
        const key = nodeKey(layer, row, col);
        index.set(key, nodes.length);
        nodes.push({
          position: latLngToCartesian(viewer, lat, lng, alt),
          layer,
          row,
          col,
        });
      }
    }
  }

  return { nodes, index };
}

function addSegment(
  segments: Cartesian3[][],
  a: Cartesian3,
  b: Cartesian3,
  max: number,
): void {
  if (segments.length >= max) return;
  segments.push([a, b]);
}

function buildHorizontalSegments(
  nodes: MeshNode[],
  index: Map<string, number>,
  grid: OptimizedGrid,
  maxSegments: number,
): Cartesian3[][] {
  const segments: Cartesian3[][] = [];
  const { cols, rows, layerCount } = grid;

  for (let layer = 0; layer < layerCount; layer++) {
    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col < cols; col++) {
        const a = nodes[index.get(nodeKey(layer, row, col))!]!;
        const b = nodes[index.get(nodeKey(layer, row, col + 1))!]!;
        addSegment(segments, a.position, b.position, maxSegments);
      }
    }
    for (let col = 0; col <= cols; col++) {
      for (let row = 0; row < rows; row++) {
        const a = nodes[index.get(nodeKey(layer, row, col))!]!;
        const b = nodes[index.get(nodeKey(layer, row + 1, col))!]!;
        addSegment(segments, a.position, b.position, maxSegments);
      }
    }
  }

  return segments;
}

function buildVerticalSegments(
  nodes: MeshNode[],
  index: Map<string, number>,
  grid: OptimizedGrid,
  maxSegments: number,
  existing: Cartesian3[][],
): Cartesian3[][] {
  const segments = existing;
  const { cols, rows, layerCount } = grid;

  for (let layer = 0; layer < layerCount - 1; layer++) {
    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col <= cols; col++) {
        const a = nodes[index.get(nodeKey(layer, row, col))!]!;
        const b = nodes[index.get(nodeKey(layer + 1, row, col))!]!;
        addSegment(segments, a.position, b.position, maxSegments);
      }
    }
  }

  return segments;
}

export function buildPolytopeMesh(
  viewer: Viewer,
  rules: PolytopeMeshRules = POLYTOPE_MESH_RULES,
): PolytopeMeshData {
  const grid = coarsenUntilWithinBudget(rules);
  const report = buildBudgetReport(grid);

  if (import.meta.env.DEV) {
    console.debug('[PolytopeMesh] budget', report);
  }

  const { nodes, index } = buildNodeLattice(viewer, grid, rules);
  const cappedNodes = nodes.slice(0, rules.maxPointCount);

  let segments = buildHorizontalSegments(nodes, index, grid, rules.maxPolylineSegments);
  segments = buildVerticalSegments(
    nodes,
    index,
    grid,
    rules.maxPolylineSegments,
    segments,
  );

  return {
    nodes: cappedNodes,
    segments: segments.slice(0, rules.maxPolylineSegments),
    layerCount: grid.layerCount,
    gridCols: grid.cols,
    gridRows: grid.rows,
    cellSpanDeg: grid.cellSpanDeg,
  };
}
