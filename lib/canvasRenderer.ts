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
