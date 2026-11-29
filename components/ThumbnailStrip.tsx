'use client';

import React from 'react';
import {
  IconArrowLeft,
  IconArrowRight,
  IconFlipH,
  IconRotate,
  IconTrash,
} from '@/components/Icons';
import { PhotoItem } from '@/types/collage';

interface ThumbnailStripProps {
  photos: PhotoItem[];
  selectedPhotoId: string | null;
  onSelectPhoto: (id: string | null) => void;
  onMovePhoto: (id: string, direction: -1 | 1) => void;
  onRotatePhoto: (id: string) => void;
  onFlipPhoto: (id: string) => void;
  onDeletePhoto: (id: string) => void;
}

export function ThumbnailStrip({
  photos,
  selectedPhotoId,
  onSelectPhoto,
  onMovePhoto,
  onRotatePhoto,
  onFlipPhoto,
  onDeletePhoto,
}: ThumbnailStripProps) {
  if (photos.length === 0) return null;

  const selectedIdx = photos.findIndex((p) => p.id === selectedPhotoId);
  const selectedPhoto = selectedIdx >= 0 ? photos[selectedIdx] : null;

  return (
    <div className="shrink-0 bg-white/75 backdrop-blur-md border-t border-rose-100/80 shadow-xs shadow-rose-200/20 px-3 py-2 flex flex-col gap-2">
      {/* Action bar for selected photo */}
      {selectedPhoto && (
        <div className="flex items-center justify-between gap-1 bg-rose-50/80 border border-rose-100/80 rounded-2xl px-2 py-1">
          <span className="text-[11px] font-medium text-rose-700 pl-1">
            第 {selectedIdx + 1} 張
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={selectedIdx <= 0}
              onClick={() => onMovePhoto(selectedPhoto.id, -1)}
              className="inline-flex items-center gap-0.5 px-2 py-1 rounded-xl text-[11px] font-medium text-slate-700 bg-white shadow-2xs shadow-rose-200/30 disabled:opacity-35 active:scale-95 transition"
              title="上移順序"
            >
              <IconArrowLeft className="w-3.5 h-3.5" />
              <span>上移</span>
            </button>
            <button
              type="button"
              disabled={selectedIdx >= photos.length - 1}
              onClick={() => onMovePhoto(selectedPhoto.id, 1)}
              className="inline-flex items-center gap-0.5 px-2 py-1 rounded-xl text-[11px] font-medium text-slate-700 bg-white shadow-2xs shadow-rose-200/30 disabled:opacity-35 active:scale-95 transition"
              title="下移順序"
            >
              <span>下移</span>
              <IconArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onRotatePhoto(selectedPhoto.id)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] font-medium text-slate-700 bg-white shadow-2xs shadow-rose-200/30 active:scale-95 transition"
              title="旋轉 90°"
            >
              <IconRotate className="w-3.5 h-3.5" />
              <span>90°</span>
            </button>
            <button
              type="button"
              onClick={() => onFlipPhoto(selectedPhoto.id)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] font-medium text-slate-700 bg-white shadow-2xs shadow-rose-200/30 active:scale-95 transition"
              title="水平翻轉"
            >
              <IconFlipH className="w-3.5 h-3.5" />
              <span>翻轉</span>
            </button>
            <button
              type="button"
              onClick={() => onDeletePhoto(selectedPhoto.id)}
              className="inline-flex items-center justify-center p-1.5 rounded-xl text-rose-500 bg-white shadow-2xs shadow-rose-200/30 active:scale-95 transition"
              title="刪除圖片"
            >
              <IconTrash className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Horizontal thumbnail list */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        {photos.map((photo, index) => {
          const isSelected = photo.id === selectedPhotoId;
          return (
            <button
              key={photo.id}
              type="button"
              onClick={() => onSelectPhoto(isSelected ? null : photo.id)}
              className={`relative shrink-0 w-12 h-12 rounded-xl overflow-hidden border-2 transition ${
                isSelected
                  ? 'border-rose-500 ring-2 ring-rose-400/30 scale-105 shadow-sm shadow-rose-300/40'
                  : 'border-white/80 opacity-85 hover:opacity-100'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt={`圖片 ${index + 1}`}
                className="w-full h-full object-cover"
                style={{
                  transform: `rotate(${photo.rotation}deg) scaleX(${photo.flipH ? -1 : 1})`,
                }}
              />
              <span
                className={`absolute top-0.5 left-0.5 min-w-4 h-4 px-1 rounded-full text-white text-[10px] font-semibold flex items-center justify-center ${
                  isSelected ? 'bg-rose-500' : 'bg-slate-800/65'
                }`}
              >
                {index + 1}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
