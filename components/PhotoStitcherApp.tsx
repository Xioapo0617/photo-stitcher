'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomTabs } from '@/components/BottomTabs';
import { ControlPanel } from '@/components/ControlPanel';
import { ConvertWorkspace } from '@/components/ConvertWorkspace';
import { PreviewArea } from '@/components/PreviewArea';
import { ShortcutModal } from '@/components/ShortcutModal';
import { ThumbnailStrip } from '@/components/ThumbnailStrip';
import { TopBar } from '@/components/TopBar';
import {
  exportAndSaveCanvases,
  renderCollage,
  RenderResult,
} from '@/lib/canvasRenderer';
import { getLayoutsForCount } from '@/lib/gridLayouts';
import { convertImageFile, isConvertibleFile, isHeifFile } from '@/lib/imageConvert';
import { consumeSharedFiles } from '@/lib/shareStorage';
import {
  DEFAULT_SOCIAL_DATE,
  DEFAULT_SOCIAL_TITLE,
} from '@/lib/socialTemplates';
import {
  CellTransform,
  ExportFormat,
  FreeLayer,
  GridLayout,
  HomeMode,
  HorizontalSettings,
  MainRenderMode,
  PhotoItem,
  PosterSettings,
  RotationDeg,
  SocialSettings,
  TabMode,
  VerticalSettings,
} from '@/types/collage';

async function loadImageFile(sourceFile: File): Promise<PhotoItem> {
  // HEIC/HEIF photos (e.g. from iPhone) cannot be decoded by every browser;
  // convert them to JPEG in the background first so they load like any photo.
  let file = sourceFile;
  if (isHeifFile(sourceFile)) {
    const { blob } = await convertImageFile(sourceFile, {
      format: 'jpeg',
      quality: 0.92,
      maxWidth: null,
    });
    const baseName = sourceFile.name.replace(/\.[^.]+$/, '') || 'photo';
    file = new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        file,
        url,
        img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        rotation: 0,
        flipH: false,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`無法讀取圖片：${file.name}`));
    };
    img.src = url;
  });
}

function buildDefaultFreeLayers(
  photos: PhotoItem[],
  existing: FreeLayer[]
): FreeLayer[] {
  const existingMap = new Map(existing.map((l) => [l.photoId, l]));
  const total = Math.max(1, photos.length);
  const cols = total <= 1 ? 1 : total <= 4 ? 2 : 3;

  return photos.map((photo, idx) => {
    const prev = existingMap.get(photo.id);
    if (prev) return prev;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const rows = Math.ceil(total / cols);
    return {
      photoId: photo.id,
      x: (col + 0.5) / cols,
      y: (row + 0.5) / Math.max(1, rows),
      baseWidthRatio: total === 1 ? 0.65 : total <= 4 ? 0.44 : 0.32,
      scale: 1,
      rotation: 0,
      zIndex: idx + 1,
    };
  });
}

