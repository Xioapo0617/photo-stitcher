'use client';

import React, { useEffect, useRef, useState } from 'react';
import { IconImagePlus } from '@/components/Icons';
import { clamp, getAspectRatioValue, getEffectiveDimensions, RenderedRect } from '@/lib/canvasRenderer';
import {
  AspectRatio,
  CellTransform,
  FreeLayer,
  HomeMode,
  MainRenderMode,
  PhotoItem,
} from '@/types/collage';

interface PreviewAreaProps {
  photos: PhotoItem[];
  mainMode: MainRenderMode;
  canvases: HTMLCanvasElement[];
  cellRects: RenderedRect[][];
  aspectRatio: AspectRatio;
  showSafeArea: boolean;
  selectedPhotoId: string | null;
  verticalPreviewMode: 'fit' | 'detail';
  verticalZoomPct: number;
  cellTransforms: Record<string, CellTransform>;
  selectedCellPhotoId: string | null;
  onSelectCellPhotoId: (id: string | null) => void;
  onChangeCellTransform: (photoId: string, next: CellTransform) => void;
  freeLayers: FreeLayer[];
  selectedFreePhotoId: string | null;
  onSelectFreePhotoId: (id: string | null) => void;
  onChangeFreeLayer: (photoId: string, patch: Partial<FreeLayer>) => void;
  isLoadingPhotos: boolean;
  isFromShortcut: boolean;
  homeMode: HomeMode;
  onChangeHomeMode: (mode: HomeMode) => void;
  onImportFromClipboard: () => void;
  onOpenShortcutModal: () => void;
  onPickFiles: (files: File[]) => void;
  onDropFiles: (files: File[]) => void;
}

function CanvasMirror({
  source,
  className,
}: {
  source: HTMLCanvasElement;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const target = ref.current;
    if (!target) return;
    if (target.width !== source.width || target.height !== source.height) {
      target.width = source.width;
      target.height = source.height;
    }
    const ctx = target.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.drawImage(source, 0, 0);
    }
  }, [source]);

  return <canvas ref={ref} className={className} />;
}

interface PointerPos {
  x: number;
  y: number;
}

