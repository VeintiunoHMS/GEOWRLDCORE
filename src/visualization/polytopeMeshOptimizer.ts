import { POLYTOPE_MESH_RULES, type PolytopeMeshRules } from './polytopeMeshConfig';

export interface OptimizedGrid {
  cols: number;
  rows: number;
  cellSpanDeg: number;
  layerCount: number;
}

export interface MeshBudgetReport {
  cols: number;
  rows: number;
  cellSpanDeg: number;
  layerCount: number;
  estimatedSegments: number;
  estimatedPoints: number;
  withinBudget: boolean;
}

export function estimateSegmentCount(
  cols: number,
  rows: number,
  layerCount: number,
): number {
  const horizontalPerShell = (rows + 1) * cols + (cols + 1) * rows;
  const horizontal = horizontalPerShell * layerCount;
  const vertical = (rows + 1) * (cols + 1) * Math.max(0, layerCount - 1);
  return horizontal + vertical;
}

export function estimatePointCount(
  cols: number,
  rows: number,
  layerCount: number,
): number {
  return (rows + 1) * (cols + 1) * layerCount;
}

export function computeGridDimensions(
  cellSpanDeg: number,
): { cols: number; rows: number } {
  const cols = Math.max(4, Math.ceil(360 / cellSpanDeg));
  const rows = Math.max(2, Math.ceil(180 / cellSpanDeg));
  return { cols, rows };
}

export function coarsenUntilWithinBudget(
  rules: PolytopeMeshRules = POLYTOPE_MESH_RULES,
): OptimizedGrid {
  const layerCount = rules.layerAltitudesM.length;
  let cellSpanDeg = rules.maxCellSpanDeg;

  for (let attempt = 0; attempt < 24; attempt++) {
    const { cols, rows } = computeGridDimensions(cellSpanDeg);
    const segments = estimateSegmentCount(cols, rows, layerCount);
    const points = estimatePointCount(cols, rows, layerCount);

    if (
      segments <= rules.maxPolylineSegments &&
      points <= rules.maxPointCount
    ) {
      return { cols, rows, cellSpanDeg, layerCount };
    }

    cellSpanDeg += 4;
  }

  const { cols, rows } = computeGridDimensions(cellSpanDeg);
  return { cols, rows, cellSpanDeg, layerCount };
}

export function buildBudgetReport(grid: OptimizedGrid): MeshBudgetReport {
  const segments = estimateSegmentCount(grid.cols, grid.rows, grid.layerCount);
  const points = estimatePointCount(grid.cols, grid.rows, grid.layerCount);
  return {
    cols: grid.cols,
    rows: grid.rows,
    cellSpanDeg: grid.cellSpanDeg,
    layerCount: grid.layerCount,
    estimatedSegments: segments,
    estimatedPoints: points,
    withinBudget:
      segments <= POLYTOPE_MESH_RULES.maxPolylineSegments &&
      points <= POLYTOPE_MESH_RULES.maxPointCount,
  };
}
