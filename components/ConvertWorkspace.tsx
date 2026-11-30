'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { IconArrowLeft, IconDownload, IconRefresh } from '@/components/Icons';
import { convertImageFile } from '@/lib/imageConvert';

type ConvertStatus = 'pending' | 'converting' | 'done' | 'error';
type TargetFormat = 'jpeg' | 'png';
type SizeMode = 'original' | 'w1080';

interface ConvertItem {
  id: string;
  file: File;
  status: ConvertStatus;
  errorMessage?: string;
  resultBlob?: Blob;
  resultUrl?: string;
  resultSize?: number;
  outputName?: string;
}

interface ConvertWorkspaceProps {
  initialFiles: File[];
  onBackHome: () => void;
  onSendToEditor: (files: File[]) => void;
  showToast: (msg: string) => void;
}

function buildOutputName(sourceName: string, format: TargetFormat): string {
  const base = sourceName.replace(/\.[^.]+$/, '') || 'image';
  return `${base}.${format === 'jpeg' ? 'jpg' : 'png'}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const STATUS_LABEL: Record<ConvertStatus, string> = {
  pending: '待轉換',
  converting: '轉換中…',
  done: '完成',
  error: '失敗',
};

const STATUS_CLASS: Record<ConvertStatus, string> = {
  pending: 'bg-slate-100 text-slate-500',
  converting: 'bg-amber-100 text-amber-600',
  done: 'bg-emerald-100 text-emerald-600',
  error: 'bg-rose-100 text-rose-600',
};

export function ConvertWorkspace({
  initialFiles,
  onBackHome,
  onSendToEditor,
  showToast,
}: ConvertWorkspaceProps) {
  const [format, setFormat] = useState<TargetFormat>('jpeg');
  const [qualityPct, setQualityPct] = useState(92);
  const [sizeMode, setSizeMode] = useState<SizeMode>('original');
  const [items, setItems] = useState<ConvertItem[]>(() =>
    initialFiles.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      status: 'pending' as ConvertStatus,
    }))
  );
  const [isRunning, setIsRunning] = useState(false);
  const [needsReconvert, setNeedsReconvert] = useState(false);
  const [everRan, setEverRan] = useState(false);

  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const settingsRef = useRef({ format, qualityPct, sizeMode });
  settingsRef.current = { format, qualityPct, sizeMode };

  const runIdRef = useRef(0);

  // Revoke result object URLs on unmount
  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      itemsRef.current.forEach((i) => {
        if (i.resultUrl) URL.revokeObjectURL(i.resultUrl);
      });
    };
  }, []);

  const updateItem = useCallback((id: string, patch: Partial<ConvertItem>) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, ...patch } : i))
    );
  }, []);

  const runConversion = useCallback(async () => {
    const opts = settingsRef.current;
    const runId = ++runIdRef.current;
    setIsRunning(true);
    setNeedsReconvert(false);
    setEverRan(true);

    const queue = itemsRef.current;
    queue.forEach((i) => {
      if (i.resultUrl) URL.revokeObjectURL(i.resultUrl);
    });
    setItems(
      queue.map((i) => ({ id: i.id, file: i.file, status: 'pending' as ConvertStatus }))
    );

    for (const item of queue) {
      if (runIdRef.current !== runId) return;
      updateItem(item.id, { status: 'converting' });
      try {
        const { blob } = await convertImageFile(item.file, {
          format: opts.format,
          quality: opts.qualityPct / 100,
          maxWidth: opts.sizeMode === 'w1080' ? 1080 : null,
        });
        if (runIdRef.current !== runId) return;
        updateItem(item.id, {
          status: 'done',
          resultBlob: blob,
          resultUrl: URL.createObjectURL(blob),
          resultSize: blob.size,
          outputName: buildOutputName(item.file.name, opts.format),
        });
      } catch (err) {
        if (runIdRef.current !== runId) return;
        updateItem(item.id, {
          status: 'error',
          errorMessage: err instanceof Error ? err.message : '轉換失敗',
        });
      }
    }
    if (runIdRef.current === runId) setIsRunning(false);
  }, [updateItem]);

  // No auto-conversion on entry: the user picks format / quality / size
  // first, then presses the convert button. Changing any setting after a
  // run invalidates the old results (revoking their URLs and resetting the
  // items to pending) so a stale file — e.g. a .jpg produced before PNG was
  // selected — can never be displayed or downloaded under the new settings.
  const markSettingsChanged = useCallback(() => {
    const current = itemsRef.current;
    const hasResults = current.some(
      (i) => i.status === 'done' || i.status === 'error'
    );
    if (!hasResults) return;
    current.forEach((i) => {
      if (i.resultUrl) URL.revokeObjectURL(i.resultUrl);
    });
    setItems(
      current.map((i) => ({
        id: i.id,
        file: i.file,
        status: 'pending' as ConvertStatus,
      }))
    );
    setNeedsReconvert(true);
  }, []);

  const doneItems = items.filter(
    (i): i is ConvertItem & { resultBlob: Blob; outputName: string } =>
      i.status === 'done' && !!i.resultBlob && !!i.outputName
  );
  const processedCount = items.filter(
    (i) => i.status === 'done' || i.status === 'error'
  ).length;
  const hasErrors = items.some((i) => i.status === 'error');
  const canSendToEditor = doneItems.length > 0 && !isRunning;

  const downloadOne = (item: ConvertItem) => {
    if (!item.resultUrl || !item.outputName) return;
    const a = document.createElement('a');
    a.href = item.resultUrl;
    a.download = item.outputName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const downloadAll = async () => {
    for (const item of doneItems) {
      downloadOne(item);
      await new Promise((r) => setTimeout(r, 350));
    }
    showToast(`已開始儲存 ${doneItems.length} 張圖片`);
  };

  const handleSendToEditor = () => {
    const files = doneItems.map(
      (i) => new File([i.resultBlob], i.outputName, { type: i.resultBlob.type })
    );
    onSendToEditor(files);
  };

  const segmentedButton = (active: boolean) =>
    `flex-1 h-8 px-3 rounded-full text-xs font-medium transition whitespace-nowrap ${
      active ? 'bg-white text-rose-600 shadow-2xs' : 'text-slate-500'
    }`;

  return (
    <div className="relative flex-1 min-h-0 flex flex-col z-10">
      {/* Header */}
      <header className="shrink-0 h-14 px-3 bg-white/75 backdrop-blur-md border-b border-rose-100/80 shadow-xs shadow-rose-200/20 flex items-center justify-between gap-2 z-20">
        <button
          type="button"
          onClick={onBackHome}
          className="h-9 px-3 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 bg-rose-50/90 border border-rose-100 hover:bg-rose-100/80 active:scale-95 transition whitespace-nowrap shrink-0"
        >
          <IconArrowLeft className="w-3.5 h-3.5 text-rose-500 shrink-0" />
          <span>返回首頁</span>
        </button>
        <span className="text-sm font-bold text-slate-800 whitespace-nowrap">
          批次轉檔
        </span>
        <button
          type="button"
          disabled={!canSendToEditor}
          onClick={handleSendToEditor}
          className="h-9 px-3.5 rounded-full inline-flex items-center justify-center text-xs font-semibold bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-500 text-white shadow-md shadow-rose-500/25 hover:brightness-105 active:scale-95 disabled:opacity-40 disabled:pointer-events-none transition whitespace-nowrap shrink-0"
        >
          改帶入拼貼編輯
        </button>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4">
        <div className="w-full max-w-md mx-auto flex flex-col gap-4">
          {/* Settings */}
          <section className="rounded-3xl bg-white/80 backdrop-blur-md border border-rose-100 shadow-lg shadow-rose-200/20 p-4 flex flex-col gap-3.5">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-600 w-16 shrink-0">
                目標格式
              </span>
              <div className="flex-1 p-1 rounded-full inline-flex items-center bg-rose-50/80 border border-rose-100/80">
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => {
                    setFormat('jpeg');
                    markSettingsChanged();
                  }}
                  className={segmentedButton(format === 'jpeg')}
                >
                  JPG
                </button>
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => {
                    setFormat('png');
                    markSettingsChanged();
                  }}
                  className={segmentedButton(format === 'png')}
                >
                  PNG
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-600 w-16 shrink-0">
                JPG 畫質
              </span>
              <input
                type="range"
                min={70}
                max={100}
                step={1}
                value={qualityPct}
                disabled={isRunning || format === 'png'}
                onChange={(e) => {
                  setQualityPct(Number(e.target.value));
                  markSettingsChanged();
                }}
                className="flex-1 accent-rose-500 disabled:opacity-40"
              />
              <span className="text-xs font-medium text-slate-500 w-10 text-right shrink-0">
                {qualityPct}%
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-600 w-16 shrink-0">
                輸出尺寸
              </span>
              <div className="flex-1 p-1 rounded-full inline-flex items-center bg-rose-50/80 border border-rose-100/80">
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => {
                    setSizeMode('original');
                    markSettingsChanged();
                  }}
                  className={segmentedButton(sizeMode === 'original')}
                >
                  維持原解析度
                </button>
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => {
                    setSizeMode('w1080');
                    markSettingsChanged();
                  }}
                  className={segmentedButton(sizeMode === 'w1080')}
                >
                  社群寬度 1080px
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                <span>
                  {everRan
                    ? `進度：已完成 ${doneItems.length} / ${items.length} 張`
                    : `進度：待轉換 ${items.length} 張，先選好格式再按開始轉換`}
                </span>
                <span>
                  {items.length > 0
                    ? Math.round((processedCount / items.length) * 100)
                    : 0}
                  %
                </span>
              </div>
              <div className="h-2 rounded-full bg-rose-100/80 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-500 transition-all duration-300"
                  style={{
                    width: `${
                      items.length > 0
                        ? (processedCount / items.length) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>

            {isRunning ? (
              <div className="w-full h-11 rounded-full inline-flex items-center justify-center text-sm font-semibold text-white bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-500 opacity-60">
                轉換中…
              </div>
            ) : (
              (!everRan || needsReconvert || hasErrors) && (
                <button
                  type="button"
                  onClick={() => void runConversion()}
                  className="w-full h-11 rounded-full inline-flex items-center justify-center gap-1.5 text-sm font-semibold bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-500 text-white shadow-md shadow-rose-500/25 hover:brightness-105 active:scale-[0.98] transition"
                >
                  {needsReconvert && <IconRefresh className="w-4 h-4 shrink-0" />}
                  {needsReconvert
                    ? '設定已變更，依新設定重新轉換'
                    : hasErrors
                      ? '重新轉換'
                      : '開始轉換'}
                </button>
              )
            )}
          </section>

          {/* File list */}
          <section className="flex flex-col gap-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white/80 backdrop-blur-md border border-rose-100/80 shadow-sm shadow-rose-200/10 p-3 flex items-center gap-3"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-100 via-rose-100 to-violet-100 overflow-hidden flex items-center justify-center shrink-0">
                  {item.resultUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.resultUrl}
                      alt={item.outputName ?? item.file.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[10px] font-bold text-rose-400 uppercase px-1 text-center break-all">
                      {item.file.name.split('.').pop() ?? 'IMG'}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-700 truncate">
                    {item.outputName ?? item.file.name}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {formatBytes(item.file.size)}
                    {item.status === 'done' && item.resultSize !== undefined
                      ? ` → ${formatBytes(item.resultSize)}`
                      : ''}
                    {item.status === 'error' && item.errorMessage
                      ? `・${item.errorMessage}`
                      : ''}
                  </p>
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-[10px] font-semibold shrink-0 ${STATUS_CLASS[item.status]}`}
                >
                  {STATUS_LABEL[item.status]}
                </span>
                {item.status === 'done' && (
                  <button
                    type="button"
                    onClick={() => downloadOne(item)}
                    className="h-8 w-8 rounded-full inline-flex items-center justify-center text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100/80 active:scale-95 transition shrink-0"
                    title="下載這張"
                  >
                    <IconDownload className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </section>

          <button
            type="button"
            disabled={doneItems.length === 0 || isRunning}
            onClick={() => void downloadAll()}
            className="w-full h-11 rounded-full inline-flex items-center justify-center gap-1.5 text-sm font-semibold bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-500 text-white shadow-md shadow-rose-500/25 hover:brightness-105 active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none transition"
          >
            <IconDownload className="w-4 h-4 shrink-0" />
            全部儲存（{doneItems.length} 張）
          </button>
          <p className="text-center text-[11px] text-slate-400 pb-2">
            轉換全程在本機瀏覽器運算，照片不會上傳到任何伺服器
          </p>
        </div>
      </div>
    </div>
  );
}
