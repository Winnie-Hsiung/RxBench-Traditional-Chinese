import React from 'react';
import {
  BarChart3,
  CheckCircle2,
  Home,
  Play,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { RoundResult } from '../types';

interface ShiftSummaryModalProps {
  results: RoundResult[];
  score: number;
  bestStreak: number;
  isNewHighScore: boolean;
  shiftLabel: string;
  onReviewMissed: () => void;
  onStartNewShift: () => void;
  onOpenDashboard: () => void;
  onReturnHome: () => void;
}

export const ShiftSummaryModal: React.FC<ShiftSummaryModalProps> = ({
  results,
  score,
  bestStreak,
  isNewHighScore,
  shiftLabel,
  onReviewMissed,
  onStartNewShift,
  onOpenDashboard,
  onReturnHome,
}) => {
  const total = results.length;
  const fullCorrect = results.filter((r) => r.nameCorrect && r.functionCorrect).length;
  const nameCorrect = results.filter((r) => r.nameCorrect).length;
  const functionCorrect = results.filter((r) => r.functionCorrect).length;
  const missedCount = results.filter((r) => !r.nameCorrect || !r.functionCorrect).length;
  const fullPct = total > 0 ? Math.round((fullCorrect / total) * 100) : 0;

  return (
    <div className="min-h-dvh bg-[#0F2422] text-[#F4F7F6] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[820px] bg-[#F4F7F6] text-[#102320] rounded-xl border border-white/15 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 sm:px-8 py-6 bg-[#0C1E1C] text-white flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#9AB5AF] font-mono">
              調劑辨識班次完成 · {shiftLabel}
            </div>
            <h1
              className="mt-1 text-2xl sm:text-3xl font-semibold"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              本班臨床辨識結算
            </h1>
          </div>
          {isNewHighScore && (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5B971]">
              <Trophy className="w-4 h-4" />
              <span>刷新最高分紀錄</span>
            </div>
          )}
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE5E2] bg-white border-b border-[#DCE5E2]">
          <div className="px-5 py-4">
            <div className="text-xs text-[#5C7570]">本班總得分</div>
            <div className="mt-1 text-2xl font-mono tabular-nums font-semibold text-[#0D7A6F]">
              {score}
            </div>
          </div>
          <div className="px-5 py-4">
            <div className="text-xs text-[#5C7570]">雙階段全對率</div>
            <div className="mt-1 text-2xl font-mono tabular-nums font-semibold text-[#102320]">
              {fullPct}%
              <span className="ml-1.5 text-xs font-normal text-[#5C7570]">
                ({fullCorrect}/{total})
              </span>
            </div>
          </div>
          <div className="px-5 py-4">
            <div className="text-xs text-[#5C7570]">藥名 / 適應症</div>
            <div className="mt-1 text-xl font-mono tabular-nums font-semibold text-[#102320]">
              {nameCorrect}/{total} · {functionCorrect}/{total}
            </div>
          </div>
          <div className="px-5 py-4">
            <div className="text-xs text-[#5C7570]">最高連對</div>
            <div className="mt-1 text-2xl font-mono tabular-nums font-semibold text-[#B85B0A]">
              {bestStreak}
            </div>
          </div>
        </div>

        {/* Itemized Review */}
        <div className="p-5 sm:p-7 max-h-[44vh] overflow-y-auto">
          <div className="text-xs font-semibold text-[#4C6560] mb-3">
            本班逐題作答明細（錯題已自動提高後續出現權重）
          </div>
          <div className="bg-white rounded-lg border border-[#DCE5E2] divide-y divide-[#EEF3F1]">
            {results.map((r, idx) => {
              const allOk = r.nameCorrect && r.functionCorrect;
              return (
                <div
                  key={`${r.drug.id}-${idx}`}
                  className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {allOk ? (
                      <CheckCircle2 className="w-4 h-4 text-[#059669] mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[#DC2626] mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#102320]">
                        {r.drug.chineseName}
                        <span className="ml-2 text-xs font-mono font-normal text-[#4C6560]">
                          {r.drug.genericName} ({r.drug.brandName})
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-[#5C7570]">
                        藥名：{r.nameCorrect ? '正確' : '錯誤'} · 適應症：
                        {r.functionCorrect ? '正確' : '錯誤'} · {r.drug.drugClass}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-[#2C4540] shrink-0">
                    +{r.pointsEarned} 分
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="px-5 sm:px-7 py-4 bg-white border-t border-[#DCE5E2] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onStartNewShift}
              className="px-5 py-2.5 rounded-lg bg-[#0D7A6F] hover:bg-[#0A645B] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>再來一班</span>
            </button>
            {missedCount > 0 && (
              <button
                type="button"
                onClick={onReviewMissed}
                className="px-4 py-2.5 rounded-lg border border-[#E07A16] bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#9A3412] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>立即重練錯題（{missedCount} 題）</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenDashboard}
              className="px-3.5 py-2.5 rounded-lg border border-[#CFDAD6] bg-white hover:bg-[#EDF3F1] text-xs sm:text-sm font-medium text-[#1D3531] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <BarChart3 className="w-4 h-4" />
              <span>學習分析</span>
            </button>
            <button
              type="button"
              onClick={onReturnHome}
              className="px-3.5 py-2.5 rounded-lg border border-[#CFDAD6] bg-white hover:bg-[#EDF3F1] text-xs sm:text-sm font-medium text-[#1D3531] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>返回首頁</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