export function PhotoStitcherApp() {
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabMode>('vertical');
  const [mainMode, setMainMode] = useState<MainRenderMode>('vertical');

  const [vertical, setVertical] = useState<VerticalSettings>({
    cropTopPct: 0,
    cropBottomPct: 0,
    gap: 0,
    gapColor: '#FFFFFF',
    previewMode: 'detail',
    previewZoomPct: 100,
  });

  const [horizontal, setHorizontal] = useState<HorizontalSettings>({
    gap: 0,
    gapColor: '#FFFFFF',
  });

  const [poster, setPoster] = useState<PosterSettings>({
    aspectRatio: 'auto',
    fitMode: 'cover',
    showSafeArea: true,
    outerPadding: 0,
    innerGap: 8,
    borderRadius: 0,
    backgroundId: 'white',
  });

  const [social, setSocial] = useState<SocialSettings>({
    templateId: 'photo-dump',
    ratio: '9:16',
    title: DEFAULT_SOCIAL_TITLE,
    dateText: DEFAULT_SOCIAL_DATE,
    shuffleSeed: 0,
  });

  const [exportFormat, setExportFormat] = useState<ExportFormat>('jpeg');
  const [dpr, setDpr] = useState<number>(2);
  const [isShortcutModalOpen, setIsShortcutModalOpen] = useState<boolean>(false);
  const [showShortcutFallback, setShowShortcutFallback] = useState<boolean>(false);

  useEffect(() => {
    const updateDpr = () => {
      setDpr(Math.min(window.devicePixelRatio || 1, 3));
    };
    updateDpr();
    window.addEventListener('resize', updateDpr);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    return () => window.removeEventListener('resize', updateDpr);
  }, []);

  const [selectedGridLayoutId, setSelectedGridLayoutId] = useState<string>('4-2x2');
  const [cellTransforms, setCellTransforms] = useState<Record<string, CellTransform>>({});
  const [selectedCellPhotoId, setSelectedCellPhotoId] = useState<string | null>(null);

  const [freeLayers, setFreeLayers] = useState<FreeLayer[]>([]);
  const [selectedFreePhotoId, setSelectedFreePhotoId] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Home screen mode: 'collage' enters the editor, 'convert' opens the batch converter
  const [homeMode, setHomeMode] = useState<HomeMode>('collage');
  const [converterFiles, setConverterFiles] = useState<File[]>([]);
  const [converterOpen, setConverterOpen] = useState(false);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  // Revoke object URLs on unmount
  const photosRef = useRef<PhotoItem[]>([]);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(() => {
    return () => {
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, []);

  const availableGridLayouts = useMemo(
    () => getLayoutsForCount(photos.length),
    [photos.length]
  );

  const selectedGridLayout: GridLayout = useMemo(() => {
    return (
      availableGridLayouts.find((l) => l.id === selectedGridLayoutId) ??
      availableGridLayouts[0]
    );
  }, [availableGridLayouts, selectedGridLayoutId]);

  const handleFilesSelected = useCallback(
    async (fileList: File[], mode: 'replace' | 'append') => {
      const imageFiles = fileList.filter(
        (f) => !f.type || f.type.startsWith('image/') || isHeifFile(f)
      );
      if (imageFiles.length === 0) {
        showToast('未偵測到支援的圖片格式');
        return;
      }

      setIsLoadingPhotos(true);
      try {
        const results = await Promise.allSettled(imageFiles.map(loadImageFile));
        const loaded = results
          .filter(
            (r): r is PromiseFulfilledResult<PhotoItem> => r.status === 'fulfilled'
          )
          .map((r) => r.value);

        if (loaded.length === 0) {
          showToast('圖片無法解碼，請改選 JPG / PNG 圖片');
          return;
        }

        const nextPhotos =
          mode === 'replace' ? loaded : [...photosRef.current, ...loaded];

        if (mode === 'replace') {
          photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
          setSelectedPhotoId(null);
          setSelectedCellPhotoId(null);
          setSelectedFreePhotoId(null);
          setCellTransforms({});
        }

        setPhotos(nextPhotos);
        setFreeLayers((prevLayers) => buildDefaultFreeLayers(nextPhotos, prevLayers));

        if (loaded.length < imageFiles.length) {
          showToast(`已載入 ${loaded.length} 張，${imageFiles.length - loaded.length} 張無法讀取`);
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : '圖片載入失敗');
      } finally {
        setIsLoadingPhotos(false);
      }
    },
    [showToast]
  );

  // Home screen intake: route picked files by the selected home mode
  const handleHomePickFiles = useCallback(
    (files: File[]) => {
      if (homeMode === 'convert') {
        const convertible = files.filter(isConvertibleFile);
        if (convertible.length === 0) {
          showToast('未偵測到支援的圖片格式');
          return;
        }
        setConverterFiles(convertible);
        setConverterOpen(true);
        return;
      }
      void handleFilesSelected(files, 'replace');
    },
    [homeMode, handleFilesSelected, showToast]
  );

  const handleDropFiles = useCallback(
    (files: File[]) => {
      if (photosRef.current.length === 0) {
        handleHomePickFiles(files);
      } else {
        void handleFilesSelected(files, 'append');
      }
    },
    [handleFilesSelected, handleHomePickFiles]
  );

  // Global paste listener for multi-image paste
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      const files: File[] = [];
      if (items) {
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.startsWith('image/')) {
            const file = items[i].getAsFile();
            if (file) files.push(file);
          }
        }
      }
      if (files.length === 0 && e.clipboardData?.files?.length) {
        files.push(
          ...Array.from(e.clipboardData.files).filter((f) =>
            f.type.startsWith('image/')
          )
        );
      }
      if (files.length > 0) {
        e.preventDefault();
        void handleFilesSelected(
          files,
          photosRef.current.length > 0 ? 'append' : 'replace'
        );
        showToast(`已從剪貼簿貼上 ${files.length} 張圖片`);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleFilesSelected, showToast]);

  const handleImportFromClipboard = useCallback(
    async (silent = false) => {
      if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
        if (silent) {
          setShowShortcutFallback(true);
        } else {
          showToast('此瀏覽器不支援直接讀取剪貼簿，請長按貼上或從相簿選取');
        }
        return;
      }
      try {
        const clipboardItems = await navigator.clipboard.read();
        const files: File[] = [];
        for (const item of clipboardItems) {
          const imageType = item.types.find((t) => t.startsWith('image/'));
          if (imageType) {
            const blob = await item.getType(imageType);
            const ext = imageType.split('/')[1]?.split('+')[0] || 'png';
            files.push(
              new File([blob], `shortcut-${Date.now()}-${files.length}.${ext}`, {
                type: imageType,
              })
            );
          }
        }
        if (files.length === 0) {
          if (silent) {
            setShowShortcutFallback(true);
          } else {
            showToast('剪貼簿中沒有圖片，請先從捷徑複製照片');
          }
          return;
        }
        setShowShortcutFallback(false);
        await handleFilesSelected(files, 'replace');
        showToast(`已從捷徑自動匯入 ${files.length} 張照片`);
      } catch {
        if (silent) {
          setShowShortcutFallback(true);
        } else {
          showToast('無法讀取剪貼簿，請允許貼上權限或改用相簿選取');
        }
      }
    },
    [handleFilesSelected, showToast]
  );

  // Auto-import ONLY on ?from=share or ?from=shortcut, and immediately clean URL
  const autoImportedRef = useRef(false);
  useEffect(() => {
    if (autoImportedRef.current) return;
    autoImportedRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const fromParam = params.get('from');
    const isShared = params.get('shared') === '1' || fromParam === 'share';

    if (isShared) {
      void (async () => {
        try {
          const sharedFiles = await consumeSharedFiles();
          if (sharedFiles.length > 0) {
            await handleFilesSelected(sharedFiles, 'replace');
            showToast(`已自動匯入 ${sharedFiles.length} 張分享照片`);
          }
        } catch {
          // Ignore IDB errors
        } finally {
          window.history.replaceState({}, '', '/');
        }
      })();
    } else if (fromParam === 'shortcut') {
      queueMicrotask(() => {
        void handleImportFromClipboard(true).finally(() => {
          window.history.replaceState({}, '', '/');
        });
      });
    }
  }, [handleFilesSelected, handleImportFromClipboard, showToast]);

  // 「海報邊框」不是獨立版型，而是套在一般版型（直拼／橫拼／宮格／自由）上的外框設定，
  // 記住最近一次使用的一般版型，供從社群模板切回海報邊框時還原。
  const lastLayoutModeRef = useRef<MainRenderMode>('vertical');

  const handleChangeTab = (tab: TabMode) => {
    setActiveTab(tab);
    if (tab === 'poster') {
      // renderSocial 完全不讀 poster 設定：若從社群模板切過來，mainMode 會卡在
      // 'social'，預覽永遠停在社群模板、海報的邊框／圓角／背景／比例調整全數無效，
      // 匯出也會存成社群模板。先回到上一個一般版型，海報外框才有版型可以套用。
      if (mainMode === 'social') {
        setMainMode(lastLayoutModeRef.current);
      }
      return;
    }
    setMainMode(tab);
    if (tab !== 'social') {
      lastLayoutModeRef.current = tab;
    }
  };

  const handleMovePhoto = (id: string, dir: -1 | 1) => {
    setPhotos((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleRotatePhoto = (id: string) => {
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, rotation: (((p.rotation + 90) % 360) as RotationDeg) }
          : p
      )
    );
  };

  const handleFlipPhoto = (id: string) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, flipH: !p.flipH } : p))
    );
  };

  const handleDeletePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((p) => p.id !== id);
    });
    setFreeLayers((prev) => prev.filter((l) => l.photoId !== id));
    if (selectedPhotoId === id) setSelectedPhotoId(null);
    if (selectedCellPhotoId === id) setSelectedCellPhotoId(null);
    if (selectedFreePhotoId === id) setSelectedFreePhotoId(null);
  };

  const handleChangeCellTransform = (photoId: string, next: CellTransform) => {
    setCellTransforms((prev) => ({ ...prev, [photoId]: next }));
  };

  const handleChangeFreeLayer = (photoId: string, patch: Partial<FreeLayer>) => {
    setFreeLayers((prev) =>
      prev.map((l) => (l.photoId === photoId ? { ...l, ...patch } : l))
    );
  };

  const handleMoveFreeLayerOrder = (photoId: string, dir: 'up' | 'down') => {
    setFreeLayers((prev) => {
      const sorted = [...prev].sort((a, b) => a.zIndex - b.zIndex);
      const idx = sorted.findIndex((l) => l.photoId === photoId);
      if (idx < 0) return prev;
      const swapIdx = dir === 'up' ? idx + 1 : idx - 1;
      if (swapIdx < 0 || swapIdx >= sorted.length) return prev;
      const tempZ = sorted[idx].zIndex;
      sorted[idx] = { ...sorted[idx], zIndex: sorted[swapIdx].zIndex };
      sorted[swapIdx] = { ...sorted[swapIdx], zIndex: tempZ };
      return sorted;
    });
  };

  // Live preview render at Retina DPR for sharp text & details
  const previewResult: RenderResult = useMemo(() => {
    return renderCollage({
      mode: mainMode,
      photos,
      vertical,
      horizontal,
      poster,
      gridLayout: selectedGridLayout,
      cellTransforms,
      freeLayers,
      social,
      previewDpr: dpr,
    });
  }, [
    mainMode,
    photos,
    vertical,
    horizontal,
    poster,
    selectedGridLayout,
    cellTransforms,
    freeLayers,
    social,
    dpr,
  ]);

  const handleExport = async () => {
    if (photos.length === 0 || isExporting) return;
    setIsExporting(true);
    try {
      // Allow UI to show loading state before heavy offscreen canvas work
      await new Promise((r) => setTimeout(r, 30));
      const fullRes = renderCollage({
        mode: mainMode,
        photos,
        vertical,
        horizontal,
        poster,
        gridLayout: selectedGridLayout,
        cellTransforms,
        freeLayers,
        social,
      });
      const result = await exportAndSaveCanvases(
        fullRes.canvases,
        mainMode === 'social' ? 'social' : 'stitch',
        exportFormat
      );
      if (result.method !== 'cancelled') {
        showToast(`已儲存 ${result.count} 張圖片`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : '匯出失敗，請重試');
    } finally {
      setIsExporting(false);
    }
  };

  const selectedFreeLayer = useMemo(
    () => freeLayers.find((l) => l.photoId === selectedFreePhotoId) ?? null,
    [freeLayers, selectedFreePhotoId]
  );

  const splitCount = mainMode === 'grid' ? selectedGridLayout.splitCount : 1;

  return (
    <div className="relative h-[100dvh] w-full flex flex-col bg-gradient-to-br from-[#FFF7ED] via-[#FDF2F8] to-[#F5F3FF] text-slate-800 overflow-hidden select-none">
      {/* Subtle pastel ambient glows */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-orange-200/35 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-24 w-72 h-72 rounded-full bg-violet-200/35 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 w-80 h-80 rounded-full bg-rose-200/30 blur-3xl" />
      {converterOpen ? (
        <ConvertWorkspace
          initialFiles={converterFiles}
          onBackHome={() => setConverterOpen(false)}
          onSendToEditor={(files) => {
            setConverterOpen(false);
            void handleFilesSelected(files, 'replace');
          }}
          showToast={showToast}
        />
      ) : (
        <>
      <TopBar
        hasPhotos={photos.length > 0}
        photoCount={photos.length}
        splitCount={splitCount}
        exportFormat={exportFormat}
        isExporting={isExporting}
        onChangeExportFormat={setExportFormat}
        onOpenShortcutModal={() => setIsShortcutModalOpen(true)}
        onReselectFiles={(files) => void handleFilesSelected(files, 'replace')}
        onAddFiles={(files) => void handleFilesSelected(files, 'append')}
        onExport={() => void handleExport()}
      />

      <PreviewArea
        photos={photos}
        mainMode={mainMode}
        canvases={previewResult.canvases}
        cellRects={previewResult.cellRects}
        aspectRatio={mainMode === 'social' ? 'auto' : poster.aspectRatio}
        showSafeArea={mainMode === 'social' ? false : poster.showSafeArea}
        selectedPhotoId={selectedPhotoId}
        verticalPreviewMode={vertical.previewMode}
        verticalZoomPct={vertical.previewZoomPct}
        cellTransforms={cellTransforms}
        selectedCellPhotoId={selectedCellPhotoId}
        onSelectCellPhotoId={setSelectedCellPhotoId}
        onChangeCellTransform={handleChangeCellTransform}
        freeLayers={freeLayers}
        selectedFreePhotoId={selectedFreePhotoId}
        onSelectFreePhotoId={setSelectedFreePhotoId}
        onChangeFreeLayer={handleChangeFreeLayer}
        isLoadingPhotos={isLoadingPhotos}
        isFromShortcut={showShortcutFallback}
        homeMode={homeMode}
        onChangeHomeMode={setHomeMode}
        onImportFromClipboard={() => void handleImportFromClipboard(false)}
        onOpenShortcutModal={() => setIsShortcutModalOpen(true)}
        onPickFiles={handleHomePickFiles}
        onDropFiles={handleDropFiles}
      />

      {photos.length > 0 && (
        <>
          <ThumbnailStrip
            photos={photos}
            selectedPhotoId={selectedPhotoId}
            onSelectPhoto={setSelectedPhotoId}
            onMovePhoto={handleMovePhoto}
            onRotatePhoto={handleRotatePhoto}
            onFlipPhoto={handleFlipPhoto}
            onDeletePhoto={handleDeletePhoto}
          />

          <ControlPanel
            activeTab={activeTab}
            vertical={vertical}
            onChangeVertical={setVertical}
            horizontal={horizontal}
            onChangeHorizontal={setHorizontal}
            poster={poster}
            onChangePoster={setPoster}
            availableGridLayouts={availableGridLayouts}
            selectedGridLayout={selectedGridLayout}
            onSelectGridLayout={(layout) => {
              setSelectedGridLayoutId(layout.id);
              setSelectedCellPhotoId(null);
            }}
            selectedCellPhotoId={selectedCellPhotoId}
            cellTransforms={cellTransforms}
            onChangeCellTransform={handleChangeCellTransform}
            selectedFreeLayer={selectedFreeLayer}
            onChangeFreeLayer={handleChangeFreeLayer}
            onMoveFreeLayerOrder={handleMoveFreeLayerOrder}
            social={social}
            onChangeSocial={setSocial}
            photoCount={photos.length}
          />

          <BottomTabs activeTab={activeTab} onChangeTab={handleChangeTab} />
        </>
      )}
        </>
      )}

      <ShortcutModal
        open={isShortcutModalOpen}
        onClose={() => setIsShortcutModalOpen(false)}
      />

      {/* Toast notification */}
      {toastMessage && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-gradient-to-r from-rose-500 to-violet-500 text-white text-xs font-medium shadow-lg shadow-rose-300/40 backdrop-blur-xs pointer-events-none">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
