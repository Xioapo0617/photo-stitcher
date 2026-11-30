'use client';

import React from 'react';
import { IconLayersDown, IconLayersUp } from '@/components/Icons';
import { BACKGROUND_PRESETS } from '@/lib/backgrounds';
import { SOCIAL_TEMPLATES } from '@/lib/socialTemplates';
import {
  AspectRatio,
  CellTransform,
  FreeLayer,
  GridLayout,
  HorizontalSettings,
  PosterSettings,
  SocialSettings,
  SocialTemplateId,
  TabMode,
  VerticalSettings,
} from '@/types/collage';

interface ControlPanelProps {
  activeTab: TabMode;
  vertical: VerticalSettings;
  onChangeVertical: (next: VerticalSettings) => void;
  horizontal: HorizontalSettings;
  onChangeHorizontal: (next: HorizontalSettings) => void;
  poster: PosterSettings;
  onChangePoster: (next: PosterSettings) => void;
  availableGridLayouts: GridLayout[];
  selectedGridLayout: GridLayout;
  onSelectGridLayout: (layout: GridLayout) => void;
  selectedCellPhotoId: string | null;
  cellTransforms: Record<string, CellTransform>;
  onChangeCellTransform: (photoId: string, next: CellTransform) => void;
  selectedFreeLayer: FreeLayer | null;
  onChangeFreeLayer: (photoId: string, patch: Partial<FreeLayer>) => void;
  onMoveFreeLayerOrder: (photoId: string, dir: 'up' | 'down') => void;
  social: SocialSettings;
  onChangeSocial: (next: SocialSettings) => void;
  photoCount: number;
}

const GAP_COLORS = [
  { label: '純白', value: '#FFFFFF' },
  { label: '純黑', value: '#111111' },
  { label: '淺灰', value: '#F3F4F6' },
  { label: '莫蘭迪灰', value: '#C5C6C0' },
  { label: '米白', value: '#F6F2E9' },
];

const ASPECT_OPTIONS: Array<{ id: AspectRatio; label: string; sub?: string }> = [
  { id: 'auto', label: '原圖無損長圖' },
  { id: '4:5', label: 'IG 貼文最大直式 4:5', sub: '1080×1350' },
  { id: '3:4', label: 'IG / 小紅書 3:4', sub: '1080×1440' },
  { id: '9:16', label: 'IG 限動 / Threads 9:16', sub: '1080×1920' },
  { id: '1:1', label: 'IG 方形 1:1', sub: '1080×1080' },
];

function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex items-center gap-3">
      <span className="w-24 shrink-0 text-xs font-medium text-slate-600">
        {label}
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1 accent-rose-500 h-1.5 bg-rose-100 rounded-lg cursor-pointer"
      />
      <span className="w-11 text-right text-xs tabular-nums text-slate-500">
        {value}
        {unit}
      </span>
    </label>
  );
}

function GridLayoutThumb({ layout, active }: { layout: GridLayout; active: boolean }) {
  return (
    <div className="flex items-center justify-center gap-0.5 h-8">
      {layout.previewRects.map((rects, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          className={`${layout.splitCount > 1 ? 'w-5 h-6' : 'w-7 h-7'}`}
        >
          {rects.map((r, i) => (
            <rect
              key={i}
              x={r.x * 22 + 1.5}
              y={r.y * 22 + 1.5}
              width={Math.max(2, r.w * 22 - 1.5)}
              height={Math.max(2, r.h * 22 - 1.5)}
              rx={1.5}
              className={active ? 'fill-rose-500' : 'fill-slate-300'}
            />
          ))}
        </svg>
      ))}
    </div>
  );
}

