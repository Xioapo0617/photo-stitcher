'use client';

import React from 'react';
import { IconDownload, IconImagePlus, IconRefresh } from '@/components/Icons';
import { ExportFormat } from '@/types/collage';

interface TopBarProps {
  hasPhotos: boolean;
  photoCount: number;
  splitCount: number;
  exportFormat: ExportFormat;
  isExporting: boolean;
  onChangeExportFormat: (fmt: ExportFormat) => void;
  onOpenShortcutModal: () => void;
  onReselectFiles: (files: File[]) => void;
  onAddFiles: (files: File[]) => void;
  onExport: () => void;
}

export function TopBar({
  hasPhotos,
  photoCount,
  splitCount,
  exportFormat,
  isExporting,
  onChangeExportFormat,
  onOpenShortcutModal,
  onReselectFiles,
  onAddFiles,
  onExport,
}: TopBarProps) {
  return (
    <header className="shrink-0 h-13 px-3.5 bg-white/75 backdrop-blur-md border-b border-rose-100/80 shadow-xs shadow-rose-200/20 flex items-center justify-between gap-2 z-20">
      <div className="flex items-center gap-1.5">
        {hasPhotos ? (
          <>
            <label className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium text-slate-700 bg-rose-50/90 border border-rose-100 hover:bg-rose-100/80 active:scale-95 transition cursor-pointer">
              <IconRefresh className="w-3.5 h-3.5 text-rose-500" />
              <span>重選</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  const files = e.target.files ? Array.from(e.target.files) : [];
                  e.target.value = '';
                  if (files.length > 0) {
                    onReselectFiles(files);
                  }
                }}
              />
            </label>
            <label className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium text-slate-700 bg-violet-50/90 border border-violet-100 hover:bg-violet-100/80 active:scale-95 transition cursor-pointer">
              <IconImagePlus className="w-3.5 h-3.5 text-violet-500" />
              <span>新增圖片</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  const files = e.target.files ? Array.from(e.target.files) : [];
                  e.target.value = '';
                  if (files.length > 0) {
                    onAddFiles(files);
                  }
                }}
              />
            </label>
            <span className="hidden sm:inline-block ml-1 text-xs text-slate-400">
              {photoCount} 張
            </span>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-base font-bold tracking-tight bg-gradient-to-r from-orange-500 via-rose-500 to-violet-600 bg-clip-text text-transparent">
              小蔡の拼貼空間
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenShortcutModal}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium text-rose-600 bg-rose-50/90 border border-rose-100 hover:bg-rose-100/80 active:scale-95 transition"
        >
          <span>捷徑 / 教學</span>
        </button>

        {hasPhotos && (
          <div className="inline-flex items-center bg-rose-50/80 border border-rose-100/80 rounded-full p-0.5">
            <button
              type="button"
              onClick={() => onChangeExportFormat('jpeg')}
              className={`px-2 py-1 rounded-full text-[11px] font-medium transition ${
                exportFormat === 'jpeg'
                  ? 'bg-white text-rose-600 shadow-2xs'
                  : 'text-slate-500'
              }`}
              title="高品質 JPG (0.92)"
            >
              JPG
            </button>
            <button
              type="button"
              onClick={() => onChangeExportFormat('png')}
              className={`px-2 py-1 rounded-full text-[11px] font-medium transition ${
                exportFormat === 'png'
                  ? 'bg-white text-rose-600 shadow-2xs'
                  : 'text-slate-500'
              }`}
              title="無損 PNG"
            >
              PNG
            </button>
          </div>
        )}

        <button
          type="button"
          disabled={!hasPhotos || isExporting}
          onClick={onExport}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-500 text-white shadow-md shadow-rose-500/25 hover:brightness-105 active:scale-95 disabled:opacity-40 disabled:pointer-events-none transition"
        >
          <IconDownload className="w-3.5 h-3.5" />
          <span>
            {isExporting
              ? '處理中...'
              : splitCount > 1
                ? `儲存 (${splitCount}張)`
                : '儲存'}
          </span>
        </button>
      </div>
    </header>
  );
}
