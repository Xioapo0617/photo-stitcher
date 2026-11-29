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
  onReselectFiles,
  onAddFiles,
  onExport,
}: TopBarProps) {
  return (
    <header className="shrink-0 h-13 px-3 bg-white border-b border-neutral-200/80 flex items-center justify-between gap-2 z-20">
      <div className="flex items-center gap-1.5">
        {hasPhotos ? (
          <>
            <label className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200/80 active:scale-95 transition cursor-pointer">
              <IconRefresh className="w-3.5 h-3.5" />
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
            <label className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200/80 active:scale-95 transition cursor-pointer">
              <IconImagePlus className="w-3.5 h-3.5" />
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
            <span className="hidden sm:inline-block ml-1 text-xs text-neutral-400">
              {photoCount} 張
            </span>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold tracking-tight text-neutral-900">
              長圖拼貼
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-500">
              純前端高畫質
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        {hasPhotos && (
          <div className="inline-flex items-center bg-neutral-100 rounded-full p-0.5">
            <button
              type="button"
              onClick={() => onChangeExportFormat('jpeg')}
              className={`px-2 py-1 rounded-full text-[11px] font-medium transition ${
                exportFormat === 'jpeg'
                  ? 'bg-white text-neutral-900 shadow-2xs'
                  : 'text-neutral-500'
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
                  ? 'bg-white text-neutral-900 shadow-2xs'
                  : 'text-neutral-500'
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
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-neutral-900 text-white shadow-sm hover:bg-neutral-800 active:scale-95 disabled:opacity-35 disabled:pointer-events-none transition"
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
