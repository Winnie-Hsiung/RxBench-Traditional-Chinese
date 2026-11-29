import React, { useEffect, useMemo, useState } from 'react';
import {
  Columns2,
  Link2,
  Maximize2,
  Search,
  Unlink2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { DrugItem, PillShape } from '../types';
import { ALL_DRUGS } from '../data/drugs';
import { soundEngine } from '../utils/sound';
import { PillRenderer, type PillViewMode } from './PillRenderer';

export type CompareModalMode = 'single' | 'compare';

interface PillCompareModalProps {
  currentDrug: DrugItem;
  initialMode: CompareModalMode;
  initialCompareDrug?: DrugItem | null;
  hideCurrentIdentity: boolean;
  onClose: () => void;
}

const SHAPE_LABELS: Record<PillShape, string> = {
  round: '圓形',
  oval: '橢圓形',
  oblong: '長橢圓形',
  capsule: '膠囊形',
  octagon: '八角形',
  heart: '心形',
  square: '正方形',
  diamond: '菱形',
};

const ZOOM_LEVELS = [
  { scale: 1, label: '1× 原比例' },
  { scale: 2.15, label: '2.1× 微距' },
  { scale: 3.1, label: '3.1× 高解析' },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [240, 240, 240];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function colorDistance(hexA: string, hexB: string): number {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}

/**
 * 計算兩顆藥品外觀與劑型相似度（用於推薦最容易混淆的對照藥品）
 */
function similarityScore(target: DrugItem, candidate: DrugItem): number {
  let score = 0;
  if (candidate.appearance.shape === target.appearance.shape) score += 50;
  if (candidate.dosageForm === target.dosageForm) score += 25;
  if (candidate.appearance.frontScore === target.appearance.frontScore) score += 10;
  if (candidate.origin === target.origin) score += 12;
  if (candidate.system === target.system) score += 8;
  const dist = colorDistance(target.appearance.colorPrimary, candidate.appearance.colorPrimary);
  score += Math.max(0, 35 - dist / 6);
  return score;
}

export const PillCompareModal: React.FC<PillCompareModalProps> = ({
  currentDrug,
  initialMode,
  initialCompareDrug,
  hideCurrentIdentity,
  onClose,
}) => {
  const [mode, setMode] = useState<CompareModalMode>(initialMode);
  const [viewMode, setViewMode] = useState<PillViewMode>('both');
  const [zoomScale, setZoomScale] = useState<number>(initialMode === 'single' ? 2.15 : 1);
  const [syncLoupe, setSyncLoupe] = useState<boolean>(true);
  const [sharedFocal, setSharedFocal] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Build candidate pool sorted by visual/dosage similarity.
  // While guessing name, exclude the exact current drug so comparison helps differentiate look-alikes without spoiling.
  const rankedCandidates = useMemo(() => {
    return ALL_DRUGS.filter((d) => {
      if (d.id === currentDrug.id) return false;
      if (
        hideCurrentIdentity &&
        d.genericName.toLowerCase() === currentDrug.genericName.toLowerCase() &&
        d.chineseName === currentDrug.chineseName
      ) {
        return false;
      }
      return true;
    }).sort((a, b) => similarityScore(currentDrug, b) - similarityScore(currentDrug, a));
  }, [currentDrug, hideCurrentIdentity]);

  const [compareDrug, setCompareDrug] = useState<DrugItem>(() => {
    if (initialCompareDrug && initialCompareDrug.id !== currentDrug.id) {
      return initialCompareDrug;
    }
    return rankedCandidates[0] ?? ALL_DRUGS[0];
  });

  // Sync if currentDrug changes
  useEffect(() => {
    if (initialCompareDrug && initialCompareDrug.id !== currentDrug.id) {
      setCompareDrug(initialCompareDrug);
    } else if (rankedCandidates[0]) {
      setCompareDrug(rankedCandidates[0]);
    }
  }, [currentDrug, initialCompareDrug, rankedCandidates]);

  // Intercept Escape before App's global Escape listener so closing comparison never triggers PauseModal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        soundEngine.playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [onClose]);

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rankedCandidates.slice(0, 12);
    return rankedCandidates
      .filter((d) =>
        [
          d.chineseName,
          d.chineseGeneric,
          d.genericName,
          d.brandName,
          d.dosageForm,
          d.drugClass,
          d.nhiCode || '',
          SHAPE_LABELS[d.appearance.shape],
          d.appearance.frontImprint,
          d.appearance.backImprint,
          d.appearance.description,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 18);
  }, [rankedCandidates, searchQuery]);

  const isZoomed = zoomScale > 1;

  const toggleQuickZoom = () => {
    soundEngine.playClick();
    setZoomScale((prev) => (prev === 1 ? 2.15 : prev === 2.15 ? 3.1 : 1));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-0 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="高解析細節檢視與雙藥影像對比"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          soundEngine.playClick();
          onClose();
        }
      }}
    >
      <div className="w-full max-w-[1220px] h-dvh sm:h-auto sm:max-h-[92vh] bg-[#0F2422] text-[#F4F7F6] sm:rounded-xl border border-white/15 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#0B1C1A] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <h2
              className="text-base sm:text-lg font-semibold text-white whitespace-nowrap"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              高解析微距與影像對比台
            </h2>
            <span aria-hidden="true" className="hidden sm:inline text-[#4B6B65]">
              ·
            </span>
            <span className="hidden sm:inline text-xs text-[#9AB5AF] truncate">
              {mode === 'single'
                ? '最高支援 3.1× 高解析放大，移動游標或手指即可平移檢視刻字細節'
                : '並排檢視兩顆相似劑型藥品，快速比對外型輪廓、色差、剝痕與刻字'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Mode Switch: Single High-Res vs Side-by-Side Compare */}
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#15312E] border border-white/10"
              role="group"
              aria-label="檢視模式切換"
            >
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setMode('single');
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'single'
                    ? 'bg-[#0D7A6F] text-white font-semibold'
                    : 'text-[#B8CEC9] hover:text-white'
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>高解析檢視</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setMode('compare');
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'compare'
                    ? 'bg-[#0D7A6F] text-white font-semibold'
                    : 'text-[#B8CEC9] hover:text-white'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>並排影像對比</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              aria-label="關閉影像檢視"
              className="w-9 h-9 rounded-lg border border-white/15 hover:bg-white/10 flex items-center justify-center text-[#D4E3DF] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optical Control Strip */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#122B28] border-b border-white/10 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {/* Side View */}
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0A1B19] border border-white/10">
              {(
                [
                  ['both', '雙面檢視'],
                  ['front', '正面特寫'],
                  ['back', '背面特寫'],
                ] as [PillViewMode, string][]
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setZoomScale(1);
                    setViewMode(m);
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === m && !isZoomed
                      ? 'bg-white text-[#0F2422] font-semibold'
                      : 'text-[#B4CBC6] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Zoom Scale Steps */}
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0A1B19] border border-white/10">
              {ZOOM_LEVELS.map((z) => (
                <button
                  key={z.scale}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setZoomScale(z.scale);
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-mono tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                    zoomScale === z.scale
                      ? 'bg-[#0D7A6F] text-white font-semibold'
                      : 'text-[#B4CBC6] hover:text-white'
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>
          </div>

          {mode === 'compare' && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setSyncLoupe((s) => !s);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                syncLoupe
                  ? 'bg-[#E07A16]/20 border-[#E07A16] text-[#FAD9B4]'
                  : 'bg-[#0A1B19] border-white/15 text-[#A5C2BC] hover:text-white'
              }`}
            >
              {syncLoupe ? <Link2 className="w-3.5 h-3.5" /> : <Unlink2 className="w-3.5 h-3.5" />}
              <span>{syncLoupe ? '雙圖同步平移：開啟' : '雙圖獨立平移'}</span>
            </button>
          )}
        </div>

        {/* Scrollable Inspection Workspace */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {mode === 'single' ? (
            <div className="max-w-[820px] mx-auto space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A5C2BC]">
                <span>
                  {hideCurrentIdentity
                    ? `本題待辨識檢體 · ${currentDrug.dosageForm}`
                    : `${currentDrug.chineseName}（${currentDrug.genericName} / ${currentDrug.brandName}） · ${currentDrug.strength}`}
                </span>
                <span className="font-mono tabular-nums">
                  {isZoomed ? `目前倍率 ${zoomScale}×（移動平移）` : '點擊圖片可循環切換放大倍率'}
                </span>
              </div>

              <PillRenderer
                drug={currentDrug}
                viewMode={viewMode}
                zoomed={isZoomed}
                zoomScale={zoomScale}
                tall
                hideNameInAlt={hideCurrentIdentity}
                hintLabel={
                  isZoomed
                    ? `移動平移 ${zoomScale}× · 點擊切換倍率`
                    : '點擊圖片放大至 2.1× / 3.1× 高解析檢視'
                }
                onClick={toggleQuickZoom}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-[#9AB5AF]">
                  {hideCurrentIdentity
                    ? '提示：切換至「並排影像對比」可將相似形狀或顏色的參考藥品放在旁邊同步比對。'
                    : currentDrug.appearance.description}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setMode('compare');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#173B37] hover:bg-[#1E4B46] border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Columns2 className="w-3.5 h-3.5 text-[#6BC5B8]" />
                  <span>開啟雙藥並排對比</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Side-by-Side Comparison Stage */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
                {/* LEFT PANE: Current Quiz Specimen */}
                <div className="rounded-xl bg-[#F4F7F6] text-[#102320] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0D7A6F]">
                        左側 · 本題檢體
                      </div>
                      <div className="text-sm sm:text-base font-semibold text-[#102320] truncate">
                        {hideCurrentIdentity
                          ? `待辨識藥品（${currentDrug.dosageForm}）`
                          : `${currentDrug.chineseName} ${currentDrug.strength}`}
                      </div>
                    </div>
                    <span className="text-xs font-mono text-[#5C7570] shrink-0">
                      {SHAPE_LABELS[currentDrug.appearance.shape]} · {currentDrug.dosageForm}
                    </span>
                  </div>

                  <PillRenderer
                    drug={currentDrug}
                    viewMode={viewMode}
                    zoomed={isZoomed}
                    zoomScale={zoomScale}
                    tall
                    hideNameInAlt={hideCurrentIdentity}
                    externalFocalPoint={syncLoupe ? sharedFocal : undefined}
                    onFocalPointChange={syncLoupe ? setSharedFocal : undefined}
                    hintLabel={
                      isZoomed
                        ? `${zoomScale}× 細節 · 點擊切換倍率`
                        : '點擊放大至 2.1× / 3.1×'
                    }
                    onClick={toggleQuickZoom}
                  />

                  <div className="text-xs text-[#4C6560] pt-1 border-t border-[#DCE5E2]">
                    {hideCurrentIdentity ? (
                      <span>作答前隱藏藥名與刻字說明，請直接由高解析影像肉眼比對差異。</span>
                    ) : (
                      <span>
                        <strong className="text-[#102320]">{currentDrug.genericName}</strong> ·{' '}
                        {currentDrug.appearance.description}
                      </span>
                    )}
                  </div>
                </div>

                {/* RIGHT PANE: Reference Comparison Specimen */}
                <div className="rounded-xl bg-[#F4F7F6] text-[#102320] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#B85B0A]">
                        右側 · 對照參考藥品
                      </div>
                      <div className="text-sm sm:text-base font-semibold text-[#102320] truncate">
                        {compareDrug.chineseName} {compareDrug.strength}
                        <span className="ml-1.5 text-xs font-mono font-normal text-[#4C6560]">
                          {compareDrug.brandName}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-mono text-[#5C7570] shrink-0">
                      {SHAPE_LABELS[compareDrug.appearance.shape]} · {compareDrug.dosageForm}
                    </span>
                  </div>

                  <PillRenderer
                    drug={compareDrug}
                    viewMode={viewMode}
                    zoomed={isZoomed}
                    zoomScale={zoomScale}
                    tall
                    externalFocalPoint={syncLoupe ? sharedFocal : undefined}
                    onFocalPointChange={syncLoupe ? setSharedFocal : undefined}
                    hintLabel={
                      isZoomed
                        ? `${zoomScale}× 細節 · 點擊切換倍率`
                        : '點擊放大至 2.1× / 3.1×'
                    }
                    onClick={toggleQuickZoom}
                  />

                  <div className="text-xs text-[#4C6560] pt-1 border-t border-[#DCE5E2]">
                    <strong className="text-[#102320]">{compareDrug.genericName}</strong>
                    {compareDrug.nhiCode ? ` · ${compareDrug.nhiCode}` : ''} ·{' '}
                    {compareDrug.appearance.description}
                  </div>
                </div>
              </div>

              {/* Look-Alike Reference Picker */}
              <div className="rounded-xl bg-[#132E2B] border border-white/10 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs sm:text-sm font-semibold text-white">
                      選擇右側對照藥品（依相似劑型與外型優先排序）
                    </div>
                    <div className="text-xs text-[#9AB5AF] mt-0.5">
                      點擊下方相似劑型卡片立即切換右側並排影像，或輸入藥名、刻字、形狀搜尋
                    </div>
                  </div>
                  <div className="relative w-full sm:w-[300px]">
                    <Search
                      aria-hidden="true"
                      className="w-3.5 h-3.5 text-[#89A59F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="搜尋對照藥品名稱、刻字或形狀…"
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-white/15 bg-[#0B1E1C] text-xs text-white placeholder:text-[#7E9B95] focus:outline-none focus:border-[#1EA597]"
                    />
                  </div>
                </div>

                {filteredCandidates.length === 0 ? (
                  <p className="text-xs text-[#9AB5AF] py-3">
                    查無符合「{searchQuery}」的對照藥品。
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {filteredCandidates.map((cand) => {
                      const active = cand.id === compareDrug.id;
                      return (
                        <button
                          key={cand.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setCompareDrug(cand);
                          }}
                          className={`text-left rounded-lg p-2 border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#0D7A6F]/30 border-[#1EA597] text-white'
                              : 'bg-[#0C201E] border-white/10 hover:border-white/30 text-[#D4E3DF]'
                          }`}
                        >
                          <PillRenderer drug={cand} compact />
                          <div className="mt-1.5 text-xs font-semibold truncate">
                            {cand.chineseName}
                          </div>
                          <div className="text-[11px] font-mono text-[#9AB5AF] truncate">
                            {cand.genericName}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Action Footer */}
        <div className="px-4 sm:px-6 py-3 bg-[#0B1C1A] border-t border-white/10 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleQuickZoom}
            className="px-3 py-1.5 rounded-lg border border-white/15 bg-[#132F2C] hover:bg-[#1A3E3A] text-xs font-medium text-[#E0ECE9] inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isZoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
            <span>{isZoomed ? `切換倍率（目前 ${zoomScale}×）` : '放大檢視細節'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="px-4 py-1.5 rounded-lg bg-[#0D7A6F] hover:bg-[#109184] text-white text-xs font-semibold cursor-pointer"
          >
            返回測驗（Esc）
          </button>
        </div>
      </div>
    </div>
  );
};
