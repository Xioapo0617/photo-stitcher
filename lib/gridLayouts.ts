import { GridCell, GridLayout } from '@/types/collage';

function makeGridCells(cols: number, rows: number, count: number): GridCell[] {
  const cells: GridCell[] = [];
  const w = 1 / cols;
  const h = 1 / rows;
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    cells.push({
      x: c * w,
      y: r * h,
      w,
      h,
      photoOffset: i,
    });
  }
  return cells;
}

function toPreview(cells: GridCell[]): Array<{ x: number; y: number; w: number; h: number }> {
  return cells.map(({ x, y, w, h }) => ({ x, y, w, h }));
}

export const ALL_GRID_LAYOUTS: GridLayout[] = [
  // 1 photo
  {
    id: '1-single',
    name: '單張海報',
    photoCount: 1,
    splitCount: 1,
    cellsPerCanvas: [{ x: 0, y: 0, w: 1, h: 1, photoOffset: 0 }],
    previewRects: [[{ x: 0, y: 0, w: 1, h: 1 }]],
  },

  // 2 photos
  {
    id: '2-lr',
    name: '左右兩格',
    photoCount: 2,
    splitCount: 1,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 0.5, h: 1, photoOffset: 0 },
      { x: 0.5, y: 0, w: 0.5, h: 1, photoOffset: 1 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 0.5, h: 1 },
        { x: 0.5, y: 0, w: 0.5, h: 1 },
      ],
    ],
  },
  {
    id: '2-tb',
    name: '上下兩格',
    photoCount: 2,
    splitCount: 1,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 1, h: 0.5, photoOffset: 0 },
      { x: 0, y: 0.5, w: 1, h: 0.5, photoOffset: 1 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 1, h: 0.5 },
        { x: 0, y: 0.5, w: 1, h: 0.5 },
      ],
    ],
  },
  {
    id: '2-asym',
    name: '左大右小',
    photoCount: 2,
    splitCount: 1,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 0.65, h: 1, photoOffset: 0 },
      { x: 0.65, y: 0, w: 0.35, h: 1, photoOffset: 1 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 0.65, h: 1 },
        { x: 0.65, y: 0, w: 0.35, h: 1 },
      ],
    ],
  },

  // 3 photos
  {
    id: '3-l1r2',
    name: '左一右二',
    photoCount: 3,
    splitCount: 1,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 0.5, h: 1, photoOffset: 0 },
      { x: 0.5, y: 0, w: 0.5, h: 0.5, photoOffset: 1 },
      { x: 0.5, y: 0.5, w: 0.5, h: 0.5, photoOffset: 2 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 0.5, h: 1 },
        { x: 0.5, y: 0, w: 0.5, h: 0.5 },
        { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
      ],
    ],
  },
  {
    id: '3-t1b2',
    name: '上一下二',
    photoCount: 3,
    splitCount: 1,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 1, h: 0.5, photoOffset: 0 },
      { x: 0, y: 0.5, w: 0.5, h: 0.5, photoOffset: 1 },
      { x: 0.5, y: 0.5, w: 0.5, h: 0.5, photoOffset: 2 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 1, h: 0.5 },
        { x: 0, y: 0.5, w: 0.5, h: 0.5 },
        { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
      ],
    ],
  },
  {
    id: '3-cols',
    name: '三欄並排',
    photoCount: 3,
    splitCount: 1,
    cellsPerCanvas: makeGridCells(3, 1, 3),
    previewRects: [toPreview(makeGridCells(3, 1, 3))],
  },
  {
    id: '3-rows',
    name: '三列疊放',
    photoCount: 3,
    splitCount: 1,
    cellsPerCanvas: makeGridCells(1, 3, 3),
    previewRects: [toPreview(makeGridCells(1, 3, 3))],
  },

  // 4 photos (including 2-page split modes!)
  {
    id: '4-2x2',
    name: '2×2 四宮格',
    photoCount: 4,
    splitCount: 1,
    cellsPerCanvas: makeGridCells(2, 2, 4),
    previewRects: [toPreview(makeGridCells(2, 2, 4))],
  },
  {
    id: '4-split-lr',
    name: '拆為2張(左右)',
    photoCount: 4,
    splitCount: 2,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 0.5, h: 1, photoOffset: 0 },
      { x: 0.5, y: 0, w: 0.5, h: 1, photoOffset: 1 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 0.5, h: 1 },
        { x: 0.5, y: 0, w: 0.5, h: 1 },
      ],
      [
        { x: 0, y: 0, w: 0.5, h: 1 },
        { x: 0.5, y: 0, w: 0.5, h: 1 },
      ],
    ],
  },
  {
    id: '4-split-tb',
    name: '拆為2張(上下)',
    photoCount: 4,
    splitCount: 2,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 1, h: 0.5, photoOffset: 0 },
      { x: 0, y: 0.5, w: 1, h: 0.5, photoOffset: 1 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 1, h: 0.5 },
        { x: 0, y: 0.5, w: 1, h: 0.5 },
      ],
      [
        { x: 0, y: 0, w: 1, h: 0.5 },
        { x: 0, y: 0.5, w: 1, h: 0.5 },
      ],
    ],
  },
  {
    id: '4-l1r3',
    name: '左一右三',
    photoCount: 4,
    splitCount: 1,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 0.55, h: 1, photoOffset: 0 },
      { x: 0.55, y: 0, w: 0.45, h: 1 / 3, photoOffset: 1 },
      { x: 0.55, y: 1 / 3, w: 0.45, h: 1 / 3, photoOffset: 2 },
      { x: 0.55, y: 2 / 3, w: 0.45, h: 1 / 3, photoOffset: 3 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 0.55, h: 1 },
        { x: 0.55, y: 0, w: 0.45, h: 0.33 },
        { x: 0.55, y: 0.33, w: 0.45, h: 0.33 },
        { x: 0.55, y: 0.66, w: 0.45, h: 0.34 },
      ],
    ],
  },
  {
    id: '4-t1b3',
    name: '上一下三',
    photoCount: 4,
    splitCount: 1,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 1, h: 0.55, photoOffset: 0 },
      { x: 0, y: 0.55, w: 1 / 3, h: 0.45, photoOffset: 1 },
      { x: 1 / 3, y: 0.55, w: 1 / 3, h: 0.45, photoOffset: 2 },
      { x: 2 / 3, y: 0.55, w: 1 / 3, h: 0.45, photoOffset: 3 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 1, h: 0.55 },
        { x: 0, y: 0.55, w: 0.33, h: 0.45 },
        { x: 0.33, y: 0.55, w: 0.33, h: 0.45 },
        { x: 0.66, y: 0.55, w: 0.34, h: 0.45 },
      ],
    ],
  },

  // 5 photos
  {
    id: '5-t2b3',
    name: '上二下三',
    photoCount: 5,
    splitCount: 1,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 0.5, h: 0.5, photoOffset: 0 },
      { x: 0.5, y: 0, w: 0.5, h: 0.5, photoOffset: 1 },
      { x: 0, y: 0.5, w: 1 / 3, h: 0.5, photoOffset: 2 },
      { x: 1 / 3, y: 0.5, w: 1 / 3, h: 0.5, photoOffset: 3 },
      { x: 2 / 3, y: 0.5, w: 1 / 3, h: 0.5, photoOffset: 4 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 0.5, h: 0.5 },
        { x: 0.5, y: 0, w: 0.5, h: 0.5 },
        { x: 0, y: 0.5, w: 0.33, h: 0.5 },
        { x: 0.33, y: 0.5, w: 0.33, h: 0.5 },
        { x: 0.66, y: 0.5, w: 0.34, h: 0.5 },
      ],
    ],
  },
  {
    id: '5-l2r3',
    name: '左二右三',
    photoCount: 5,
    splitCount: 1,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 0.5, h: 0.5, photoOffset: 0 },
      { x: 0, y: 0.5, w: 0.5, h: 0.5, photoOffset: 1 },
      { x: 0.5, y: 0, w: 0.5, h: 1 / 3, photoOffset: 2 },
      { x: 0.5, y: 1 / 3, w: 0.5, h: 1 / 3, photoOffset: 3 },
      { x: 0.5, y: 2 / 3, w: 0.5, h: 1 / 3, photoOffset: 4 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 0.5, h: 0.5 },
        { x: 0, y: 0.5, w: 0.5, h: 0.5 },
        { x: 0.5, y: 0, w: 0.5, h: 0.33 },
        { x: 0.5, y: 0.33, w: 0.5, h: 0.33 },
        { x: 0.5, y: 0.66, w: 0.5, h: 0.34 },
      ],
    ],
  },
  {
    id: '5-l1r4',
    name: '左一右四',
    photoCount: 5,
    splitCount: 1,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 0.5, h: 1, photoOffset: 0 },
      { x: 0.5, y: 0, w: 0.25, h: 0.5, photoOffset: 1 },
      { x: 0.75, y: 0, w: 0.25, h: 0.5, photoOffset: 2 },
      { x: 0.5, y: 0.5, w: 0.25, h: 0.5, photoOffset: 3 },
      { x: 0.75, y: 0.5, w: 0.25, h: 0.5, photoOffset: 4 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 0.5, h: 1 },
        { x: 0.5, y: 0, w: 0.25, h: 0.5 },
        { x: 0.75, y: 0, w: 0.25, h: 0.5 },
        { x: 0.5, y: 0.5, w: 0.25, h: 0.5 },
        { x: 0.75, y: 0.5, w: 0.25, h: 0.5 },
      ],
    ],
  },

  // 6 photos
  {
    id: '6-2x3',
    name: '2×3 六宮格',
    photoCount: 6,
    splitCount: 1,
    cellsPerCanvas: makeGridCells(2, 3, 6),
    previewRects: [toPreview(makeGridCells(2, 3, 6))],
  },
  {
    id: '6-3x2',
    name: '3×2 六宮格',
    photoCount: 6,
    splitCount: 1,
    cellsPerCanvas: makeGridCells(3, 2, 6),
    previewRects: [toPreview(makeGridCells(3, 2, 6))],
  },
  {
    id: '6-1big5',
    name: '一大五小',
    photoCount: 6,
    splitCount: 1,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 2 / 3, h: 2 / 3, photoOffset: 0 },
      { x: 2 / 3, y: 0, w: 1 / 3, h: 1 / 3, photoOffset: 1 },
      { x: 2 / 3, y: 1 / 3, w: 1 / 3, h: 1 / 3, photoOffset: 2 },
      { x: 0, y: 2 / 3, w: 1 / 3, h: 1 / 3, photoOffset: 3 },
      { x: 1 / 3, y: 2 / 3, w: 1 / 3, h: 1 / 3, photoOffset: 4 },
      { x: 2 / 3, y: 2 / 3, w: 1 / 3, h: 1 / 3, photoOffset: 5 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 0.66, h: 0.66 },
        { x: 0.66, y: 0, w: 0.34, h: 0.33 },
        { x: 0.66, y: 0.33, w: 0.34, h: 0.33 },
        { x: 0, y: 0.66, w: 0.33, h: 0.34 },
        { x: 0.33, y: 0.66, w: 0.33, h: 0.34 },
        { x: 0.66, y: 0.66, w: 0.34, h: 0.34 },
      ],
    ],
  },
  {
    id: '6-split-3',
    name: '拆為2張(各3格)',
    photoCount: 6,
    splitCount: 2,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 0.5, h: 1, photoOffset: 0 },
      { x: 0.5, y: 0, w: 0.5, h: 0.5, photoOffset: 1 },
      { x: 0.5, y: 0.5, w: 0.5, h: 0.5, photoOffset: 2 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 0.5, h: 1 },
        { x: 0.5, y: 0, w: 0.5, h: 0.5 },
        { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
      ],
      [
        { x: 0, y: 0, w: 0.5, h: 1 },
        { x: 0.5, y: 0, w: 0.5, h: 0.5 },
        { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
      ],
    ],
  },

  // 7 photos
  {
    id: '7-232',
    name: '2-3-2 排列',
    photoCount: 7,
    splitCount: 1,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 0.5, h: 1 / 3, photoOffset: 0 },
      { x: 0.5, y: 0, w: 0.5, h: 1 / 3, photoOffset: 1 },
      { x: 0, y: 1 / 3, w: 1 / 3, h: 1 / 3, photoOffset: 2 },
      { x: 1 / 3, y: 1 / 3, w: 1 / 3, h: 1 / 3, photoOffset: 3 },
      { x: 2 / 3, y: 1 / 3, w: 1 / 3, h: 1 / 3, photoOffset: 4 },
      { x: 0, y: 2 / 3, w: 0.5, h: 1 / 3, photoOffset: 5 },
      { x: 0.5, y: 2 / 3, w: 0.5, h: 1 / 3, photoOffset: 6 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 0.5, h: 0.33 },
        { x: 0.5, y: 0, w: 0.5, h: 0.33 },
        { x: 0, y: 0.33, w: 0.33, h: 0.33 },
        { x: 0.33, y: 0.33, w: 0.33, h: 0.33 },
        { x: 0.66, y: 0.33, w: 0.34, h: 0.33 },
        { x: 0, y: 0.66, w: 0.5, h: 0.34 },
        { x: 0.5, y: 0.66, w: 0.5, h: 0.34 },
      ],
    ],
  },
  {
    id: '7-34',
    name: '上三下四',
    photoCount: 7,
    splitCount: 1,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 1 / 3, h: 0.5, photoOffset: 0 },
      { x: 1 / 3, y: 0, w: 1 / 3, h: 0.5, photoOffset: 1 },
      { x: 2 / 3, y: 0, w: 1 / 3, h: 0.5, photoOffset: 2 },
      { x: 0, y: 0.5, w: 0.25, h: 0.5, photoOffset: 3 },
      { x: 0.25, y: 0.5, w: 0.25, h: 0.5, photoOffset: 4 },
      { x: 0.5, y: 0.5, w: 0.25, h: 0.5, photoOffset: 5 },
      { x: 0.75, y: 0.5, w: 0.25, h: 0.5, photoOffset: 6 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 0.33, h: 0.5 },
        { x: 0.33, y: 0, w: 0.33, h: 0.5 },
        { x: 0.66, y: 0, w: 0.34, h: 0.5 },
        { x: 0, y: 0.5, w: 0.25, h: 0.5 },
        { x: 0.25, y: 0.5, w: 0.25, h: 0.5 },
        { x: 0.5, y: 0.5, w: 0.25, h: 0.5 },
        { x: 0.75, y: 0.5, w: 0.25, h: 0.5 },
      ],
    ],
  },

  // 8 photos
  {
    id: '8-2x4',
    name: '2×4 八宮格',
    photoCount: 8,
    splitCount: 1,
    cellsPerCanvas: makeGridCells(2, 4, 8),
    previewRects: [toPreview(makeGridCells(2, 4, 8))],
  },
  {
    id: '8-4x2',
    name: '4×2 八宮格',
    photoCount: 8,
    splitCount: 1,
    cellsPerCanvas: makeGridCells(4, 2, 8),
    previewRects: [toPreview(makeGridCells(4, 2, 8))],
  },
  {
    id: '8-332',
    name: '3-3-2 排列',
    photoCount: 8,
    splitCount: 1,
    cellsPerCanvas: [
      { x: 0, y: 0, w: 1 / 3, h: 1 / 3, photoOffset: 0 },
      { x: 1 / 3, y: 0, w: 1 / 3, h: 1 / 3, photoOffset: 1 },
      { x: 2 / 3, y: 0, w: 1 / 3, h: 1 / 3, photoOffset: 2 },
      { x: 0, y: 1 / 3, w: 1 / 3, h: 1 / 3, photoOffset: 3 },
      { x: 1 / 3, y: 1 / 3, w: 1 / 3, h: 1 / 3, photoOffset: 4 },
      { x: 2 / 3, y: 1 / 3, w: 1 / 3, h: 1 / 3, photoOffset: 5 },
      { x: 0, y: 2 / 3, w: 0.5, h: 1 / 3, photoOffset: 6 },
      { x: 0.5, y: 2 / 3, w: 0.5, h: 1 / 3, photoOffset: 7 },
    ],
    previewRects: [
      [
        { x: 0, y: 0, w: 0.33, h: 0.33 },
        { x: 0.33, y: 0, w: 0.33, h: 0.33 },
        { x: 0.66, y: 0, w: 0.34, h: 0.33 },
        { x: 0, y: 0.33, w: 0.33, h: 0.33 },
        { x: 0.33, y: 0.33, w: 0.33, h: 0.33 },
        { x: 0.66, y: 0.33, w: 0.34, h: 0.33 },
        { x: 0, y: 0.66, w: 0.5, h: 0.34 },
        { x: 0.5, y: 0.66, w: 0.5, h: 0.34 },
      ],
    ],
  },

  // 9 photos
  {
    id: '9-3x3',
    name: '3×3 九宮格',
    photoCount: 9,
    splitCount: 1,
    cellsPerCanvas: makeGridCells(3, 3, 9),
    previewRects: [toPreview(makeGridCells(3, 3, 9))],
  },
];

export function getLayoutsForCount(count: number): GridLayout[] {
  const clamped = Math.max(1, Math.min(9, count));
  const exact = ALL_GRID_LAYOUTS.filter((l) => l.photoCount === clamped);
  if (exact.length > 0) return exact;
  return [ALL_GRID_LAYOUTS[0]];
}