function SocialTemplateThumb({
  id,
  active,
}: {
  id: SocialTemplateId;
  active: boolean;
}) {
  const photo = active ? '#F43F5E' : '#C6C2D4';
  const photoAlt = active ? '#FB7185' : '#D8D4E4';
  return (
    <svg viewBox="0 0 48 60" className="w-10 h-[3.25rem]">
      {id === 'photo-dump' && (
        <>
          <rect x="0" y="0" width="48" height="60" rx="4" fill="#EDEBE7" />
          <path d="M12 0v60M24 0v60M36 0v60M0 15h48M0 30h48M0 45h48" stroke="#D8D4CC" strokeWidth="0.7" />
          <g transform="rotate(-6 16 20)">
            <rect x="6" y="8" width="20" height="25" rx="1.5" fill="#FFFFFF" stroke="#E2DFD8" />
            <rect x="8.5" y="10.5" width="15" height="15" fill={photo} />
          </g>
          <g transform="rotate(5 33 38)">
            <rect x="23" y="26" width="20" height="25" rx="1.5" fill="#FFFFFF" stroke="#E2DFD8" />
            <rect x="25.5" y="28.5" width="15" height="15" fill={photoAlt} />
          </g>
          <rect x="10" y="5" width="11" height="3.4" rx="1" fill="#F6C6D8" opacity="0.9" transform="rotate(-18 15 7)" />
        </>
      )}
      {id === 'magazine' && (
        <>
          <rect x="0" y="0" width="48" height="60" rx="4" fill="#F7F3EC" />
          <rect x="19" y="5" width="10" height="1.8" fill="#C9BFAE" />
          <rect x="11" y="9" width="26" height="4" rx="1" fill="#2B2622" />
          <rect x="20" y="15.5" width="8" height="1.4" fill="#C9BFAE" />
          <rect x="5" y="20" width="38" height="17" rx="2.5" fill={photo} />
          <rect x="5" y="40" width="18" height="15" rx="2.5" fill={photoAlt} />
          <rect x="25" y="40" width="18" height="15" rx="2.5" fill={photo} opacity="0.65" />
        </>
      )}
      {id === 'film-roll' && (
        <>
          <rect x="0" y="0" width="48" height="60" rx="4" fill="#17181C" />
          {[6, 15, 24, 33].map((x) => (
            <rect key={`t${x}`} x={x} y="4" width="5" height="3.6" rx="1" fill="#E9E5DA" />
          ))}
          {[6, 15, 24, 33].map((x) => (
            <rect key={`b${x}`} x={x} y="52.4" width="5" height="3.6" rx="1" fill="#E9E5DA" />
          ))}
          <rect x="9" y="13" width="30" height="15" rx="1" fill={photo} />
          <rect x="9" y="32" width="30" height="15" rx="1" fill={photoAlt} />
          <rect x="30" y="41" width="7" height="2.4" fill="#FF5C1C" />
        </>
      )}
      {id === 'recap-grid' && (
        <>
          <rect x="0" y="0" width="48" height="60" rx="4" fill="#FBFAF6" />
          <rect x="5" y="5" width="17" height="5" rx="2.5" fill="#F43F5E" />
          <rect x="5" y="13" width="22" height="4.4" rx="1" fill="#1C1917" />
          <rect x="5" y="20" width="38" height="1" fill="#DDD8CE" />
          {[0, 1, 2].map((c) =>
            [0, 1].map((r) => (
              <rect
                key={`${c}-${r}`}
                x={5 + c * 13}
                y={24 + r * 16}
                width="12"
                height="14"
                rx="2.5"
                fill={(c + r) % 2 === 0 ? photo : photoAlt}
              />
            ))
          )}
        </>
      )}
    </svg>
  );
}

