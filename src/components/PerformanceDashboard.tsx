import React, { useMemo, useState } from 'react';
import { Play, RotateCcw, Search, Trash2, X } from 'lucide-react';
import type { DrugItem, ProgressState } from '../types';
import { ALL_DRUGS } from '../data/drugs';
import { TAIWAN_DRUGS } from '../data/taiwanDrugs';
import { NIH_DRUGS } from '../data/nihDrugs';
import {
  computeClassPerformance,
  computeOverallStats,
  countMastered,
  getWeakestDrugs,
} from '../utils/storage';

interface PerformanceDashboardProps {
  progress: ProgressState;
  onClose: () => void;
  onDrillClass: (drugClass: string) => void;
  onDrillWeakDrugs: (drugs: DrugItem[]) => void;
  onResetProgress: () => void;
}

type TabKey = 'classes' | 'weakest' | 'history';
type SortKey = 'lowest_acc' | 'highest_acc' | 'most_practiced' | 'name';

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return '剛剛';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} 分鐘前`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} 小時前`;
  return `${Math.floor(hrs / 24)} 天前`;
}

export const PerformanceDashboard: React.FC<PerformanceDashboardProps> = ({
  progress,
  onClose,
  onDrillClass,
  onDrillWeakDrugs,
  onResetProgress,
}) => {
  const [tab, setTab] = useState<TabKey>('classes');
  const [showUnpracticed, setShowUnpracticed] = useState(false);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('lowest_acc');
  const [confirmReset, setConfirmReset] = useState(false);

  const stats = useMemo(() => computeOverallStats(progress), [progress]);
  const classRows = useMemo(() => computeClassPerformance(progress, ALL_DRUGS), [progress]);
  const weakDrugs = useMemo(() => getWeakestDrugs(progress, ALL_DRUGS), [progress]);
  const practicedClassCount = useMemo(
    () => classRows.filter((c) => c.attempts > 0).length,
    [classRows]
  );

  const twMastered = useMemo(() => countMastered(progress, TAIWAN_DRUGS), [progress]);
  const nihMastered = useMemo(() => countMastered(progress, NIH_DRUGS), [progress]);

  const filteredClasses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return classRows
      .filter((row) => {
        if (!showUnpracticed && practicedClassCount > 0 && row.attempts === 0) return false;
        if (!q) return true;
        return (
          row.drugClass.toLowerCase().includes(q) || row.systemLabel.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'lowest_acc') {
          const av = a.overallAccuracyPct ?? 999;
          const bv = b.overallAccuracyPct ?? 999;
          return av === bv ? b.attempts - a.attempts : av - bv;
        }
        if (sortBy === 'highest_acc') {
          const av = a.overallAccuracyPct ?? -1;
          const bv = b.overallAccuracyPct ?? -1;
          return av === bv ? b.attempts - a.attempts : bv - av;
        }
        if (sortBy === 'most_practiced') {
          return b.attempts === a.attempts
            ? a.drugClass.localeCompare(b.drugClass, 'zh-Hant')
            : b.attempts - a.attempts;
        }
        return a.drugClass.localeCompare(b.drugClass, 'zh-Hant');
      });
  }, [classRows, showUnpracticed, practicedClassCount, query, sortBy]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="學習表現與各藥理分類準確率分析"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[980px] h-dvh sm:h-auto sm:max-h-[88vh] bg-[#F4F7F6] text-[#102320] sm:rounded-xl border border-white/15 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-7 py-4 bg-[#0F2422] text-white flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold">學習分析與藥理分類掌握度</h2>
            <p className="text-xs text-[#A5C2BC] mt-0.5 font-mono tabular-nums">
              台灣健保已精熟 {twMastered}/{TAIWAN_DRUGS.length} · NIH 實拍已精熟 {nihMastered}/
              {NIH_DRUGS.length} · 累積班次 {progress.totalShifts}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉視窗"
            className="w-9 h-9 rounded-lg border border-white/15 hover:bg-white/10 flex items-center justify-center text-[#D4E3DF] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE5E2] bg-white border-b border-[#DCE5E2] shrink-0">
          <div className="px-5 py-3.5">
            <div className="text-xs text-[#5C7570]">綜合全對率</div>
            <div className="mt-1 text-2xl font-mono tabular-nums font-semibold text-[#102320]">
              {stats.overallAccuracyPct !== null ? `${stats.overallAccuracyPct}%` : '—'}
            </div>
          </div>
          <div className="px-5 py-3.5">
            <div className="text-xs text-[#5C7570]">藥名辨識正確率</div>
            <div className="mt-1 text-2xl font-mono tabular-nums font-semibold text-[#0D7A6F]">
              {stats.nameAccuracyPct !== null ? `${stats.nameAccuracyPct}%` : '—'}
            </div>
          </div>
          <div className="px-5 py-3.5">
            <div className="text-xs text-[#5C7570]">臨床適應症正確率</div>
            <div className="mt-1 text-2xl font-mono tabular-nums font-semibold text-[#0D7A6F]">
              {stats.functionAccuracyPct !== null ? `${stats.functionAccuracyPct}%` : '—'}
            </div>
          </div>
          <div className="px-5 py-3.5">
            <div className="text-xs text-[#5C7570]">最高單班分數</div>
            <div className="mt-1 text-2xl font-mono tabular-nums font-semibold text-[#B85B0A]">
              {progress.highScore}
            </div>
          </div>
        </div>

        {/* Tabs & Action Bar */}
        <div className="px-5 sm:px-7 py-3 bg-[#EDF3F1] border-b border-[#DCE5E2] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#DDE7E4]">
            {(
              [
                ['classes', `藥理分類 (${classRows.length})`],
                ['weakest', `待加強藥品 (${weakDrugs.length})`],
                ['history', `班次紀錄 (${progress.history.length})`],
              ] as [TabKey, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  tab === key
                    ? 'bg-white text-[#102320] shadow-xs font-semibold'
                    : 'text-[#4C6560] hover:text-[#102320]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {weakDrugs.length > 0 && (
            <button
              type="button"
              onClick={() => onDrillWeakDrugs(weakDrugs.slice(0, 15).map((w) => w.drug))}
              className="px-3.5 py-1.5 rounded-lg bg-[#E07A16] hover:bg-[#C66910] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>立即特訓弱點藥品</span>
            </button>
          )}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          {tab === 'classes' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-[#6B827D] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="搜尋藥理分類或器官系統…"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#CFDAD6] bg-white text-xs sm:text-sm text-[#102320] focus:outline-none focus:border-[#0D7A6F]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortKey)}
                    className="px-3 py-2 rounded-lg border border-[#CFDAD6] bg-white text-xs text-[#102320] focus:outline-none focus:border-[#0D7A6F]"
                  >
                    <option value="lowest_acc">正確率由低到高</option>
                    <option value="highest_acc">正確率由高到低</option>
                    <option value="most_practiced">練習次數由多到少</option>
                    <option value="name">依分類名稱排序</option>
                  </select>
                  {practicedClassCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowUnpracticed((s) => !s)}
                      className="px-3 py-2 rounded-lg border border-[#CFDAD6] bg-white hover:bg-[#EDF3F1] text-xs font-medium text-[#2C4540] whitespace-nowrap cursor-pointer"
                    >
                      {showUnpracticed ? '僅看已練分類' : '顯示全部未練分類'}
                    </button>
                  )}
                </div>
              </div>

              {filteredClasses.length === 0 ? (
                <div className="text-center py-12 text-sm text-[#5C7570]">
                  找不到符合條件的藥理分類。
                </div>
              ) : (
                <div className="bg-white rounded-lg border border-[#DCE5E2] overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[#E3EBE8] text-xs text-[#5C7570]">
                        <th className="py-2.5 px-4 font-medium">藥理分類</th>
                        <th className="py-2.5 px-3 font-medium text-right">精熟</th>
                        <th className="py-2.5 px-3 font-medium text-right">練習次數</th>
                        <th className="py-2.5 px-3 font-medium text-right">藥名</th>
                        <th className="py-2.5 px-3 font-medium text-right">適應症</th>
                        <th className="py-2.5 px-4 font-medium text-right">專項訓練</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF3F1]">
                      {filteredClasses.map((row) => (
                        <tr key={row.drugClass} className="hover:bg-[#F7FAF9]">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-[#102320]">{row.drugClass}</div>
                            <div className="text-xs text-[#68807B]">{row.systemLabel}</div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-[#2C4540]">
                            {row.masteredDrugs}/{row.totalDrugs}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-[#4C6560]">
                            {row.attempts}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">
                            {row.nameAccuracyPct !== null ? `${row.nameAccuracyPct}%` : '—'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">
                            {row.functionAccuracyPct !== null ? `${row.functionAccuracyPct}%` : '—'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => onDrillClass(row.drugClass)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#CFDAD6] bg-white hover:border-[#0D7A6F] hover:text-[#0D7A6F] text-xs font-medium text-[#2C4540] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>單類特訓</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'weakest' && (
            <div>
              {weakDrugs.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-lg border border-[#DCE5E2] px-6">
                  <div className="text-base font-semibold text-[#102320]">目前沒有待加強錯題</div>
                  <p className="mt-1.5 text-sm text-[#5C7570]">
                    完成測驗後，任何答錯藥名或適應症的品項都會自動彙整於此，供隨時加強記憶。
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-lg border border-[#DCE5E2] divide-y divide-[#EEF3F1]">
                  {weakDrugs.map(({ drug, wrongCount, attempts, accuracyPct }) => (
                    <div
                      key={drug.id}
                      className="p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#102320]">
                          {drug.chineseName}
                          <span className="ml-2 text-xs font-normal text-[#4C6560]">
                            {drug.genericName} · {drug.brandName}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-[#5C7570]">
                          {drug.origin === 'taiwan' ? '台灣健保' : 'NIH 實拍'} · {drug.drugClass} ·{' '}
                          {drug.appearance.description}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0 text-xs font-mono tabular-nums">
                        <span className="text-[#991B1B] font-semibold">錯 {wrongCount} 次</span>
                        <span className="text-[#5C7570]">
                          正確率 {accuracyPct}% ({attempts} 次)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'history' && (
            <div>
              {progress.history.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-lg border border-[#DCE5E2] px-6 text-sm text-[#5C7570]">
                  尚未有已完成的調劑班次紀錄。
                </div>
              ) : (
                <div className="bg-white rounded-lg border border-[#DCE5E2] divide-y divide-[#EEF3F1]">
                  {progress.history.map((item, idx) => (
                    <div
                      key={`${item.timestamp}-${idx}`}
                      className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm"
                    >
                      <div>
                        <div className="font-semibold text-[#102320] font-mono tabular-nums">
                          得分 {item.score} · 全對 {item.fullCorrect}/{item.totalPills}
                        </div>
                        <div className="mt-0.5 text-xs text-[#5C7570]">
                          {item.mode === 'recall' ? '自由輸入' : '四選一'} ·{' '}
                          {item.origin === 'taiwan'
                            ? '台灣健保題庫'
                            : item.origin === 'nih'
                            ? 'NIH 實拍題庫'
                            : '完整混合題庫'}{' '}
                          · 最佳連對 {item.bestStreak}
                        </div>
                      </div>
                      <span className="text-xs font-mono text-[#68807B]">
                        {formatRelativeTime(item.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer with safe Reset confirmation */}
        <div className="px-5 sm:px-7 py-3.5 bg-white border-t border-[#DCE5E2] flex flex-wrap items-center justify-between gap-3 shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A4444] hover:text-[#B91C1C] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>清除本機學習紀錄</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#991B1B] font-medium">確定要重置所有精熟度與分數嗎？</span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 rounded bg-[#DC2626] text-white font-semibold cursor-pointer"
              >
                確認重置
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded border border-[#CFDAD6] text-[#2C4540] cursor-pointer"
              >
                取消
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#0F2422] hover:bg-[#193B38] text-white text-xs font-semibold cursor-pointer"
          >
            關閉
          </button>
        </div>
      </div>
    </div>
  );
};
