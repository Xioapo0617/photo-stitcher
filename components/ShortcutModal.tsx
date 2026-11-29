'use client';

import React from 'react';

export const SHORTCUT_INSTALL_URL =
  'https://www.icloud.com/shortcuts/0be00a0dcef14f2295c109d8e55bae48';

interface ShortcutModalProps {
  open: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    num: 1,
    title: '安裝捷徑',
    desc: '點擊上方按鈕加入「小蔡の拼貼空間」iOS 捷徑。',
  },
  {
    num: 2,
    title: '相簿選圖分享',
    desc: '在 iPhone 相簿選取多張照片，點左下角「分享」按鈕。',
  },
  {
    num: 3,
    title: '一鍵進入編輯',
    desc: '在分享選單點擊「小蔡の拼貼空間」，自動帶入照片開始拼貼！',
  },
];

export function ShortcutModal({ open, onClose }: ShortcutModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-white/95 backdrop-blur-md border border-rose-100 shadow-2xl shadow-rose-300/30 p-5 flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold bg-gradient-to-r from-orange-500 via-rose-500 to-violet-600 bg-clip-text text-transparent">
            iOS 捷徑快速傳圖教學
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉教學視窗"
            className="w-7 h-7 rounded-full bg-rose-50 text-slate-500 hover:bg-rose-100 flex items-center justify-center text-sm font-semibold transition"
          >
            ✕
          </button>
        </div>

        {/* Section 1: One-tap install iOS Shortcut */}
        <div className="rounded-2xl bg-gradient-to-br from-orange-50 via-rose-50 to-violet-50 border border-rose-100/80 p-3.5 flex flex-col gap-2.5 text-center">
          <p className="text-xs font-medium text-slate-600">
            安裝後可直接從 iPhone 相簿分享多張圖片進來
          </p>
          <a
            href={SHORTCUT_INSTALL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 rounded-full bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-500 text-white text-xs font-semibold shadow-md shadow-rose-500/25 hover:brightness-105 active:scale-[0.98] transition inline-flex items-center justify-center gap-1.5"
          >
            <span>⚡ 一鍵加入 iOS 捷徑</span>
          </a>
        </div>

        {/* Section 2: 3-step usage tutorial */}
        <div className="flex flex-col gap-2.5">
          <p className="text-xs font-semibold text-slate-700">
            三步驟從相簿快速傳圖：
          </p>
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="flex items-start gap-2.5 rounded-2xl bg-rose-50/40 border border-rose-100/60 p-2.5"
            >
              <span className="shrink-0 w-6 h-6 rounded-full bg-gradient-to-br from-orange-400 to-rose-500 text-white text-xs font-bold flex items-center justify-center shadow-xs">
                {step.num}
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-slate-800">
                  {step.title}
                </span>
                <span className="text-[11px] text-slate-500 leading-relaxed">
                  {step.desc}
                </span>
              </div>
            </div>
          ))}
        </div>
        {/* PWA Home Screen tip */}
        <div className="rounded-2xl bg-violet-50/70 border border-violet-100 px-3 py-2 text-[11px] text-violet-700 leading-relaxed">
          💡 <strong>免按貼上小技巧：</strong>將本網站「加入主畫面」後，即可直接從相簿分享選單點選「小蔡の拼貼空間」，免經過剪貼簿、免按貼上秒進編輯！
        </div>
      </div>
    </div>
  );
}