export function PreviewArea({
  photos,
  mainMode,
  canvases,
  cellRects,
  aspectRatio,
  showSafeArea,
  selectedPhotoId,
  verticalPreviewMode,
  verticalZoomPct,
  cellTransforms,
  selectedCellPhotoId,
  onSelectCellPhotoId,
  onChangeCellTransform,
  freeLayers,
  selectedFreePhotoId,
  onSelectFreePhotoId,
  onChangeFreeLayer,
  isLoadingPhotos,
  isFromShortcut,
  homeMode,
  onChangeHomeMode,
  onImportFromClipboard,
  onOpenShortcutModal,
  onPickFiles,
  onDropFiles,
}: PreviewAreaProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const photoAnchorRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // Pointer gesture state
  const pointersRef = useRef<Map<number, PointerPos>>(new Map());
  const gestureRef = useRef<{
    type: 'grid' | 'free';
    photoId: string;
    startPointers: PointerPos[];
    startCellTransform?: CellTransform;
    startFreeLayer?: FreeLayer;
    rectW: number;
    rectH: number;
  } | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: 0, top: 0 });
    }
  }, [canvases.length, mainMode, photos.length, verticalPreviewMode]);

  useEffect(() => {
    if (!selectedPhotoId) return;
    const anchor = photoAnchorRefs.current.get(selectedPhotoId);
    if (anchor) {
      anchor.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'nearest',
      });
    }
  }, [selectedPhotoId]);

  const safeActiveSlide = clamp(activeSlide, 0, Math.max(0, canvases.length - 1));

  if (photos.length === 0) {
    return (
      <main
        className={`relative flex-1 min-h-0 flex items-center justify-center p-6 transition ${
          isDraggingFile ? 'bg-rose-100/40' : ''
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingFile(true);
        }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingFile(false);
          if (e.dataTransfer.files?.length) {
            onDropFiles(Array.from(e.dataTransfer.files));
          }
        }}
      >
        <div className="w-full max-w-xs flex flex-col items-center gap-3">
          {isFromShortcut && (
            <button
              type="button"
              onClick={onImportFromClipboard}
              disabled={isLoadingPhotos}
              className="w-full py-4 px-5 rounded-3xl bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-500 text-white shadow-xl shadow-rose-500/30 hover:brightness-105 active:scale-[0.98] transition flex flex-col items-center justify-center gap-1.5"
            >
              <span className="text-base font-bold">
                {isLoadingPhotos ? '正在匯入剪貼簿照片...' : '點此匯入剛選取的照片'}
              </span>
              <span className="text-[11px] text-rose-100">
                若未自動跳轉，點擊即可讀取剛複製的照片
              </span>
            </button>
          )}

          <label className="relative w-full aspect-[4/3] rounded-3xl border-2 border-dashed border-rose-200 bg-white/80 backdrop-blur-md hover:border-rose-300 active:scale-[0.98] transition flex flex-col items-center justify-center gap-3 p-6 shadow-lg shadow-rose-200/30 cursor-pointer">
            <input
              type="file"
              accept="image/*,.heic,.heif"
              multiple
              className="sr-only"
              onChange={(e) => {
                const files = e.target.files ? Array.from(e.target.files) : [];
                e.target.value = '';
                if (files.length > 0) {
                  onPickFiles(files);
                }
              }}
            />
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-100 via-rose-100 to-violet-100 flex items-center justify-center text-rose-500 shadow-inner">
              <IconImagePlus className="w-7 h-7" />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-800">
                {isLoadingPhotos
                  ? '正在載入圖片...'
                  : homeMode === 'convert'
                    ? '選擇圖片開始轉檔'
                    : '選擇圖片開始拼貼'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {homeMode === 'convert'
                  ? '支援 HEIC / HEIF / PNG / WebP 批次轉成 JPG 或 PNG'
                  : '支援長截圖拼接、宮格分拆、社群模板、海報邊框與自由拼貼（可直接貼上）'}
              </p>
            </div>
            <span className="mt-1 px-5 py-2 rounded-full bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-500 text-white text-xs font-semibold shadow-md shadow-rose-500/25">
              {isLoadingPhotos ? '請稍候...' : '從相簿選取（可多選）'}
            </span>
          </label>

          {/* Home mode toggle: collage editor vs. HEIF batch converter */}
          <div className="w-full p-1 rounded-full bg-white/80 backdrop-blur-md border border-rose-100 shadow-sm shadow-rose-200/20 flex">
            <button
              type="button"
              onClick={() => onChangeHomeMode('collage')}
              className={`flex-1 h-9 px-3 rounded-full text-xs font-semibold transition whitespace-nowrap ${
                homeMode === 'collage'
                  ? 'bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-500 text-white shadow-md shadow-rose-500/25'
                  : 'text-slate-500'
              }`}
            >
              拼貼排版
            </button>
            <button
              type="button"
              onClick={() => onChangeHomeMode('convert')}
              className={`flex-1 h-9 px-3 rounded-full text-xs font-semibold transition whitespace-nowrap ${
                homeMode === 'convert'
                  ? 'bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-500 text-white shadow-md shadow-rose-500/25'
                  : 'text-slate-500'
              }`}
            >
              HEIF 轉 JPG 轉檔
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenShortcutModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/80 backdrop-blur-md border border-rose-100 text-xs font-medium text-rose-600 shadow-sm shadow-rose-200/20 hover:bg-white active:scale-95 transition"
          >
            <span>⚡ 一鍵加入 iOS 捷徑 & 使用教學</span>
          </button>
        </div>
      </main>
    );
  }

  const isSplitMode = mainMode === 'grid' && canvases.length > 1;
  const isVerticalFit = mainMode === 'vertical' && verticalPreviewMode === 'fit';
  const isTallVertical =
    mainMode === 'vertical' &&
    !isVerticalFit &&
    Boolean(canvases[0]);
  const isWideHorizontal =
    mainMode === 'horizontal' &&
    canvases[0] &&
    canvases[0].width > canvases[0].height * 1.45;

  const hitTestFreeLayer = (nx: number, ny: number): FreeLayer | null => {
    const ratio = getAspectRatioValue(aspectRatio, 3 / 4);
    const photoMap = new Map(photos.map((p) => [p.id, p]));
    const sorted = [...freeLayers].sort((a, b) => b.zIndex - a.zIndex);

    for (const layer of sorted) {
      const photo = photoMap.get(layer.photoId);
      if (!photo) continue;
      const eff = getEffectiveDimensions(photo);
      const halfW = (layer.baseWidthRatio * layer.scale) / 2;
      const halfH = ((layer.baseWidthRatio * layer.scale * eff.height) / eff.width * ratio) / 2;

      const dx = nx - layer.x;
      const dy = (ny - layer.y) / ratio;
      const rad = (-layer.rotation * Math.PI) / 180;
      const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ry = dx * Math.sin(rad) + dy * Math.cos(rad);

      if (Math.abs(rx) <= halfW && Math.abs(ry * ratio) <= halfH) {
        return layer;
      }
    }
    return null;
  };

  const handleCanvasPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    canvasIdx: number
  ) => {
    if (mainMode !== 'grid' && mainMode !== 'free') return;

    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (mainMode === 'grid') {
      const rects = cellRects[canvasIdx] ?? [];
      const hit = rects.find(
        (r) => nx >= r.x && nx <= r.x + r.w && ny >= r.y && ny <= r.y + r.h
      );
      if (!hit) {
        onSelectCellPhotoId(null);
        return;
      }

      // In split mode, require tap-to-select before panning so horizontal swipe works smoothly
      if (isSplitMode && selectedCellPhotoId !== hit.photoId && pointersRef.current.size === 1) {
        onSelectCellPhotoId(hit.photoId);
        return;
      }

      e.currentTarget.setPointerCapture(e.pointerId);
      onSelectCellPhotoId(hit.photoId);

      const currentTransform = cellTransforms[hit.photoId] ?? {
        scale: 1,
        offsetX: 0,
        offsetY: 0,
      };
      gestureRef.current = {
        type: 'grid',
        photoId: hit.photoId,
        startPointers: Array.from(pointersRef.current.values()),
        startCellTransform: { ...currentTransform },
        rectW: hit.w * rect.width,
        rectH: hit.h * rect.height,
      };
      return;
    }

    if (mainMode === 'free') {
      e.currentTarget.setPointerCapture(e.pointerId);
      const hit = hitTestFreeLayer(nx, ny);
      if (!hit) {
        onSelectFreePhotoId(null);
        gestureRef.current = null;
        return;
      }
      onSelectFreePhotoId(hit.photoId);
      gestureRef.current = {
        type: 'free',
        photoId: hit.photoId,
        startPointers: Array.from(pointersRef.current.values()),
        startFreeLayer: { ...hit },
        rectW: rect.width,
        rectH: rect.height,
      };
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const g = gestureRef.current;
    if (!g) return;

    const currentPts = Array.from(pointersRef.current.values());

    if (g.type === 'grid' && g.startCellTransform) {
      if (currentPts.length === 1 && g.startPointers.length === 1) {
        const dx = currentPts[0].x - g.startPointers[0].x;
        const dy = currentPts[0].y - g.startPointers[0].y;
        const sensitivity = 1 / Math.max(40, Math.min(g.rectW, g.rectH) * 0.45);
        onChangeCellTransform(g.photoId, {
          ...g.startCellTransform,
          offsetX: clamp(g.startCellTransform.offsetX + dx * sensitivity, -1, 1),
          offsetY: clamp(g.startCellTransform.offsetY + dy * sensitivity, -1, 1),
        });
      } else if (currentPts.length >= 2 && g.startPointers.length >= 2) {
        const startDist = Math.hypot(
          g.startPointers[1].x - g.startPointers[0].x,
          g.startPointers[1].y - g.startPointers[0].y
        );
        const currDist = Math.hypot(
          currentPts[1].x - currentPts[0].x,
          currentPts[1].y - currentPts[0].y
        );
        if (startDist > 10) {
          const nextScale = clamp(
            g.startCellTransform.scale * (currDist / startDist),
            1,
            3
          );
          onChangeCellTransform(g.photoId, {
            ...g.startCellTransform,
            scale: nextScale,
          });
        }
      }
      return;
    }

    if (g.type === 'free' && g.startFreeLayer) {
      if (currentPts.length === 1 && g.startPointers.length === 1) {
        const dx = (currentPts[0].x - g.startPointers[0].x) / g.rectW;
        const dy = (currentPts[0].y - g.startPointers[0].y) / g.rectH;
        onChangeFreeLayer(g.photoId, {
          x: clamp(g.startFreeLayer.x + dx, 0.05, 0.95),
          y: clamp(g.startFreeLayer.y + dy, 0.05, 0.95),
        });
      } else if (currentPts.length >= 2 && g.startPointers.length >= 2) {
        const startDist = Math.hypot(
          g.startPointers[1].x - g.startPointers[0].x,
          g.startPointers[1].y - g.startPointers[0].y
        );
        const currDist = Math.hypot(
          currentPts[1].x - currentPts[0].x,
          currentPts[1].y - currentPts[0].y
        );
        const startAngle = Math.atan2(
          g.startPointers[1].y - g.startPointers[0].y,
          g.startPointers[1].x - g.startPointers[0].x
        );
        const currAngle = Math.atan2(
          currentPts[1].y - currentPts[0].y,
          currentPts[1].x - currentPts[0].x
        );
        const deltaDeg = ((currAngle - startAngle) * 180) / Math.PI;
        const scaleRatio = startDist > 10 ? currDist / startDist : 1;

        onChangeFreeLayer(g.photoId, {
          scale: clamp(g.startFreeLayer.scale * scaleRatio, 0.25, 3),
          rotation: g.startFreeLayer.rotation + deltaDeg,
        });
      }
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size === 0) {
      gestureRef.current = null;
    } else if (gestureRef.current) {
      // Reset baseline for remaining pointer
      const g = gestureRef.current;
      g.startPointers = Array.from(pointersRef.current.values());
      if (g.type === 'grid') {
        g.startCellTransform = {
          ...(cellTransforms[g.photoId] ?? { scale: 1, offsetX: 0, offsetY: 0 }),
        };
      } else if (g.type === 'free') {
        const l = freeLayers.find((item) => item.photoId === g.photoId);
        if (l) g.startFreeLayer = { ...l };
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>, canvasIdx: number) => {
    if (mainMode === 'grid') {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      const rects = cellRects[canvasIdx] ?? [];
      const hit = rects.find(
        (r) => nx >= r.x && nx <= r.x + r.w && ny >= r.y && ny <= r.y + r.h
      );
      if (!hit) return;
      const prev = cellTransforms[hit.photoId] ?? { scale: 1, offsetX: 0, offsetY: 0 };
      const nextScale = clamp(prev.scale - e.deltaY * 0.0015, 1, 3);
      onChangeCellTransform(hit.photoId, { ...prev, scale: nextScale });
    } else if (mainMode === 'free' && selectedFreePhotoId) {
      const layer = freeLayers.find((l) => l.photoId === selectedFreePhotoId);
      if (!layer) return;
      if (e.shiftKey) {
        onChangeFreeLayer(layer.photoId, {
          rotation: layer.rotation + e.deltaY * 0.15,
        });
      } else {
        onChangeFreeLayer(layer.photoId, {
          scale: clamp(layer.scale - e.deltaY * 0.0015, 0.25, 3),
        });
      }
    }
  };

  const selectedFreeLayer =
    mainMode === 'free'
      ? freeLayers.find((l) => l.photoId === selectedFreePhotoId) ?? null
      : null;

  const freeLayerBoxStyle = (() => {
    if (!selectedFreeLayer) return null;
    const photo = photos.find((p) => p.id === selectedFreeLayer.photoId);
    if (!photo) return null;
    const ratio = getAspectRatioValue(aspectRatio, 3 / 4);
    const eff = getEffectiveDimensions(photo);
    const widthPct = selectedFreeLayer.baseWidthRatio * selectedFreeLayer.scale * 100;
    const heightPct =
      ((selectedFreeLayer.baseWidthRatio * selectedFreeLayer.scale * eff.height) /
        eff.width) *
      ratio *
      100;
    return {
      left: `${selectedFreeLayer.x * 100}%`,
      top: `${selectedFreeLayer.y * 100}%`,
      width: `${widthPct}%`,
      height: `${heightPct}%`,
      transform: `translate(-50%, -50%) rotate(${selectedFreeLayer.rotation}deg)`,
    };
  })();

  return (
    <main className="relative flex-1 min-h-0 flex flex-col items-center justify-center overflow-hidden">
      {/* Split mode top badge */}
      {isSplitMode && (
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-full bg-rose-500/90 text-white text-[11px] font-medium shadow-sm shadow-rose-300/50 backdrop-blur-xs pointer-events-none">
          拆分輸出：第 {safeActiveSlide + 1} / {canvases.length} 張（左右滑動檢視）
        </div>
      )}

      {/* Preview container */}
      <div
        ref={scrollRef}
        onScroll={(e) => {
          if (!isSplitMode) return;
          const el = e.currentTarget;
          const idx = Math.round(el.scrollLeft / Math.max(1, el.clientWidth * 0.75));
          setActiveSlide(clamp(idx, 0, canvases.length - 1));
        }}
        className={`w-full h-full flex ${
          isSplitMode
            ? 'flex-row overflow-x-auto snap-x snap-mandatory items-center px-6 gap-4 no-scrollbar'
            : isTallVertical
              ? 'flex-col overflow-y-auto items-center justify-start py-3 px-3'
              : isWideHorizontal
                ? 'flex-row overflow-x-auto items-center px-4 py-4'
                : 'items-center justify-center p-3'
        }`}
      >
        {canvases.map((canvas, idx) => {
          const touchClass =
            mainMode === 'free' || (mainMode === 'grid' && !isSplitMode)
              ? 'touch-none'
              : mainMode === 'grid' && isSplitMode && selectedCellPhotoId
                ? 'touch-none'
                : '';

          return (
            <div
              key={idx}
              onPointerDown={(e) => handleCanvasPointerDown(e, idx)}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              onWheel={(e) => handleWheel(e, idx)}
              className={`relative shrink-0 ${
                isSplitMode
                  ? 'snap-center w-[84%] sm:w-[60%] max-w-md h-full py-6 flex items-center justify-center'
                  : isTallVertical
                    ? 'mx-auto block'
                    : isVerticalFit
                      ? 'max-h-full max-w-full flex items-center justify-center'
                      : !isWideHorizontal
                        ? 'max-w-full max-h-full flex items-center justify-center'
                        : 'flex items-center justify-center'
              } ${touchClass}`}
              style={
                isVerticalFit
                  ? {
                      aspectRatio: `${canvas.width} / ${canvas.height}`,
                      height: canvas.height >= canvas.width ? '100%' : 'auto',
                      width: canvas.width > canvas.height ? '100%' : 'auto',
                      maxHeight: '100%',
                      maxWidth: '100%',
                    }
                  : !isSplitMode && !isTallVertical && !isWideHorizontal
                    ? {
                        aspectRatio: `${canvas.width} / ${canvas.height}`,
                        maxHeight: '100%',
                        maxWidth: '100%',
                      }
                    : isTallVertical
                      ? {
                          width: `${verticalZoomPct}%`,
                          maxWidth: '460px',
                        }
                      : undefined
              }
            >
              <CanvasMirror
                source={canvas}
                className={`block shadow-md ${
                  isSplitMode
                    ? 'max-w-full max-h-full w-auto h-auto object-contain'
                    : isVerticalFit
                      ? 'max-w-full max-h-full w-auto h-auto object-contain'
                      : isTallVertical
                        ? 'w-full h-auto'
                        : isWideHorizontal
                          ? 'h-[230px] sm:h-[300px] w-auto'
                          : 'w-full h-full object-contain'
                }`}
              />

              {/* Photo scroll-into-view anchors for vertical/horizontal/grid */}
              {(cellRects[idx] ?? []).map((r) => (
                <div
                  key={`anchor-${r.photoId}-${r.cellIndex}`}
                  ref={(el) => {
                    if (el) {
                      photoAnchorRefs.current.set(r.photoId, el);
                    } else {
                      photoAnchorRefs.current.delete(r.photoId);
                    }
                  }}
                  className={`pointer-events-none absolute ${
                    selectedPhotoId === r.photoId && mainMode !== 'grid'
                      ? 'ring-2 ring-inset ring-neutral-900/70'
                      : ''
                  }`}
                  style={{
                    left: `${r.x * 100}%`,
                    top: `${r.y * 100}%`,
                    width: `${r.w * 100}%`,
                    height: `${r.h * 100}%`,
                  }}
                />
              ))}

              {/* Selected cell highlight in Grid mode */}
              {mainMode === 'grid' &&
                selectedCellPhotoId &&
                (cellRects[idx] ?? [])
                  .filter((r) => r.photoId === selectedCellPhotoId)
                  .map((r) => (
                    <div
                      key={r.photoId}
                      className="pointer-events-none absolute border-2 border-neutral-900 ring-2 ring-white/80 rounded-xs"
                      style={{
                        left: `${r.x * 100}%`,
                        top: `${r.y * 100}%`,
                        width: `${r.w * 100}%`,
                        height: `${r.h * 100}%`,
                      }}
                    />
                  ))}

              {/* Selected layer highlight in Free mode */}
              {mainMode === 'free' && freeLayerBoxStyle && (
                <div
                  className="pointer-events-none absolute border-2 border-neutral-900 ring-1 ring-white/90"
                  style={freeLayerBoxStyle}
                />
              )}

              {/* 9:16 IG Stories / Threads Safe Area Guide Overlay (preview only, never exported) */}
              {aspectRatio === '9:16' && showSafeArea && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                  <div
                    className="absolute inset-x-0 top-0 border-b border-dashed border-rose-500/80 bg-rose-500/5 flex items-end justify-center pb-1"
                    style={{ height: '13%' }}
                  >
                    <span className="text-[9px] font-medium text-rose-600/90 bg-white/80 px-1.5 rounded">
                      上方頭像 / 狀態列安全區
                    </span>
                  </div>
                  <div
                    className="absolute inset-x-0 bottom-0 border-t border-dashed border-rose-500/80 bg-rose-500/5 flex items-start justify-center pt-1"
                    style={{ height: '20%' }}
                  >
                    <span className="text-[9px] font-medium text-rose-600/90 bg-white/80 px-1.5 rounded">
                      下方互動 / 訊息欄安全區
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Split mode dots */}
      {isSplitMode && (
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
          {canvases.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`切換到第 ${idx + 1} 張`}
              onClick={() => {
                setActiveSlide(idx);
                if (scrollRef.current) {
                  scrollRef.current.scrollTo({
                    left: idx * scrollRef.current.clientWidth * 0.84,
                    behavior: 'smooth',
                  });
                }
              }}
              className={`h-1.5 rounded-full transition-all ${
                safeActiveSlide === idx
                  ? 'w-5 bg-neutral-900'
                  : 'w-1.5 bg-neutral-400/60'
              }`}
            />
          ))}
        </div>
      )}
    </main>
  );
}
