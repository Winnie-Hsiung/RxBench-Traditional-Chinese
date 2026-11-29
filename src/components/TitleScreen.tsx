import React from 'react';
import {
  BarChart3,
  BookOpen,
  Clock,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AnswerMode, PoolOrigin, ProgressState, SystemId } from '../types';
import {
  ALL_DRUGS,
  ORIGIN_OPTIONS,
  SYSTEM_OPTIONS,
  getDrugsByFilter,
} from '../data/drugs';
import { computeOverallStats, countMastered, getWeakestDrugs } from '../utils/storage';
import heroBackdropUrl from '../assets/images/rxbench_tw_backdrop_1795943028185.jpg';

interface TitleScreenProps {
  selectedOrigin: PoolOrigin;
  onSelectOrigin: (origin: PoolOrigin) => void;
  selectedSystem: SystemId;
  onSelectSystem: (system: SystemId) => void;
  answerMode: AnswerMode;
  onSelectMode: (mode: AnswerMode) => void;
  shiftLength: number;
  onSelectShiftLength: (len: number) => void;
  timedMode: boolean;
  onToggleTimedMode: () => void;
  muted: boolean;
  onToggleMute: () => void;
  progress: ProgressState;
  onStartShift: () => void;
  onDrillWeakest: () => void;
  onOpenDashboard: () => void;
  onOpenFormulary: () => void;
}