export function ControlPanel({
  activeTab,
  vertical,
  onChangeVertical,
  horizontal,
  onChangeHorizontal,
  poster,
  onChangePoster,
  availableGridLayouts,
  selectedGridLayout,
  onSelectGridLayout,
  selectedCellPhotoId,
  cellTransforms,
  onChangeCellTransform,
  selectedFreeLayer,
  onChangeFreeLayer,
  onMoveFreeLayerOrder,
  social,
  onChangeSocial,
  photoCount,
}: ControlPanelProps) {
  return (
    <div className="shrink-0 bg-white/75 backdrop-blur-md border-t border-rose-100/80 shadow-sm shadow-rose-200/30 px-3.5 py-2.5 max-h-44 overflow-y-auto">
      {activeTab === 'vertical' && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 flex-wrap pb-0.5">
            <div className="inline-flex items-center bg-rose-50/80 rounded-full p-0.5 border border-rose-100">
              <button
                type="button"
                onClick={() =>
                  onChangeVertical({ ...vertical, previewMode: 'fit' })
                }
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition ${
                  vertical.previewMode === 'fit'
                    ? 'bg-gradient-to-r from-orange-400 to-rose-500 text-white shadow-xs shadow-rose-300/40'
                    : 'text-slate-600'
                }`}
              >
                整圖預覽（適應視窗）
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeVertical({
                    ...vertical,
                    previewMode: 'detail',
                    previewZoomPct: 100,
                  })
                }
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition ${
                  vertical.previewMode === 'detail'
                    ? 'bg-gradient-to-r from-orange-400 to-rose-500 text-white shadow-xs shadow-rose-300/40'
                    : 'text-slate-600'
                }`}
              >
                100% 細節檢視
              </button>
            </div>

            {vertical.previewMode === 'detail' && (
              <div className="flex items-center gap-1.5 flex-1 min-w-[120px]">
                <input
                  type="range"
                  min={25}
                  max={100}
                  step={5}
                  value={vertical.previewZoomPct}
                  onChange={(e) =>
                    onChangeVertical({
                      ...vertical,
                      previewZoomPct: Number(e.target.value),
                    })
                  }
                  aria-label="預覽縮放比例"
                  className="flex-1 accent-rose-500 h-1.5 bg-rose-100 rounded-lg cursor-pointer"
                />
                <span className="w-9 text-right text-[11px] tabular-nums text-slate-500">
                  {vertical.previewZoomPct}%
                </span>
              </div>
            )}
          </div>

          <SliderRow
            label="裁切頂部"
            value={vertical.cropTopPct}
            min={0}
            max={30}
            unit="%"
            onChange={(v) => onChangeVertical({ ...vertical, cropTopPct: v })}
          />
          <SliderRow
            label="裁切底部"
            value={vertical.cropBottomPct}
            min={0}
            max={30}
            unit="%"
            onChange={(v) => onChangeVertical({ ...vertical, cropBottomPct: v })}
          />
          <SliderRow
            label="圖片間距"
            value={vertical.gap}
            min={0}
            max={40}
            unit="px"
            onChange={(v) => onChangeVertical({ ...vertical, gap: v })}
          />
          <div className="flex items-center gap-2 pt-0.5">
            <span className="w-24 shrink-0 text-xs font-medium text-neutral-600">
              間距背景色
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {GAP_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  title={c.label}
                  onClick={() =>
                    onChangeVertical({ ...vertical, gapColor: c.value })
                  }
                  className={`w-6 h-6 rounded-full border transition ${
                    vertical.gapColor === c.value
                      ? 'border-neutral-900 ring-2 ring-neutral-900/20 scale-110'
                      : 'border-neutral-300'
                  }`}
                  style={{ backgroundColor: c.value }}
                />
              ))}
              <input
                type="color"
                value={vertical.gapColor}
                onChange={(e) =>
                  onChangeVertical({ ...vertical, gapColor: e.target.value })
                }
                aria-label="自訂間距背景色"
                className="w-6 h-6 rounded-full overflow-hidden border border-neutral-300 cursor-pointer bg-transparent p-0"
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'horizontal' && (
        <div className="flex flex-col gap-2.5">
          <SliderRow
            label="圖片間距"
            value={horizontal.gap}
            min={0}
            max={40}
            unit="px"
            onChange={(v) => onChangeHorizontal({ ...horizontal, gap: v })}
          />
          <div className="flex items-center gap-2">
            <span className="w-24 shrink-0 text-xs font-medium text-neutral-600">
              間距背景色
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {GAP_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  title={c.label}
                  onClick={() =>
                    onChangeHorizontal({ ...horizontal, gapColor: c.value })
                  }
                  className={`w-6 h-6 rounded-full border transition ${
                    horizontal.gapColor === c.value
                      ? 'border-neutral-900 ring-2 ring-neutral-900/20 scale-110'
                      : 'border-neutral-300'
                  }`}
                  style={{ backgroundColor: c.value }}
                />
              ))}
              <input
                type="color"
                value={horizontal.gapColor}
                onChange={(e) =>
                  onChangeHorizontal({ ...horizontal, gapColor: e.target.value })
                }
                aria-label="自訂間距背景色"
                className="w-6 h-6 rounded-full overflow-hidden border border-neutral-300 cursor-pointer bg-transparent p-0"
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'grid' && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {availableGridLayouts.map((layout) => {
              const active = layout.id === selectedGridLayout.id;
              return (
                <button
                  key={layout.id}
                  type="button"
                  onClick={() => onSelectGridLayout(layout)}
                  className={`shrink-0 px-2.5 py-1.5 rounded-2xl border flex flex-col items-center gap-1 transition ${
                    active
                      ? 'bg-rose-50/90 border-rose-400 shadow-xs shadow-rose-200/50'
                      : 'bg-white/70 border-rose-100 hover:bg-white'
                  }`}
                >
                  <GridLayoutThumb layout={layout} active={active} />
                  <span
                    className={`text-[11px] whitespace-nowrap ${
                      active ? 'font-semibold text-rose-600' : 'text-slate-500'
                    }`}
                  >
                    {layout.name}
                  </span>
                </button>
              );
            })}
          </div>

          <SliderRow
            label="圖片間距"
            value={poster.innerGap}
            min={0}
            max={40}
            unit="px"
            onChange={(v) => onChangePoster({ ...poster, innerGap: v })}
          />

          <div className="flex items-center gap-2">
            <span className="w-24 shrink-0 text-xs font-medium text-slate-600">
              間距背景色
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {GAP_COLORS.map((c) => {
                const active =
                  (poster.customBgColor ?? '') === c.value ||
                  (!poster.customBgColor &&
                    ((c.value === '#FFFFFF' && poster.backgroundId === 'white') ||
                      (c.value === '#111111' && poster.backgroundId === 'black') ||
                      (c.value === '#C5C6C0' && poster.backgroundId === 'morandi') ||
                      (c.value === '#F6F2E9' && poster.backgroundId === 'paper')));
                return (
                  <button
                    key={c.value}
                    type="button"
                    title={c.label}
                    onClick={() =>
                      onChangePoster({ ...poster, customBgColor: c.value })
                    }
                    className={`w-6 h-6 rounded-full border transition ${
                      active
                        ? 'border-rose-500 ring-2 ring-rose-400/30 scale-110'
                        : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: c.value }}
                  />
                );
              })}
              <input
                type="color"
                value={poster.customBgColor ?? '#FFFFFF'}
                onChange={(e) =>
                  onChangePoster({ ...poster, customBgColor: e.target.value })
                }
                aria-label="自訂宮格背景色"
                className="w-6 h-6 rounded-full overflow-hidden border border-slate-300 cursor-pointer bg-transparent p-0"
              />
            </div>
          </div>

          {selectedCellPhotoId ? (
            <div className="flex items-center gap-2 bg-rose-50/70 rounded-2xl px-2.5 py-1.5 border border-rose-100">
              <span className="text-[11px] font-medium text-rose-700 shrink-0">
                單格縮放
              </span>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={cellTransforms[selectedCellPhotoId]?.scale ?? 1}
                onChange={(e) => {
                  const prev = cellTransforms[selectedCellPhotoId] ?? {
                    scale: 1,
                    offsetX: 0,
                    offsetY: 0,
                  };
                  onChangeCellTransform(selectedCellPhotoId, {
                    ...prev,
                    scale: Number(e.target.value),
                  });
                }}
                className="flex-1 accent-rose-500 h-1.5 bg-rose-200/70 rounded-lg cursor-pointer"
              />
              <button
                type="button"
                onClick={() =>
                  onChangeCellTransform(selectedCellPhotoId, {
                    scale: 1,
                    offsetX: 0,
                    offsetY: 0,
                  })
                }
                className="text-[11px] px-2 py-0.5 rounded-lg bg-white text-rose-600 border border-rose-100 hover:bg-rose-100/60 shrink-0"
              >
                重置
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-slate-400 text-center">
              提示：直接拖曳預覽中的格子可微調構圖，雙指捏合或點擊格子可縮放
            </p>
          )}
        </div>
      )}

      {activeTab === 'social' && (
        <div className="flex flex-col gap-2.5">
          {/* Template picker */}
          <div className="flex items-start gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {SOCIAL_TEMPLATES.map((t) => {
              const active = social.templateId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeSocial({ ...social, templateId: t.id })}
                  className={`shrink-0 px-2.5 py-1.5 rounded-2xl border flex flex-col items-center gap-1 transition ${
                    active
                      ? 'bg-rose-50/90 border-rose-400 shadow-xs shadow-rose-200/50'
                      : 'bg-white/70 border-rose-100 hover:bg-white'
                  }`}
                >
                  <SocialTemplateThumb id={t.id} active={active} />
                  <span
                    className={`text-[11px] whitespace-nowrap ${
                      active ? 'font-semibold text-rose-600' : 'text-slate-500'
                    }`}
                  >
                    {t.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Aspect ratio toggle */}
          <div className="inline-flex items-center bg-rose-50/80 rounded-full p-0.5 border border-rose-100 self-start">
            <button
              type="button"
              onClick={() => onChangeSocial({ ...social, ratio: '9:16' })}
              className={`px-3 py-1 rounded-full text-[11px] font-medium transition ${
                social.ratio === '9:16'
                  ? 'bg-gradient-to-r from-orange-400 to-rose-500 text-white shadow-xs shadow-rose-300/40'
                  : 'text-slate-600'
              }`}
            >
              IG 限動 9:16 · 1080×1920
            </button>
            <button
              type="button"
              onClick={() => onChangeSocial({ ...social, ratio: '4:5' })}
              className={`px-3 py-1 rounded-full text-[11px] font-medium transition ${
                social.ratio === '4:5'
                  ? 'bg-gradient-to-r from-orange-400 to-rose-500 text-white shadow-xs shadow-rose-300/40'
                  : 'text-slate-600'
              }`}
            >
              IG 貼文 4:5 · 1080×1350
            </button>
          </div>

          {/* Title & date inputs */}
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 flex-1 min-w-0">
              <span className="shrink-0 text-xs font-medium text-slate-600">
                主標題
              </span>
              <input
                type="text"
                value={social.title}
                onChange={(e) =>
                  onChangeSocial({ ...social, title: e.target.value })
                }
                placeholder="2026 PHOTO DUMP"
                className="flex-1 min-w-0 bg-white/80 border border-rose-100 rounded-xl px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-rose-300"
              />
            </label>
            <label className="flex items-center gap-2 flex-1 min-w-0">
              <span className="shrink-0 text-xs font-medium text-slate-600">
                日期文字
              </span>
              <input
                type="text"
                value={social.dateText}
                onChange={(e) =>
                  onChangeSocial({ ...social, dateText: e.target.value })
                }
                placeholder="2026 · NOV"
                className="flex-1 min-w-0 bg-white/80 border border-rose-100 rounded-xl px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-rose-300"
              />
            </label>
          </div>

          {/* Shuffle + photo count hint */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() =>
                onChangeSocial({
                  ...social,
                  shuffleSeed: Math.floor(Math.random() * 1_000_000_000) + 1,
                })
              }
              className="px-3 py-1.5 rounded-full bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-500 text-white text-[11px] font-semibold shadow-xs shadow-rose-300/40 active:scale-95 transition"
            >
              重新洗牌角度／順序
            </button>
            {social.shuffleSeed !== 0 && (
              <button
                type="button"
                onClick={() => onChangeSocial({ ...social, shuffleSeed: 0 })}
                className="px-2.5 py-1.5 rounded-full bg-white/80 border border-rose-100 text-[11px] font-medium text-slate-600 active:scale-95 transition"
              >
                回復預設排列
              </button>
            )}
            <span className="text-[11px] text-slate-400">
              {photoCount > 9
                ? '照片超過 9 張，模板只會使用前 9 張'
                : photoCount < 3
                  ? '社群模板最適合 3–9 張照片'
                  : '點右上角「儲存」即可匯出上傳 IG'}
            </span>
          </div>
        </div>
      )}

      {activeTab === 'poster' && (
        <div className="flex flex-col gap-2.5">
          {/* Aspect ratio */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {ASPECT_OPTIONS.map((opt) => {
              const active = poster.aspectRatio === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onChangePoster({ ...poster, aspectRatio: opt.id })
                  }
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition flex items-center gap-1 ${
                    active
                      ? 'bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-500 text-white shadow-xs shadow-rose-300/40'
                      : 'bg-white/80 text-slate-600 border border-rose-100'
                  }`}
                >
                  <span>{opt.label}</span>
                  {opt.sub && (
                    <span
                      className={`text-[10px] ${
                        active ? 'text-rose-100' : 'text-slate-400'
                      }`}
                    >
                      {opt.sub}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Fit mode & 9:16 safe area toggle when fixed social ratio is active */}
          {poster.aspectRatio !== 'auto' && (
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="inline-flex items-center bg-rose-50/80 rounded-full p-0.5 border border-rose-100">
                <button
                  type="button"
                  onClick={() =>
                    onChangePoster({ ...poster, fitMode: 'cover' })
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition ${
                    poster.fitMode === 'cover'
                      ? 'bg-gradient-to-r from-orange-400 to-rose-500 text-white shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  填滿裁切 (Cover)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangePoster({ ...poster, fitMode: 'contain' })
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition ${
                    poster.fitMode === 'contain'
                      ? 'bg-gradient-to-r from-orange-400 to-rose-500 text-white shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  完整保留不切割 (Contain)
                </button>
              </div>

              {poster.aspectRatio === '9:16' && (
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-rose-700 bg-rose-50/80 px-2.5 py-1 rounded-full border border-rose-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={poster.showSafeArea}
                    onChange={(e) =>
                      onChangePoster({ ...poster, showSafeArea: e.target.checked })
                    }
                    className="accent-rose-500 rounded"
                  />
                  <span>安全區虛線框</span>
                </label>
              )}
            </div>
          )}

          <SliderRow
            label="外邊距"
            value={poster.outerPadding}
            min={0}
            max={80}
            unit="px"
            onChange={(v) => onChangePoster({ ...poster, outerPadding: v })}
          />
          <SliderRow
            label="內間距"
            value={poster.innerGap}
            min={0}
            max={40}
            unit="px"
            onChange={(v) => onChangePoster({ ...poster, innerGap: v })}
          />
          <SliderRow
            label="圖片圓角"
            value={poster.borderRadius}
            min={0}
            max={48}
            unit="px"
            onChange={(v) => onChangePoster({ ...poster, borderRadius: v })}
          />

          {/* Background swatches */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {BACKGROUND_PRESETS.map((bg) => {
              const active = poster.backgroundId === bg.id;
              return (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() =>
                    onChangePoster({
                      ...poster,
                      backgroundId: bg.id,
                      customBgColor: undefined,
                    })
                  }
                  className="shrink-0 flex flex-col items-center gap-1"
                >
                  <span
                    className={`w-7 h-7 rounded-full border transition ${
                      active
                        ? 'border-neutral-900 ring-2 ring-neutral-900/20 scale-110'
                        : 'border-neutral-300'
                    }`}
                    style={{ background: bg.previewCss }}
                  />
                  <span
                    className={`text-[10px] whitespace-nowrap ${
                      active ? 'font-semibold text-neutral-900' : 'text-neutral-500'
                    }`}
                  >
                    {bg.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'free' && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {ASPECT_OPTIONS.filter((o) => o.id !== 'auto').map((opt) => {
                const active =
                  poster.aspectRatio === opt.id ||
                  (poster.aspectRatio === 'auto' && opt.id === '3:4');
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onChangePoster({ ...poster, aspectRatio: opt.id })
                    }
                    className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition ${
                      active
                        ? 'bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-500 text-white shadow-xs shadow-rose-300/40'
                        : 'bg-white/80 text-slate-600 border border-rose-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {poster.aspectRatio === '9:16' && (
              <label className="shrink-0 inline-flex items-center gap-1 text-[11px] font-medium text-neutral-700 bg-white px-2 py-1 rounded-full border border-neutral-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={poster.showSafeArea}
                  onChange={(e) =>
                    onChangePoster({ ...poster, showSafeArea: e.target.checked })
                  }
                  className="accent-neutral-900 rounded"
                />
                <span>安全區</span>
              </label>
            )}

            {selectedFreeLayer && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onMoveFreeLayerOrder(selectedFreeLayer.photoId, 'up')
                  }
                  className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-white border border-neutral-200 text-[11px] font-medium text-neutral-700 active:scale-95"
                >
                  <IconLayersUp className="w-3.5 h-3.5" />
                  <span>上移</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onMoveFreeLayerOrder(selectedFreeLayer.photoId, 'down')
                  }
                  className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-white border border-neutral-200 text-[11px] font-medium text-neutral-700 active:scale-95"
                >
                  <IconLayersDown className="w-3.5 h-3.5" />
                  <span>下移</span>
                </button>
              </div>
            )}
          </div>

          <SliderRow
            label="安全距離"
            value={poster.outerPadding}
            min={0}
            max={80}
            unit="px"
            onChange={(v) => onChangePoster({ ...poster, outerPadding: v })}
          />

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            <span className="shrink-0 text-xs font-medium text-slate-600 mr-1">
              畫布背景
            </span>
            {BACKGROUND_PRESETS.map((bg) => {
              const active = !poster.customBgColor && poster.backgroundId === bg.id;
              return (
                <button
                  key={bg.id}
                  type="button"
                  title={bg.label}
                  onClick={() =>
                    onChangePoster({
                      ...poster,
                      backgroundId: bg.id,
                      customBgColor: undefined,
                    })
                  }
                  className={`shrink-0 w-6 h-6 rounded-full border transition ${
                    active
                      ? 'border-rose-500 ring-2 ring-rose-400/30 scale-110'
                      : 'border-slate-300'
                  }`}
                  style={{ background: bg.previewCss }}
                />
              );
            })}
            <input
              type="color"
              value={poster.customBgColor ?? '#FFFFFF'}
              onChange={(e) =>
                onChangePoster({ ...poster, customBgColor: e.target.value })
              }
              aria-label="自訂畫布背景色"
              className="shrink-0 w-6 h-6 rounded-full overflow-hidden border border-slate-300 cursor-pointer bg-transparent p-0"
            />
          </div>

          {selectedFreeLayer ? (
            <>
              <SliderRow
                label="縮放大小"
                value={Number(selectedFreeLayer.scale.toFixed(2))}
                min={0.3}
                max={2.8}
                step={0.05}
                unit="x"
                onChange={(v) =>
                  onChangeFreeLayer(selectedFreeLayer.photoId, { scale: v })
                }
              />
              <SliderRow
                label="旋轉角度"
                value={Math.round(selectedFreeLayer.rotation)}
                min={-180}
                max={180}
                step={1}
                unit="°"
                onChange={(v) =>
                  onChangeFreeLayer(selectedFreeLayer.photoId, { rotation: v })
                }
              />
            </>
          ) : (
            <p className="text-[11px] text-neutral-400 text-center py-2">
              點擊畫布上的圖片即可拖曳移動、雙指縮放與旋轉，或調整圖層順序
            </p>
          )}
        </div>
      )}
    </div>
  );
}
