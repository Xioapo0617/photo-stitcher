import { paintCanvasBackground } from '@/lib/backgrounds';
import {
  AspectRatio,
  CellTransform,
  ExportFormat,
  FitMode,
  FreeLayer,
  GridLayout,
  HorizontalSettings,
  MainRenderMode,
  PhotoItem,
  PosterSettings,
  SocialSettings,
  VerticalSettings,
} from '@/types/collage';

export interface RenderedRect {
  x: number;
  y: number;
  w: number;
  h: number;
  photoId: string;
  canvasIndex: number;
  cellIndex: number;
}

export interface RenderResult {
  canvases: HTMLCanvasElement[];
  /** Cell hitboxes in logical canvas coordinates (per canvasIndex) for interactive grid pan/zoom */
  cellRects: RenderedRect[][];
}

export function getEffectiveDimensions(photo: PhotoItem): { width: number; height: number } {
  if (photo.rotation === 90 || photo.rotation === 270) {
    return { width: photo.height, height: photo.width };
  }
  return { width: photo.width, height: photo.height };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  if (radius === 0) {
    ctx.rect(x, y, w, h);
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function configureHighQualityContext(ctx: CanvasRenderingContext2D): void {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
}

function drawTransformedImageAtCenter(
  ctx: CanvasRenderingContext2D,
  photo: PhotoItem,
  centerX: number,
  centerY: number,
  scale: number,
  extraRotationDeg = 0
): void {
  ctx.save();
  ctx.translate(centerX, centerY);
  const totalRad = ((photo.rotation + extraRotationDeg) * Math.PI) / 180;
  if (totalRad !== 0) {
    ctx.rotate(totalRad);
  }
  if (photo.flipH) {
    ctx.scale(-1, 1);
  }
  const drawW = photo.width * scale;
  const drawH = photo.height * scale;
  ctx.drawImage(photo.img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

function drawPhotoInRect(
  ctx: CanvasRenderingContext2D,
  photo: PhotoItem,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  fitMode: FitMode = 'cover',
  transform?: CellTransform
): void {
  const { width: effW, height: effH } = getEffectiveDimensions(photo);
  const baseScale =
    fitMode === 'contain' ? Math.min(w / effW, h / effH) : Math.max(w / effW, h / effH);
  const zoom = clamp(transform?.scale ?? 1, 1, 3);
  const totalScale = baseScale * zoom;

  const drawnW = effW * totalScale;
  const drawnH = effH * totalScale;
  const maxPanX = Math.max(0, (drawnW - w) / 2);
  const maxPanY = Math.max(0, (drawnH - h) / 2);

  const offsetX = clamp(transform?.offsetX ?? 0, -1, 1);
  const offsetY = clamp(transform?.offsetY ?? 0, -1, 1);

  const centerX = x + w / 2 + offsetX * maxPanX;
  const centerY = y + h / 2 + offsetY * maxPanY;

  ctx.save();
  roundedRectPath(ctx, x, y, w, h, radius);
  ctx.clip();
  drawTransformedImageAtCenter(ctx, photo, centerX, centerY, totalScale);
  ctx.restore();
}

function drawPhotoCroppedVertical(
  ctx: CanvasRenderingContext2D,
  photo: PhotoItem,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  cropTopPct: number
): void {
  const { width: effW, height: effH } = getEffectiveDimensions(photo);
  const scale = w / effW;
  const fullDrawnH = effH * scale;
  const cropTopPx = (cropTopPct / 100) * fullDrawnH;
  const centerX = x + w / 2;
  const centerY = y - cropTopPx + fullDrawnH / 2;

  ctx.save();
  roundedRectPath(ctx, x, y, w, h, radius);
  ctx.clip();
  drawTransformedImageAtCenter(ctx, photo, centerX, centerY, scale);
  ctx.restore();
}

export function getAspectRatioValue(
  ratio: AspectRatio,
  fallbackRatio = 3 / 4
): number {
  switch (ratio) {
    case '4:5':
      return 4 / 5;
    case '3:4':
      return 3 / 4;
    case '9:16':
      return 9 / 16;
    case '1:1':
      return 1;
    case 'auto':
    default:
      return fallbackRatio;
  }
}

export function getSocialPresetDimensions(
  ratio: AspectRatio
): { width: number; height: number } | null {
  switch (ratio) {
    case '4:5':
      return { width: 1080, height: 1350 };
    case '3:4':
      return { width: 1080, height: 1440 };
    case '9:16':
      return { width: 1080, height: 1920 };
    case '1:1':
      return { width: 1080, height: 1080 };
    case 'auto':
    default:
      return null;
  }
}

function createSizedCanvas(
  logicalW: number,
  logicalH: number,
  previewDpr?: number
): { canvas: HTMLCanvasElement; scaleFactor: number } {
  const MAX_PREVIEW_PIXELS = 12_000_000;
  const MAX_EXPORT_PIXELS = 16_000_000;
  let scaleFactor = 1;

  if (previewDpr !== undefined && previewDpr > 0) {
    // Keep short edge crisp at Retina DPR (e.g. 480 * 3 = 1440px on iPhone 3x)
    const targetShortEdge = Math.round(480 * clamp(previewDpr, 1, 3));
    const shortEdge = Math.min(logicalW, logicalH);
    if (shortEdge > targetShortEdge) {
      scaleFactor = targetShortEdge / shortEdge;
    }
    const scaledPixels = logicalW * scaleFactor * (logicalH * scaleFactor);
    if (scaledPixels > MAX_PREVIEW_PIXELS) {
      scaleFactor *= Math.sqrt(MAX_PREVIEW_PIXELS / scaledPixels);
    }
  } else {
    const pixels = logicalW * logicalH;
    if (pixels > MAX_EXPORT_PIXELS) {
      scaleFactor = Math.sqrt(MAX_EXPORT_PIXELS / pixels);
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(logicalW * scaleFactor));
  canvas.height = Math.max(1, Math.round(logicalH * scaleFactor));
  return { canvas, scaleFactor };
}

export interface RenderParams {
  mode: MainRenderMode;
  photos: PhotoItem[];
  vertical: VerticalSettings;
  horizontal: HorizontalSettings;
  poster: PosterSettings;
  gridLayout: GridLayout;
  cellTransforms: Record<string, CellTransform>;
  freeLayers: FreeLayer[];
  social: SocialSettings;
  /** If provided, renders at Retina-aware preview resolution; omit for full-res export */
  previewDpr?: number;
}

export function renderCollage(params: RenderParams): RenderResult {
  const { mode, photos } = params;
  if (photos.length === 0) {
    return { canvases: [], cellRects: [] };
  }

  switch (mode) {
    case 'vertical':
      return renderVertical(params);
    case 'horizontal':
      return renderHorizontal(params);
    case 'grid':
      return renderGrid(params);
    case 'social':
      return renderSocial(params);
    case 'free':
      return renderFree(params);
  }
}

function renderVertical(params: RenderParams): RenderResult {
  const { photos, vertical, poster, previewDpr } = params;
  const firstEff = getEffectiveDimensions(photos[0]);
  const baseW = Math.max(320, firstEff.width);
  const unit = baseW / 1080;

  const cropTop = clamp(vertical.cropTopPct, 0, 40);
  const cropBottom = clamp(vertical.cropBottomPct, 0, 40);
  const visibleFrac = Math.max(0.1, 1 - (cropTop + cropBottom) / 100);

  const gap = vertical.gap * unit;
  const pad = poster.outerPadding * unit;
  const radius = poster.borderRadius * unit;

  const itemHeights = photos.map((p) => {
    const eff = getEffectiveDimensions(p);
    return eff.height * (baseW / eff.width) * visibleFrac;
  });

  const blockW = baseW;
  const blockH =
    itemHeights.reduce((acc, h) => acc + h, 0) + gap * Math.max(0, photos.length - 1);

  let canvasW = blockW + pad * 2;
  let canvasH = blockH + pad * 2;
  let drawScale = 1;
  let offsetX = pad;
  let offsetY = pad;
  let clipPad = 0;

  const presetDims = getSocialPresetDimensions(poster.aspectRatio);
  if (presetDims) {
    canvasW = presetDims.width;
    canvasH = presetDims.height;
    const presetPad = poster.outerPadding;
    clipPad = presetPad;
    const availW = Math.max(10, canvasW - presetPad * 2);
    const availH = Math.max(10, canvasH - presetPad * 2);
    drawScale =
      poster.fitMode === 'cover'
        ? Math.max(availW / blockW, availH / blockH)
        : Math.min(availW / blockW, availH / blockH);
    offsetX = (canvasW - blockW * drawScale) / 2;
    offsetY = (canvasH - blockH * drawScale) / 2;
  }

  const { canvas, scaleFactor } = createSizedCanvas(canvasW, canvasH, previewDpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return { canvases: [canvas], cellRects: [[]] };

  ctx.save();
  configureHighQualityContext(ctx);
  ctx.scale(scaleFactor, scaleFactor);

  const useCustomGapColor =
    poster.customBgColor ||
    (poster.backgroundId === 'white' && vertical.gapColor !== '#FFFFFF');
  paintCanvasBackground(
    ctx,
    canvasW,
    canvasH,
    poster.backgroundId,
    poster.customBgColor ?? (useCustomGapColor ? vertical.gapColor : undefined)
  );

  if (presetDims) {
    ctx.beginPath();
    ctx.rect(clipPad, clipPad, canvasW - clipPad * 2, canvasH - clipPad * 2);
    ctx.clip();
  }

  let currY = offsetY;
  const scaledW = blockW * drawScale;
  const scaledGap = gap * drawScale;
  const scaledRadius = radius * drawScale;
  const snapZeroGap = vertical.gap === 0 && poster.borderRadius === 0;
  const rects: RenderedRect[] = [];

  photos.forEach((photo, idx) => {
    const itemH = itemHeights[idx] * drawScale;
    const drawX = snapZeroGap ? Math.round(offsetX) : offsetX;
    const drawW = snapZeroGap ? Math.max(1, Math.round(offsetX + scaledW) - drawX) : scaledW;
    const drawY = snapZeroGap ? Math.round(currY) : currY;
    const drawH = snapZeroGap
      ? Math.max(1, Math.round(currY + itemH) - drawY)
      : itemH;

    drawPhotoCroppedVertical(
      ctx,
      photo,
      drawX,
      drawY,
      drawW,
      drawH,
      scaledRadius,
      cropTop
    );

    rects.push({
      x: drawX / canvasW,
      y: drawY / canvasH,
      w: drawW / canvasW,
      h: drawH / canvasH,
      photoId: photo.id,
      canvasIndex: 0,
      cellIndex: idx,
    });

    currY += itemH + scaledGap;
  });

  ctx.restore();
  return { canvases: [canvas], cellRects: [rects] };
}

function renderHorizontal(params: RenderParams): RenderResult {
  const { photos, horizontal, poster, previewDpr } = params;
  const firstEff = getEffectiveDimensions(photos[0]);
  const baseH = Math.max(320, firstEff.height);
  const unit = baseH / 1080;

  const gap = horizontal.gap * unit;
  const pad = poster.outerPadding * unit;
  const radius = poster.borderRadius * unit;

  const itemWidths = photos.map((p) => {
    const eff = getEffectiveDimensions(p);
    return eff.width * (baseH / eff.height);
  });

  const blockW =
    itemWidths.reduce((acc, w) => acc + w, 0) + gap * Math.max(0, photos.length - 1);
  const blockH = baseH;

  let canvasW = blockW + pad * 2;
  let canvasH = blockH + pad * 2;
  let drawScale = 1;
  let offsetX = pad;
  let offsetY = pad;
  let clipPad = 0;

  const presetDims = getSocialPresetDimensions(poster.aspectRatio);
  if (presetDims) {
    canvasW = presetDims.width;
    canvasH = presetDims.height;
    const presetPad = poster.outerPadding;
    clipPad = presetPad;
    const availW = Math.max(10, canvasW - presetPad * 2);
    const availH = Math.max(10, canvasH - presetPad * 2);
    drawScale =
      poster.fitMode === 'cover'
        ? Math.max(availW / blockW, availH / blockH)
        : Math.min(availW / blockW, availH / blockH);
    offsetX = (canvasW - blockW * drawScale) / 2;
    offsetY = (canvasH - blockH * drawScale) / 2;
  }

  const { canvas, scaleFactor } = createSizedCanvas(canvasW, canvasH, previewDpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return { canvases: [canvas], cellRects: [[]] };

  ctx.save();
  configureHighQualityContext(ctx);
  ctx.scale(scaleFactor, scaleFactor);

  const useCustomGapColor =
    poster.customBgColor ||
    (poster.backgroundId === 'white' && horizontal.gapColor !== '#FFFFFF');
  paintCanvasBackground(
    ctx,
    canvasW,
    canvasH,
    poster.backgroundId,
    poster.customBgColor ?? (useCustomGapColor ? horizontal.gapColor : undefined)
  );

  if (presetDims) {
    ctx.beginPath();
    ctx.rect(clipPad, clipPad, canvasW - clipPad * 2, canvasH - clipPad * 2);
    ctx.clip();
  }

  let currX = offsetX;
  const scaledH = blockH * drawScale;
  const scaledGap = gap * drawScale;
  const scaledRadius = radius * drawScale;
  const snapZeroGap = horizontal.gap === 0 && poster.borderRadius === 0;
  const rects: RenderedRect[] = [];

  photos.forEach((photo, idx) => {
    const itemW = itemWidths[idx] * drawScale;
    const drawX = snapZeroGap ? Math.round(currX) : currX;
    const drawW = snapZeroGap
      ? Math.max(1, Math.round(currX + itemW) - drawX)
      : itemW;
    const drawY = snapZeroGap ? Math.round(offsetY) : offsetY;
    const drawH = snapZeroGap
      ? Math.max(1, Math.round(offsetY + scaledH) - drawY)
      : scaledH;

    drawPhotoInRect(ctx, photo, drawX, drawY, drawW, drawH, scaledRadius, 'cover');

    rects.push({
      x: drawX / canvasW,
      y: drawY / canvasH,
      w: drawW / canvasW,
      h: drawH / canvasH,
      photoId: photo.id,
      canvasIndex: 0,
      cellIndex: idx,
    });

    currX += itemW + scaledGap;
  });

  ctx.restore();
  return { canvases: [canvas], cellRects: [rects] };
}

function getDefaultGridRatio(layout: GridLayout, photos: PhotoItem[]): number {
  if (layout.id === '4-split-lr') return 4 / 3;
  if (layout.id === '4-split-tb') return 3 / 4;
  if (layout.id === '1-single' && photos[0]) {
    const eff = getEffectiveDimensions(photos[0]);
    return eff.width / eff.height;
  }
  return 1;
}

function renderGrid(params: RenderParams): RenderResult {
  const { photos, gridLayout, poster, cellTransforms, previewDpr } = params;
  const splitCount = gridLayout.splitCount;
  const cellsPerCanvas = gridLayout.cellsPerCanvas;
  const groupSize = cellsPerCanvas.length;

  const presetDims = getSocialPresetDimensions(poster.aspectRatio);
  let canvasW: number;
  let canvasH: number;

  if (presetDims) {
    canvasW = presetDims.width;
    canvasH = presetDims.height;
  } else {
    const fallbackRatio = getDefaultGridRatio(gridLayout, photos);
    const baseLongEdge = 2048;
    canvasW = fallbackRatio >= 1 ? baseLongEdge : Math.round(baseLongEdge * fallbackRatio);
    canvasH = fallbackRatio >= 1 ? Math.round(baseLongEdge / fallbackRatio) : baseLongEdge;
  }

  const unit = Math.min(canvasW, canvasH) / 1080;
  const pad = poster.outerPadding * unit;
  const gap = poster.innerGap * unit;
  const radius = poster.borderRadius * unit;

  const innerW = Math.max(20, canvasW - pad * 2);
  const innerH = Math.max(20, canvasH - pad * 2);

  const canvases: HTMLCanvasElement[] = [];
  const allRects: RenderedRect[][] = [];

  for (let s = 0; s < splitCount; s++) {
    const { canvas, scaleFactor } = createSizedCanvas(canvasW, canvasH, previewDpr);
    const ctx = canvas.getContext('2d');
    const rects: RenderedRect[] = [];

    if (ctx) {
      ctx.save();
      configureHighQualityContext(ctx);
      ctx.scale(scaleFactor, scaleFactor);
      paintCanvasBackground(
        ctx,
        canvasW,
        canvasH,
        poster.backgroundId,
        poster.customBgColor
      );

      cellsPerCanvas.forEach((cell, cellIdx) => {
        const photoIdx = s * groupSize + cell.photoOffset;
        const photo = photos[photoIdx];
        if (!photo) return;

        const rawX = pad + cell.x * innerW;
        const rawY = pad + cell.y * innerH;
        const rawW = cell.w * innerW;
        const rawH = cell.h * innerH;

        const leftInset = cell.x > 0.001 ? gap / 2 : 0;
        const rightInset = cell.x + cell.w < 0.999 ? gap / 2 : 0;
        const topInset = cell.y > 0.001 ? gap / 2 : 0;
        const bottomInset = cell.y + cell.h < 0.999 ? gap / 2 : 0;

        const snapZeroGap = poster.innerGap === 0 && poster.borderRadius === 0;
        const rawCx = rawX + leftInset;
        const rawCy = rawY + topInset;
        const rawCw = Math.max(4, rawW - leftInset - rightInset);
        const rawCh = Math.max(4, rawH - topInset - bottomInset);

        const cx = snapZeroGap ? Math.round(rawCx) : rawCx;
        const cy = snapZeroGap ? Math.round(rawCy) : rawCy;
        const cw = snapZeroGap
          ? Math.max(4, Math.round(rawCx + rawCw) - cx)
          : rawCw;
        const ch = snapZeroGap
          ? Math.max(4, Math.round(rawCy + rawCh) - cy)
          : rawCh;

        drawPhotoInRect(
          ctx,
          photo,
          cx,
          cy,
          cw,
          ch,
          radius,
          poster.fitMode,
          cellTransforms[photo.id]
        );

        rects.push({
          x: cx / canvasW,
          y: cy / canvasH,
          w: cw / canvasW,
          h: ch / canvasH,
          photoId: photo.id,
          canvasIndex: s,
          cellIndex: cellIdx,
        });
      });

      ctx.restore();
    }

    canvases.push(canvas);
    allRects.push(rects);
  }

  return { canvases, cellRects: allRects };
}

function renderFree(params: RenderParams): RenderResult {
  const { photos, poster, freeLayers, previewDpr } = params;
  const presetDims = getSocialPresetDimensions(poster.aspectRatio);
  const canvasW = presetDims ? presetDims.width : 1080;
  const canvasH = presetDims ? presetDims.height : 1440;
  const unit = Math.min(canvasW, canvasH) / 1080;
  const pad = poster.outerPadding * unit;
  const radius = poster.borderRadius * unit;

  const { canvas, scaleFactor } = createSizedCanvas(canvasW, canvasH, previewDpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return { canvases: [canvas], cellRects: [[]] };

  ctx.save();
  configureHighQualityContext(ctx);
  ctx.scale(scaleFactor, scaleFactor);
  paintCanvasBackground(
    ctx,
    canvasW,
    canvasH,
    poster.backgroundId,
    poster.customBgColor
  );

  const safeW = Math.max(20, canvasW - pad * 2);
  const safeH = Math.max(20, canvasH - pad * 2);

  if (pad > 0) {
    ctx.beginPath();
    ctx.rect(pad, pad, safeW, safeH);
    ctx.clip();
  }

  const photoMap = new Map(photos.map((p) => [p.id, p]));
  const sortedLayers = [...freeLayers].sort((a, b) => a.zIndex - b.zIndex);

  for (const layer of sortedLayers) {
    const photo = photoMap.get(layer.photoId);
    if (!photo) continue;

    const eff = getEffectiveDimensions(photo);
    const targetW = layer.baseWidthRatio * safeW * layer.scale;
    const imgScale = targetW / eff.width;
    const targetH = eff.height * imgScale;

    const cx = pad + layer.x * safeW;
    const cy = pad + layer.y * safeH;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((layer.rotation * Math.PI) / 180);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
    ctx.shadowBlur = 18 * unit;
    ctx.shadowOffsetY = 6 * unit;

    roundedRectPath(ctx, -targetW / 2, -targetH / 2, targetW, targetH, radius);
    ctx.fillStyle = 'rgba(255,255,255,0.01)';
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.clip();

    drawTransformedImageAtCenter(ctx, photo, 0, 0, imgScale, 0);
    ctx.restore();
  }

  ctx.restore();
  return { canvases: [canvas], cellRects: [[]] };
}

/* ------------------------------------------------------------------ */
/* Social templates （社群模板）                                        */
/* One shared painter per template: the preview and the exported file  */
/* run the exact same code at the 1080px logical size, so what the     */
/* user sees is byte-for-byte the layout that gets saved. All artwork  */
/* is drawn with Canvas primitives — no external image assets.         */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getSocialOrder(count: number, seed: number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  if (seed === 0 || count <= 1) return order;
  const rng = mulberry32(seed * 7919 + 13);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }
  return order;
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  baseSize: number,
  fontForSize: (size: number) => string
): number {
  let size = baseSize;
  ctx.font = fontForSize(size);
  while (size > 18 && ctx.measureText(text).width > maxWidth) {
    size -= 4;
    ctx.font = fontForSize(size);
  }
  return size;
}

function paintGridPaper(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseColor: string,
  step: number,
  strokeColor: string
): void {
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < w; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
  }
  for (let y = step; y < h; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
  }
  ctx.stroke();
}

function renderSocial(params: RenderParams): RenderResult {
  const { photos, social, previewDpr } = params;
  const dims = getSocialPresetDimensions(social.ratio) ?? {
    width: 1080,
    height: 1920,
  };
  const W = dims.width;
  const H = dims.height;

  const used = photos.slice(0, 9);
  const ordered = getSocialOrder(used.length, social.shuffleSeed).map(
    (i) => used[i]
  );
  const rng = mulberry32(
    social.shuffleSeed === 0 ? 20261130 : social.shuffleSeed * 104729 + 7
  );

  const { canvas, scaleFactor } = createSizedCanvas(W, H, previewDpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return { canvases: [canvas], cellRects: [[]] };

  ctx.save();
  configureHighQualityContext(ctx);
  ctx.scale(scaleFactor, scaleFactor);

  switch (social.templateId) {
    case 'magazine':
      paintMagazine(ctx, ordered, W, H, social);
      break;
    case 'film-roll':
      paintFilmRoll(ctx, ordered, W, H, social);
      break;
    case 'recap-grid':
      paintRecapGrid(ctx, ordered, W, H, social);
      break;
    case 'photo-dump':
    default:
      paintPhotoDump(ctx, ordered, W, H, social, rng);
      break;
  }

  ctx.restore();
  return { canvases: [canvas], cellRects: [[]] };
}

/* ---- 拍立得微傾 Photo Dump ---- */

const TAPE_COLORS = [
  '#F6C6D8',
  '#FBE3A7',
  '#BDE8C9',
  '#BCD7F7',
  '#DED6F7',
  '#FBD0C0',
];

function drawPolaroid(
  ctx: CanvasRenderingContext2D,
  photo: PhotoItem,
  cx: number,
  cy: number,
  frameW: number,
  frameH: number,
  angleDeg: number,
  tapeColor: string | null,
  tapeSide: 1 | -1,
  rng: () => number
): void {
  const side = frameW * 0.055;
  const top = frameW * 0.055;
  const bottom = frameW * 0.215;
  const photoW = frameW - side * 2;
  const photoH = frameH - top - bottom;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angleDeg * Math.PI) / 180);

  ctx.shadowColor = 'rgba(30, 27, 40, 0.22)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-frameW / 2, -frameH / 2, frameW, frameH);
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  drawPhotoInRect(
    ctx,
    photo,
    -frameW / 2 + side,
    -frameH / 2 + top,
    photoW,
    photoH,
    2,
    'cover'
  );

  if (tapeColor) {
    ctx.save();
    const tapeLen = frameW * 0.36;
    const tapeH = frameW * 0.085;
    ctx.translate(tapeSide * frameW * 0.29, -frameH / 2 + 2);
    ctx.rotate(-tapeSide * (0.42 + rng() * 0.22));
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = tapeColor;
    ctx.fillRect(-tapeLen / 2, -tapeH / 2, tapeLen, tapeH);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-tapeLen / 2, -tapeH / 2, tapeLen, 2);
    ctx.restore();
  }

  ctx.restore();
}

function paintPhotoDump(
  ctx: CanvasRenderingContext2D,
  photos: PhotoItem[],
  W: number,
  H: number,
  social: SocialSettings,
  rng: () => number
): void {
  paintGridPaper(ctx, W, H, '#EDEBE7', 54, 'rgba(60, 60, 70, 0.055)');

  const title = social.title || 'PHOTO DUMP';
  const titleSize = fitFontSize(ctx, title, W - 128, 56, (s) =>
    `800 ${s}px system-ui, sans-serif`
  );
  ctx.font = `800 ${titleSize}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#3F3F46';
  ctx.fillText(title, 64, 118);

  ctx.font = '500 30px system-ui, sans-serif';
  ctx.fillStyle = '#8A8A93';
  ctx.fillText(social.dateText || '', 66, 166);

  const n = photos.length;
  const cols = n <= 2 ? Math.max(1, n) : n <= 4 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const areaX = 40;
  const areaY = 205;
  const areaW = W - 80;
  const areaH = H - 205 - 45;
  const cellW = areaW / cols;
  const cellH = areaH / rows;

  photos.forEach((photo, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const angle = rng() * 10 - 5; // -5° ~ +5°
    const jx = (rng() - 0.5) * cellW * 0.1;
    const jy = (rng() - 0.5) * cellH * 0.1;
    const frameW = Math.min(cellW * 1.04, (cellH * 1.02) / 1.27);
    const frameH = frameW * 1.27;
    const hasTape = rng() > 0.3;
    const tapeColor = TAPE_COLORS[Math.floor(rng() * TAPE_COLORS.length)];
    const tapeSide = (rng() > 0.5 ? 1 : -1) as 1 | -1;
    drawPolaroid(
      ctx,
      photo,
      areaX + cellW * (col + 0.5) + jx,
      areaY + cellH * (row + 0.5) + jy,
      frameW,
      frameH,
      angle,
      hasTape ? tapeColor : null,
      tapeSide,
      rng
    );
  });
}

/* ---- 極簡雜誌 Magazine ---- */

const MAGAZINE_LAYOUTS: Record<
  number,
  Array<{ h: number; cols: number[] }>
> = {
  1: [{ h: 1, cols: [1] }],
  2: [{ h: 1, cols: [0.5, 0.5] }],
  3: [
    { h: 0.52, cols: [1] },
    { h: 0.48, cols: [0.5, 0.5] },
  ],
  4: [
    { h: 0.56, cols: [0.6, 0.4] },
    { h: 0.44, cols: [0.4, 0.6] },
  ],
  5: [
    { h: 0.4, cols: [1] },
    { h: 0.3, cols: [0.5, 0.5] },
    { h: 0.3, cols: [0.5, 0.5] },
  ],
  6: [
    { h: 0.34, cols: [0.55, 0.45] },
    { h: 0.33, cols: [0.45, 0.55] },
    { h: 0.33, cols: [0.5, 0.5] },
  ],
  7: [
    { h: 0.28, cols: [0.5, 0.5] },
    { h: 0.36, cols: [0.42, 0.58] },
    { h: 0.36, cols: [0.33, 0.34, 0.33] },
  ],
  8: [
    { h: 0.34, cols: [0.5, 0.5] },
    { h: 0.33, cols: [0.33, 0.34, 0.33] },
    { h: 0.33, cols: [0.33, 0.34, 0.33] },
  ],
  9: [
    { h: 0.333, cols: [0.33, 0.34, 0.33] },
    { h: 0.334, cols: [0.33, 0.34, 0.33] },
    { h: 0.333, cols: [0.33, 0.34, 0.33] },
  ],
};

function paintMagazine(
  ctx: CanvasRenderingContext2D,
  photos: PhotoItem[],
  W: number,
  H: number,
  social: SocialSettings
): void {
  ctx.fillStyle = '#F7F3EC';
  ctx.fillRect(0, 0, W, H);

  const centerX = W / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.font = '600 27px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#A79E93';
  ctx.fillText((social.dateText || '').toUpperCase(), centerX, 96);

  const title = social.title || 'MAGAZINE';
  const titleSize = fitFontSize(ctx, title, W - 160, 94, (s) =>
    `600 ${s}px Georgia, "Times New Roman", serif`
  );
  ctx.font = `600 ${titleSize}px Georgia, "Times New Roman", serif`;
  ctx.fillStyle = '#2B2622';
  ctx.fillText(title, centerX, 208);

  ctx.fillStyle = '#C9BFAE';
  ctx.fillRect(centerX - 54, 244, 108, 3);

  const areaX = 56;
  const areaY = 292;
  const areaW = W - 112;
  const areaH = H - 292 - 56;
  const gap = 16;
  const rowsSpec =
    MAGAZINE_LAYOUTS[Math.min(9, Math.max(1, photos.length))] ??
    MAGAZINE_LAYOUTS[3];
  const totalH = rowsSpec.reduce((acc, r) => acc + r.h, 0);

  let y = areaY;
  let idx = 0;
  rowsSpec.forEach((row) => {
    const rowH = (areaH - gap * (rowsSpec.length - 1)) * (row.h / totalH);
    const totalW = row.cols.reduce((acc, c) => acc + c, 0);
    let x = areaX;
    row.cols.forEach((colFrac) => {
      const cw = (areaW - gap * (row.cols.length - 1)) * (colFrac / totalW);
      const photo = photos[idx++];
      if (photo) {
        drawPhotoInRect(ctx, photo, x, y, cw, rowH, 20, 'cover');
      }
      x += cw + gap;
    });
    y += rowH + gap;
  });
}

/* ---- 復古底片 Film Roll ---- */

function paintFilmRoll(
  ctx: CanvasRenderingContext2D,
  photos: PhotoItem[],
  W: number,
  H: number,
  social: SocialSettings
): void {
  ctx.fillStyle = '#131316';
  ctx.fillRect(0, 0, W, H);

  // Sprocket holes along the top and bottom edges
  const holeW = 44;
  const holeH = 30;
  const holeStep = 78;
  ctx.fillStyle = '#E9E5DA';
  for (let x = 40; x + holeW <= W - 40; x += holeStep) {
    roundedRectPath(ctx, x, 26, holeW, holeH, 7);
    ctx.fill();
    roundedRectPath(ctx, x, H - 26 - holeH, holeW, holeH, 7);
    ctx.fill();
  }

  ctx.font = '600 25px "Courier New", monospace';
  ctx.fillStyle = '#9B968A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(
    `▸▸ ${(social.title || 'FILM ROLL').toUpperCase()} ▸▸`,
    W / 2,
    98
  );

  const areaX = 104;
  const areaW = W - 208;
  const areaY = 128;
  const areaH = H - 256;
  const n = photos.length;
  const gap = 30;
  const frameH = (areaH - gap * (n - 1)) / n;

  photos.forEach((photo, i) => {
    const y = areaY + i * (frameH + gap);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(areaX - 10, y - 10, areaW + 20, frameH + 20);

    drawPhotoInRect(ctx, photo, areaX, y, areaW, frameH, 2, 'cover');

    // Frame number on the left film margin
    ctx.font = '700 24px "Courier New", monospace';
    ctx.fillStyle = '#C8A15A';
    ctx.textAlign = 'center';
    ctx.fillText(`${String(i + 1).padStart(2, '0')}A`, 52, y + frameH / 2 + 8);

    // Retro orange-red date stamp on the photo
    ctx.save();
    ctx.translate(areaX + areaW - 24, y + frameH - 22);
    ctx.rotate(-0.03);
    ctx.font = '700 33px "Courier New", monospace';
    ctx.fillStyle = 'rgba(255, 92, 28, 0.92)';
    ctx.textAlign = 'right';
    ctx.fillText(social.dateText || '', 0, 0);
    ctx.restore();
  });
}

/* ---- 月曆回顧 Recap Grid ---- */

function paintRecapGrid(
  ctx: CanvasRenderingContext2D,
  photos: PhotoItem[],
  W: number,
  H: number,
  social: SocialSettings
): void {
  paintGridPaper(ctx, W, H, '#FBFAF6', 36, 'rgba(70, 64, 54, 0.05)');

  const padX = 56;
  ctx.textBaseline = 'alphabetic';

  // Tag chip with the title
  const tag = social.title || 'RECAP';
  ctx.font = '700 25px system-ui, sans-serif';
  const tagW = ctx.measureText(tag).width + 36;
  ctx.fillStyle = '#F43F5E';
  roundedRectPath(ctx, padX, 52, tagW, 44, 22);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.fillText(tag, padX + 18, 83);

  // Calendar month title
  const month = social.dateText || '2026 · NOV';
  const monthSize = fitFontSize(ctx, month, W - padX * 2, 74, (s) =>
    `800 ${s}px system-ui, sans-serif`
  );
  ctx.font = `800 ${monthSize}px system-ui, sans-serif`;
  ctx.fillStyle = '#1C1917';
  ctx.fillText(month, padX, 178);

  // Weekday header row
  const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillStyle = '#A8A29E';
  ctx.textAlign = 'center';
  days.forEach((d, i) => {
    ctx.fillText(d, padX + ((W - padX * 2) * (i + 0.5)) / 7, 224);
  });

  ctx.fillStyle = 'rgba(28, 25, 23, 0.12)';
  ctx.fillRect(padX, 244, W - padX * 2, 2);

  const cols = photos.length <= 4 ? 2 : 3;
  const rows = Math.ceil(photos.length / cols);
  const gap = 18;
  const areaY = 272;
  const areaH = H - 272 - 52;
  const cellW = (W - padX * 2 - gap * (cols - 1)) / cols;
  const cellH = (areaH - gap * (rows - 1)) / rows;

  photos.forEach((photo, i) => {
    const x = padX + (i % cols) * (cellW + gap);
    const y = areaY + Math.floor(i / cols) * (cellH + gap);
    ctx.save();
    ctx.shadowColor = 'rgba(60, 50, 40, 0.10)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 5;
    roundedRectPath(ctx, x, y, cellW, cellH, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();
    drawPhotoInRect(ctx, photo, x, y, cellW, cellH, 22, 'cover');
  });
}

export async function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/png' | 'image/jpeg' = 'image/jpeg',
  quality = 0.92
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas export failed'));
      },
      mimeType,
      quality
    );
  });
}

export async function exportAndSaveCanvases(
  canvases: HTMLCanvasElement[],
  prefix = 'collage',
  format: ExportFormat = 'jpeg'
): Promise<{ count: number; method: 'share' | 'download' | 'cancelled' }> {
  const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
  const ext = format === 'png' ? 'png' : 'jpg';
  const quality = format === 'png' ? 1 : 0.92;
  const files: File[] = [];

  for (let i = 0; i < canvases.length; i++) {
    const blob = await canvasToBlob(canvases[i], mimeType, quality);
    const suffix = canvases.length > 1 ? `-${i + 1}` : '';
    const file = new File([blob], `${prefix}-${timestamp}${suffix}.${ext}`, {
      type: mimeType,
    });
    files.push(file);
  }

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  ) {
    try {
      if (navigator.canShare({ files })) {
        await navigator.share({
          files,
          title: '拼貼圖片',
        });
        return { count: files.length, method: 'share' };
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return { count: 0, method: 'cancelled' };
      }
    }
  }

  for (let i = 0; i < files.length; i++) {
    const url = URL.createObjectURL(files[i]);
    const a = document.createElement('a');
    a.href = url;
    a.download = files[i].name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    if (i < files.length - 1) {
      await new Promise((r) => setTimeout(r, 250));
    }
  }

  return { count: files.length, method: 'download' };
}