const SHIFT_LENGTHS = [5, 10, 15, 20];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedOrigin,
  onSelectOrigin,
  selectedSystem,
  onSelectSystem,
  answerMode,
  onSelectMode,
  shiftLength,
  onSelectShiftLength,
  timedMode,
  onToggleTimedMode,
  muted,
  onToggleMute,
  progress,
  onStartShift,
  onDrillWeakest,
  onOpenDashboard,
  onOpenFormulary,
}) => {
  const filteredPool = getDrugsByFilter(selectedOrigin, selectedSystem);
  const masteredCount = countMastered(progress, ALL_DRUGS);
  const stats = computeOverallStats(progress);
  const weakCount = getWeakestDrugs(progress, ALL_DRUGS).length;
  const effectiveShiftCount = Math.min(shiftLength, filteredPool.length);

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-[#0F2422] flex flex-col justify-between">
      {/* Full-bleed pharmacy dispensing bench macro backdrop */}
      <div className="absolute inset-0 pointer-events-none select-none">
        <img
          src={heroBackdropUrl}
          alt="臨床藥局調劑台微距背景：不鏽鋼數藥盤、棕色藥瓶與光學放大鏡"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-right sm:object-center opacity-85"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(105deg, rgba(11, 29, 27, 0.96) 0%, rgba(11, 29, 27, 0.91) 50%, rgba(11, 29, 27, 0.5) 80%, rgba(11, 29, 27, 0.28) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-28"
          style={{ background: 'linear-gradient(to top, rgba(11, 29, 27, 0.95), transparent)' }}
        />
      </div>

      {/* Top Bar — clean 3-zone contract */}
      <header className="relative z-20 w-full max-w-[1280px] mx-auto flex items-center justify-between gap-6 px-5 sm:px-10 pt-5 pb-3">
        <span
          className="text-lg sm:text-xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          RxBench 藥典辨識台
        </span>

        <nav className="flex items-center gap-5 sm:gap-7 text-sm font-medium text-[#C8D8D4]">
          <button
            type="button"
            onClick={onOpenFormulary}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#6BC5B8]" />
            <span>藥品圖鑑</span>
          </button>
          <button
            type="button"
            onClick={onOpenDashboard}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BarChart3 className="w-4 h-4 text-[#6BC5B8]" />
            <span>學習分析</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '開啟音效' : '靜音'}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-[#93ACA6]" /> : <Volume2 className="w-4 h-4 text-[#6BC5B8]" />}
            <span className="hidden sm:inline">{muted ? '已靜音' : '音效開'}</span>
          </button>
        </nav>
      </header>

      {/* Main Content */}
      <main className="relative z-10 w-full max-w-[1280px] mx-auto px-5 sm:px-10 py-6 sm:py-10 flex-1 flex items-center">
        <div className="w-full max-w-[680px]">
          {/* Quiet unboxed metadata kicker */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#A5C2BC] font-mono tabular-nums">
            <span>台灣健保藥品＋美國 NIH 實拍</span>
            <span aria-hidden="true">·</span>
            <span>收錄 {ALL_DRUGS.length} 品項</span>
            <span aria-hidden="true">·</span>
            <span>
              已精熟 {masteredCount}/{ALL_DRUGS.length}
            </span>
            {stats.overallAccuracyPct !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span>總正確率 {stats.overallAccuracyPct}%</span>
              </>
            )}
          </div>

          <h1
            className="mt-3 text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.16]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            檢視藥錠刻字與外觀，精準判讀藥名與臨床適應症
          </h1>

          <p className="mt-3.5 text-sm sm:text-base text-[#C7D8D4] leading-relaxed max-w-[60ch]">
            專為台灣藥學生、國考考生與臨床藥師打造的雙階段辨識訓練台。結合台灣醫學中心常見口服藥品外觀刻字與美國國家醫學圖書館實拍微距影像，搭配 2.1× 光學放大鏡與自適應錯題間隔重複。
          </p>

          {/* Setup Controls Panel — clean structural surface */}
          <div className="mt-7 rounded-xl border border-white/12 bg-[#112B28]/88 backdrop-blur-sm p-5 sm:p-6 space-y-5">
            {/* Row 1: Quiz Pool Origin */}
            <div>
              <div className="flex items-center justify-between text-xs text-[#A5C2BC] mb-2">
                <span className="font-medium text-[#E0ECE9]">題庫來源</span>
                <span className="font-mono tabular-nums">目前符合 {filteredPool.length} 品項</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {ORIGIN_OPTIONS.map((opt) => {
                  const active = selectedOrigin === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectOrigin(opt.id)}
                      className={`px-3.5 py-2.5 rounded-lg text-left transition-colors cursor-pointer border ${
                        active
                          ? 'bg-[#0D7A6F] border-[#1EA597] text-white'
                          : 'bg-[#0C201E]/80 border-white/10 text-[#C8D8D4] hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <div className="text-xs sm:text-sm font-semibold whitespace-nowrap truncate">
                        {opt.shortLabel}
                      </div>
                      <div
                        className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                          active ? 'text-[#D6F3EE]' : 'text-[#89A59F]'
                        }`}
                      >
                        {opt.count} 種藥品
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: Organ System */}
            <div>
              <label className="block text-xs font-medium text-[#E0ECE9] mb-2">
                藥理器官系統
              </label>
              <div className="flex flex-wrap gap-1.5">
                {SYSTEM_OPTIONS.map((sys) => {
                  const active = selectedSystem === sys.id;
                  const count = getDrugsByFilter(selectedOrigin, sys.id).length;
                  return (
                    <button
                      key={sys.id}
                      type="button"
                      disabled={count === 0}
                      onClick={() => onSelectSystem(sys.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                        active
                          ? 'bg-white text-[#0F2422] border-white font-semibold'
                          : count === 0
                          ? 'bg-transparent border-white/5 text-[#58726C] cursor-not-allowed'
                          : 'bg-[#0C201E]/75 border-white/12 text-[#C8D8D4] hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {sys.label}
                      <span
                        className={`ml-1.5 font-mono tabular-nums text-[11px] ${
                          active ? 'text-[#0D7A6F]' : 'text-[#809E97]'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 3: Mode, Shift Length, Timer */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 border-t border-white/10">
              <div>
                <div className="text-xs font-medium text-[#E0ECE9] mb-2">作答模式</div>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0A1B19] border border-white/10">
                  <button
                    type="button"
                    onClick={() => onSelectMode('multiple_choice')}
                    className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      answerMode === 'multiple_choice'
                        ? 'bg-[#0D7A6F] text-white'
                        : 'text-[#A5C2BC] hover:text-white'
                    }`}
                  >
                    四選一
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectMode('recall')}
                    className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      answerMode === 'recall'
                        ? 'bg-[#0D7A6F] text-white'
                        : 'text-[#A5C2BC] hover:text-white'
                    }`}
                  >
                    自由輸入
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-[#E0ECE9] mb-2">每階段題數</div>
                <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#0A1B19] border border-white/10">
                  {SHIFT_LENGTHS.map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => onSelectShiftLength(len)}
                      className={`py-1.5 rounded-md text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer ${
                        shiftLength === len
                          ? 'bg-[#0D7A6F] text-white'
                          : 'text-[#A5C2BC] hover:text-white'
                      }`}
                    >
                      {len}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-[#E0ECE9] mb-2">計時模式</div>
                <button
                  type="button"
                  onClick={onToggleTimedMode}
                  className={`w-full h-[38px] px-3 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    timedMode
                      ? 'bg-[#E07A16]/20 border-[#E07A16] text-[#F9D7B0]'
                      : 'bg-[#0A1B19] border-white/10 text-[#A5C2BC] hover:text-white'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{timedMode ? '每題 30 秒限時' : '不限時練習'}</span>
                </button>
              </div>
            </div>

            {/* Primary CTA Row */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={effectiveShiftCount === 0}
                onClick={onStartShift}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#0D7A6F] hover:bg-[#109184] disabled:opacity-45 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer shadow-sm"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>開始辨識藥品（{effectiveShiftCount}題）</span>
              </button>

              {weakCount > 0 && (
                <button
                  type="button"
                  onClick={onDrillWeakest}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-lg border border-[#E07A16]/60 bg-[#E07A16]/12 hover:bg-[#E07A16]/22 text-[#FBD9B4] text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>錯題強化（{weakCount} 品項）</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Quiet Footer Attribution */}
      <footer className="relative z-10 w-full max-w-[1280px] mx-auto px-5 sm:px-10 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#89A59F]">
        <span>Created by Shih-Yi Winnie Hsiung · 學習紀錄儲存於本機瀏覽器 · 僅供藥學教育與調劑練習使用</span>
        <span>影像來源：美國國家醫學圖書館 NIH C3PI 公開資料庫 ＆ 台灣臨床藥品外觀特徵</span>
      </footer>
    </div>
  );
};
