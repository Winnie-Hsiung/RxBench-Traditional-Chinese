import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Columns2,
  HelpCircle,
  Maximize2,
  Pause,
  RotateCw,
  Volume2,
  VolumeX,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { AnswerMode, DrugItem, RoundResult, ScheduledPill } from '../types';
import {
  buildFunctionChoices,
  buildNameChoices,
  getDrugPhotoUrl,
  matchesDrugRecall,
} from '../data/drugs';
import { soundEngine } from '../utils/sound';
import { PillRenderer, type PillViewMode } from './PillRenderer';
import { PillCompareModal, type CompareModalMode } from './PillCompareModal';

const ROUND_SECONDS = 30;
const VIEW_CYCLE: PillViewMode[] = ['both', 'front', 'back'];

interface GameBoardProps {
  scheduledPill: ScheduledPill;
  nextDrug?: DrugItem;
  pillIndex: number;
  totalPills: number;
  score: number;
  streak: number;
  shiftLabel: string;
  answerMode: AnswerMode;
  timedMode: boolean;
  isPaused: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onCompleteRound: (result: RoundResult) => void;
  onNextPill: () => void;
}

type Stage = 'GUESS_NAME' | 'GUESS_FUNCTION' | 'ROUND_REVIEW';

export const GameBoard: React.FC<GameBoardProps> = ({
  scheduledPill,
  nextDrug,
  pillIndex,
  totalPills,
  score,
  streak,
  shiftLabel,
  answerMode,
  timedMode,
  isPaused,
  muted,
  onToggleMute,
  onPause,
  onCompleteRound,
  onNextPill,
}) => {
  const { drug, isReinforcement, priorMisses } = scheduledPill;

  const [stage, setStage] = useState<Stage>('GUESS_NAME');
  const [viewMode, setViewMode] = useState<PillViewMode>('both');
  const [zoomed, setZoomed] = useState(false);
  const [compareModalMode, setCompareModalMode] = useState<CompareModalMode | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);

  const [nameChoices, setNameChoices] = useState<DrugItem[]>(() => buildNameChoices(drug));
  const [functionChoices, setFunctionChoices] = useState<string[]>(() => buildFunctionChoices(drug));

  const [selectedNameId, setSelectedNameId] = useState<string | null>(null);
  const [recallInput, setRecallInput] = useState('');
  const [nameCorrect, setNameCorrect] = useState<boolean | null>(null);
  const [selectedFunction, setSelectedFunction] = useState<string | null>(null);
  const [functionCorrect, setFunctionCorrect] = useState<boolean | null>(null);
  const [pointsEarned, setPointsEarned] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const autoAdvanceTimer = useRef<number | null>(null);

  // Reset per pill
  useEffect(() => {
    if (autoAdvanceTimer.current !== null) {
      window.clearTimeout(autoAdvanceTimer.current);
      autoAdvanceTimer.current = null;
    }
    setStage('GUESS_NAME');
    setViewMode('both');
    setZoomed(false);
    setCompareModalMode(null);
    setHintsUsed(0);
    setNameChoices(buildNameChoices(drug));
    setFunctionChoices(buildFunctionChoices(drug));
    setSelectedNameId(null);
    setRecallInput('');
    setNameCorrect(null);
    setSelectedFunction(null);
    setFunctionCorrect(null);
    setPointsEarned(0);
    setTimedOut(false);
    setTimeLeft(ROUND_SECONDS);
  }, [drug, pillIndex]);

  // Preload next NIH photo
  useEffect(() => {
    if (!nextDrug) return;
    const url = getDrugPhotoUrl(nextDrug);
    if (!url) return;
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.src = url;
  }, [nextDrug]);

  // Focus recall input
  useEffect(() => {
    if (answerMode === 'recall' && stage === 'GUESS_NAME' && !isPaused) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
  }, [answerMode, stage, isPaused, pillIndex]);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimer.current !== null) {
        window.clearTimeout(autoAdvanceTimer.current);
      }
    };
  }, []);

  // Countdown timer
  useEffect(() => {
    if (!timedMode || isPaused || stage === 'ROUND_REVIEW') return;
    if (timeLeft <= 0) {
      const resolvedNameOk = nameCorrect ?? false;
      const earned = resolvedNameOk ? Math.max(0, 75 - hintsUsed * 15) : 0;
      setNameCorrect(resolvedNameOk);
      setFunctionCorrect(false);
      setTimedOut(true);
      setPointsEarned(earned);
      setStage('ROUND_REVIEW');
      soundEngine.playIncorrect();
      onCompleteRound({
        drug,
        nameCorrect: resolvedNameOk,
        functionCorrect: false,
        pointsEarned: earned,
        hintsUsed,
        timedOut: true,
        userNameAnswer: recallInput || '逾時未作答',
      });
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timedMode, isPaused, stage, timeLeft, nameCorrect, hintsUsed, drug, recallInput, onCompleteRound]);

  const computePoints = (isNameOk: boolean, isFuncOk: boolean): number => {
    let base = 0;
    if (isNameOk) base += answerMode === 'recall' ? 120 : 100;
    if (isFuncOk) base += 80;
    if (isNameOk && isFuncOk) {
      base += Math.min(streak * 15, 75);
      if (timedMode) base += Math.round(timeLeft * 1.5);
    }
    const hintPenalty = hintsUsed === 1 ? 15 : hintsUsed >= 2 ? 40 : 0;
    return Math.max(0, base - hintPenalty);
  };

  const handleSelectNameOption = (choice: DrugItem) => {
    if (stage !== 'GUESS_NAME' || isPaused) return;
    const isOk = choice.id === drug.id;
    setSelectedNameId(choice.id);
    setNameCorrect(isOk);
    if (isOk) {
      soundEngine.playCorrect();
    } else {
      soundEngine.playIncorrect();
    }
    autoAdvanceTimer.current = window.setTimeout(() => {
      setStage('GUESS_FUNCTION');
    }, 420);
  };

  const handleSubmitRecall = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (stage !== 'GUESS_NAME' || isPaused) return;
    if (!recallInput.trim()) return;
    const isOk = matchesDrugRecall(recallInput, drug);
    setNameCorrect(isOk);
    if (isOk) {
      soundEngine.playCorrect();
    } else {
      soundEngine.playIncorrect();
    }
    autoAdvanceTimer.current = window.setTimeout(() => {
      setStage('GUESS_FUNCTION');
    }, 450);
  };

  const handleSelectFunction = (fnText: string) => {
    if (stage !== 'GUESS_FUNCTION' || isPaused) return;
    const isFuncOk = fnText === drug.primaryFunction;
    const isNameOk = nameCorrect ?? false;
    const earned = computePoints(isNameOk, isFuncOk);

    setSelectedFunction(fnText);
    setFunctionCorrect(isFuncOk);
    setPointsEarned(earned);
    setStage('ROUND_REVIEW');

    if (isFuncOk) {
      soundEngine.playCorrect();
    } else {
      soundEngine.playIncorrect();
    }

    const pickedChoice = nameChoices.find((c) => c.id === selectedNameId);
    onCompleteRound({
      drug,
      nameCorrect: isNameOk,
      functionCorrect: isFuncOk,
      pointsEarned: earned,
      hintsUsed,
      timedOut: false,
      userNameAnswer:
        answerMode === 'recall'
          ? recallInput.trim() || '未輸入'
          : pickedChoice
          ? `${pickedChoice.chineseName} (${pickedChoice.genericName})`
          : '未作答',
    });
  };

  const handleUseHint = () => {
    if (stage === 'ROUND_REVIEW' || hintsUsed >= 2) return;
    soundEngine.playClick();
    setHintsUsed((h) => Math.min(2, h + 1));
  };

  const handleCycleView = () => {
    soundEngine.playClick();
    setZoomed(false);
    setViewMode((prev) => {
      const idx = VIEW_CYCLE.indexOf(prev);
      return VIEW_CYCLE[(idx + 1) % VIEW_CYCLE.length];
    });
  };

  // Keyboard shortcuts: 1-4 answer, Z zoom, F flip side, C image comparison, Enter next
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isPaused || compareModalMode !== null) return;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;

      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        soundEngine.playClick();
        setCompareModalMode('compare');
        return;
      }
      if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        soundEngine.playClick();
        setZoomed((z) => !z);
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        handleCycleView();
        return;
      }
      if (stage === 'ROUND_REVIEW' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onNextPill();
        return;
      }
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (stage === 'GUESS_NAME' && answerMode === 'multiple_choice' && nameChoices[idx]) {
          e.preventDefault();
          handleSelectNameOption(nameChoices[idx]);
        } else if (stage === 'GUESS_FUNCTION' && functionChoices[idx]) {
          e.preventDefault();
          handleSelectFunction(functionChoices[idx]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const progressPct = ((pillIndex + (stage === 'ROUND_REVIEW' ? 1 : 0)) / Math.max(1, totalPills)) * 100;

  return (
    <div className="min-h-dvh bg-[#0F2422] text-[#F4F7F6] flex flex-col">
      {/* Top Clinical Bar */}
      <header className="w-full border-b border-white/10 bg-[#0C1E1C]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
            <span
              className="text-base sm:text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              RxBench 藥典辨識台
            </span>
            <span aria-hidden="true" className="text-[#4B6B65]">
              /
            </span>
            <span className="text-xs sm:text-sm font-mono tabular-nums text-[#D4E3DF] whitespace-nowrap shrink-0">
              第 {pillIndex + 1} / {totalPills} 題
            </span>
            {shiftLabel && (
              <>
                <span aria-hidden="true" className="hidden md:inline text-[#4B6B65]">
                  ·
                </span>
                <span className="hidden md:inline text-xs text-[#9AB5AF] truncate max-w-[240px]">
                  {shiftLabel}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            <div className="flex items-center gap-3 text-xs sm:text-sm font-mono tabular-nums">
              <span className="text-[#9AB5AF]">
                得分 <strong className="text-white font-semibold">{score}</strong>
              </span>
              <span className="hidden sm:inline text-[#4B6B65]" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline text-[#9AB5AF]">
                連對 <strong className="text-[#6BC5B8] font-semibold">{streak}</strong>
              </span>
              {timedMode && (
                <>
                  <span className="text-[#4B6B65]" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      timeLeft <= 8 ? 'text-[#F87171]' : 'text-[#F5B971]'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {timeLeft}s
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? '開啟音效' : '靜音'}
                className="w-9 h-9 rounded-lg border border-white/12 bg-[#132F2C] hover:bg-[#1A3E3A] flex items-center justify-center text-[#C8D8D4] transition-colors cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onPause}
                aria-label="暫停班次"
                className="h-9 px-3 rounded-lg border border-white/12 bg-[#132F2C] hover:bg-[#1A3E3A] inline-flex items-center gap-1.5 text-xs font-medium text-[#E0ECE9] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">暫停</span>
              </button>
            </div>
          </div>
        </div>
        {/* Thin progress bar */}
        <div className="h-[2px] w-full bg-white/8">
          <div
            className="h-full bg-[#1EA597] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Main Dispensing Bench 2-Column Workspace */}
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 py-5 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Specimen Inspection Stage */}
          <section className="lg:col-span-6 rounded-xl bg-[#F4F7F6] text-[#102320] p-4 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-xs text-[#4C6560]">
                <span className="font-semibold text-[#102320]">檢體外觀微距台</span>
                <span aria-hidden="true">·</span>
                <span>{drug.dosageForm}</span>
                {isReinforcement && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#B85B0A]">
                      錯題強化（曾錯 {priorMisses} 次）
                    </span>
                  </>
                )}
              </div>
              <span className="text-xs font-mono text-[#5B746F]">
                {drug.origin === 'taiwan' ? '台灣健保題庫' : 'NIH 實拍題庫'}
              </span>
            </div>

            <PillRenderer
              drug={drug}
              viewMode={viewMode}
              zoomed={zoomed}
              hideNameInAlt={stage !== 'ROUND_REVIEW'}
              hintLabel={zoomed ? '移動檢視 2.1× · 點擊開啟高解析對比台' : '點擊圖片放大檢視高解析細節'}
              onClick={() => {
                soundEngine.playClick();
                setCompareModalMode('single');
              }}
            />

            {/* Inspection Controls Bar */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E4ECE9]">
                {(
                  [
                    ['both', '雙面'],
                    ['front', '正面'],
                    ['back', '背面'],
                  ] as [PillViewMode, string][]
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setZoomed(false);
                      setViewMode(mode);
                    }}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      viewMode === mode && !zoomed
                        ? 'bg-white text-[#102320] shadow-xs font-semibold'
                        : 'text-[#4C6560] hover:text-[#102320]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCycleView}
                  className="px-2.5 py-1.5 rounded-lg border border-[#CFDAD6] bg-white hover:bg-[#ECF2F0] text-xs font-medium text-[#2A423D] inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="快速切換視角 (F)"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>翻面</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setZoomed((z) => !z);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    zoomed
                      ? 'bg-[#0D7A6F] border-[#0D7A6F] text-white'
                      : 'bg-white border-[#CFDAD6] text-[#2A423D] hover:bg-[#ECF2F0]'
                  }`}
                  title="切換台面 2.1× 放大鏡 (Z)"
                >
                  {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
                  <span>2.1× 放大</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setCompareModalMode('single');
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-[#CFDAD6] bg-white hover:bg-[#ECF2F0] text-xs font-medium text-[#2A423D] inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="全螢幕高解析放大細節"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>高解析</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setCompareModalMode('compare');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#0D7A6F]/45 bg-[#E9F5F3] hover:bg-[#D8EFEA] text-xs font-semibold text-[#0A5F56] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="開啟兩張藥品圖片並排比較 (C)"
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  <span>影像對比</span>
                </button>
              </div>
            </div>

            {/* Clinical Hints Area */}
            <div className="mt-4 pt-4 border-t border-[#DCE5E2]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#4C6560]">調劑線索提示</span>
                {stage !== 'ROUND_REVIEW' && hintsUsed < 2 && (
                  <button
                    type="button"
                    onClick={handleUseHint}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A6F] hover:text-[#085C53] transition-colors cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>
                      {hintsUsed === 0
                        ? '使用提示 1：顯示藥理分類 (-15分)'
                        : '使用提示 2：顯示劑量與廠牌／外觀線索 (-25分)'}
                    </span>
                  </button>
                )}
              </div>

              {hintsUsed === 0 && stage !== 'ROUND_REVIEW' && (
                <p className="mt-1.5 text-xs text-[#6B827D]">
                  提示：點擊藥品圖片可放大查看最高 3.1× 高解析細節；按 C 或點擊「影像對比」可將兩顆相似劑型藥品並排比對。
                </p>
              )}

              {hintsUsed >= 1 && (
                <div className="mt-2.5 space-y-1.5 text-xs text-[#1D3531] bg-white rounded-lg border border-[#DCE5E2] p-3">
                  <div>
                    <span className="font-semibold text-[#0D7A6F]">提示 1 · 藥理分類：</span>
                    <span>
                      {drug.systemLabel} / {drug.drugClass}
                    </span>
                  </div>
                  {hintsUsed >= 2 && (
                    <div>
                      <span className="font-semibold text-[#B85B0A]">提示 2 · 規格線索：</span>
                      <span>
                        劑量 {drug.strength} · {drug.dosageForm}
                        {drug.manufacturer ? ` · 常見廠牌：${drug.manufacturer}` : ''}
                        {` · ${drug.appearance.description}`}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* RIGHT COLUMN: Two-Stage Clinical Recall Panel */}
          <section className="lg:col-span-6 rounded-xl bg-white text-[#102320] p-5 sm:p-6 shadow-sm">
            {/* Stage Indicator Line — clean unboxed typography */}
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E3EBE8]">
              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`font-semibold ${
                    stage === 'GUESS_NAME' ? 'text-[#0D7A6F]' : 'text-[#5C7570]'
                  }`}
                >
                  01. 辨識藥品名稱
                </span>
                <span aria-hidden="true" className="text-[#B5C6C2]">
                  /
                </span>
                <span
                  className={`font-semibold ${
                    stage === 'GUESS_FUNCTION' ? 'text-[#0D7A6F]' : 'text-[#5C7570]'
                  }`}
                >
                  02. 確認臨床適應症
                </span>
                <span aria-hidden="true" className="text-[#B5C6C2]">
                  /
                </span>
                <span
                  className={`font-semibold ${
                    stage === 'ROUND_REVIEW' ? 'text-[#0D7A6F]' : 'text-[#5C7570]'
                  }`}
                >
                  03. 臨床藥典解析
                </span>
              </div>
              <span className="text-xs font-mono text-[#68807B]">
                {answerMode === 'recall' ? '自由輸入' : '四選一'}
              </span>
            </div>

            {/* STAGE 1: GUESS DRUG NAME */}
            {stage === 'GUESS_NAME' && (
              <div className="mt-5">
                <h2 className="text-xl sm:text-2xl font-semibold text-[#102320]">
                  這顆藥品是什麼名稱？
                </h2>
                <p className="mt-1.5 text-sm text-[#4C6560]">
                  {answerMode === 'recall'
                    ? '請輸入中文商品名（如：脈優）、中文學名或英文學名／商品名（如：Amlodipine 或 Norvasc）。'
                    : '觀察左側藥品顏色、形狀、刻字與剝痕，選出正確藥品（可按鍵盤 1–4）。'}
                </p>

                {answerMode === 'multiple_choice' ? (
                  <div className="mt-5 space-y-2.5">
                    {nameChoices.map((choice, idx) => {
                      const picked = selectedNameId === choice.id;
                      const showResult = selectedNameId !== null;
                      const isRightOption = choice.id === drug.id;

                      let btnStyle =
                        'border-[#D8E3DF] bg-[#F8FAF9] hover:border-[#0D7A6F] hover:bg-[#EFF7F5] text-[#102320]';
                      if (showResult) {
                        if (isRightOption) {
                          btnStyle = 'border-[#059669] bg-[#ECFDF5] text-[#065F46]';
                        } else if (picked && !isRightOption) {
                          btnStyle = 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]';
                        } else {
                          btnStyle = 'border-[#E6EEEC] bg-[#FAFBFB] text-[#8CA09C]';
                        }
                      }

                      return (
                        <button
                          key={choice.id}
                          type="button"
                          disabled={showResult}
                          onClick={() => handleSelectNameOption(choice)}
                          className={`w-full text-left px-4 py-3.5 rounded-lg border transition-colors flex items-center justify-between gap-3 cursor-pointer ${btnStyle}`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-6 h-6 rounded border border-current/25 flex items-center justify-center text-xs font-mono tabular-nums shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm sm:text-base font-semibold truncate">
                                {choice.chineseName}
                                <span className="ml-2 text-xs font-normal opacity-80">
                                  {choice.brandName}
                                </span>
                              </div>
                              <div className="text-xs opacity-75 truncate mt-0.5 font-mono">
                                {choice.genericName} · {choice.chineseGeneric}
                              </div>
                            </div>
                          </div>
                          {showResult && isRightOption && (
                            <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0" />
                          )}
                          {showResult && picked && !isRightOption && (
                            <XCircle className="w-5 h-5 text-[#DC2626] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <form onSubmit={handleSubmitRecall} className="mt-5 space-y-3">
                    <input
                      ref={inputRef}
                      type="text"
                      value={recallInput}
                      onChange={(e) => setRecallInput(e.target.value)}
                      disabled={nameCorrect !== null}
                      placeholder="輸入中文商品名或中英文學名（例如：脈優、Norvasc、Amlodipine）"
                      className="w-full px-4 py-3 rounded-lg border border-[#C8D6D2] bg-[#F8FAF9] text-sm sm:text-base text-[#102320] placeholder:text-[#7D948F] focus:outline-none focus:border-[#0D7A6F] focus:bg-white"
                    />
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="submit"
                        disabled={!recallInput.trim() || nameCorrect !== null}
                        className="px-5 py-2.5 rounded-lg bg-[#0D7A6F] hover:bg-[#0A635A] disabled:opacity-45 text-white text-sm font-semibold transition-colors cursor-pointer"
                      >
                        送出藥名判斷
                      </button>
                      <button
                        type="button"
                        disabled={nameCorrect !== null}
                        onClick={() => {
                          setRecallInput('（跳過）');
                          setNameCorrect(false);
                          soundEngine.playIncorrect();
                          autoAdvanceTimer.current = window.setTimeout(() => {
                            setStage('GUESS_FUNCTION');
                          }, 350);
                        }}
                        className="text-xs font-medium text-[#5C7570] hover:text-[#102320] transition-colors cursor-pointer"
                      >
                        不確定，直接進入第二階段
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* STAGE 2: GUESS CLINICAL FUNCTION */}
            {stage === 'GUESS_FUNCTION' && (
              <div className="mt-5">
                {/* Brief feedback line from Stage 1 */}
                <div
                  className={`mb-4 px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm flex items-center justify-between gap-2 ${
                    nameCorrect
                      ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                      : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {nameCorrect ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span className="truncate">
                      {nameCorrect ? '名稱正確：' : '正確藥名為：'}
                      <strong>
                        {drug.chineseName}（{drug.genericName} / {drug.brandName}）
                      </strong>
                    </span>
                  </div>
                </div>

                <h2 className="text-xl sm:text-2xl font-semibold text-[#102320]">
                  此藥品的主要臨床適應症為何？
                </h2>
                <p className="mt-1.5 text-sm text-[#4C6560]">
                  確認 <strong className="text-[#102320]">{drug.chineseName}</strong>（{drug.genericName}）在臨床上最核心的治療用途（可按鍵盤 1–4）。
                </p>

                <div className="mt-5 space-y-2.5">
                  {functionChoices.map((fnText, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectFunction(fnText)}
                      className="w-full text-left px-4 py-3.5 rounded-lg border border-[#D8E3DF] bg-[#F8FAF9] hover:border-[#0D7A6F] hover:bg-[#EFF7F5] text-[#102320] transition-colors flex items-start gap-3 cursor-pointer"
                    >
                      <span className="w-6 h-6 mt-0.5 rounded border border-[#102320]/20 flex items-center justify-center text-xs font-mono tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-sm leading-relaxed">{fnText}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STAGE 3: ROUND REVIEW & CLINICAL EXAM PEARL */}
            {stage === 'ROUND_REVIEW' && (
              <div className="mt-5 space-y-4">
                {/* Dual-coded outcome banner */}
                <div
                  className={`p-4 rounded-lg border flex flex-wrap items-center justify-between gap-2 ${
                    nameCorrect && functionCorrect
                      ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                      : nameCorrect || functionCorrect
                      ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                      : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    {nameCorrect && functionCorrect ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        <span>藥名與臨床適應症完全正確</span>
                      </>
                    ) : nameCorrect || functionCorrect ? (
                      <>
                        <AlertTriangle className="w-5 h-5 shrink-0" />
                        <span>
                          {nameCorrect ? '藥名答對，適應症需加強' : '適應症答對，藥品外觀需再複習'}
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 shrink-0" />
                        <span>{timedOut ? '本題作答逾時，已排入錯題強化' : '本題答錯，系統已自動排入後續複習'}</span>
                      </>
                    )}
                  </div>
                  <span className="font-mono tabular-nums text-sm font-semibold">
                    +{pointsEarned} 分
                  </span>
                </div>

                {/* Drug Identity Header */}
                <div className="pb-3.5 border-b border-[#E3EBE8]">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <h2 className="text-2xl font-semibold text-[#102320]">{drug.chineseName}</h2>
                    <span className="text-sm font-medium text-[#0D7A6F]">{drug.brandName}</span>
                    <span className="text-xs font-mono text-[#5B746F]">{drug.strength}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4C6560]">
                    <span className="font-mono font-medium text-[#1D3531]">{drug.genericName}</span>
                    <span>（{drug.chineseGeneric}）</span>
                    <span aria-hidden="true">·</span>
                    <span>{drug.systemLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{drug.drugClass}</span>
                  </div>
                  {(drug.manufacturer || drug.nhiCode) && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#647B76] font-mono">
                      {drug.manufacturer && <span>廠牌：{drug.manufacturer}</span>}
                      {drug.nhiCode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>健保代碼：{drug.nhiCode}</span>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Structured Monograph Breakdown */}
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="text-xs font-semibold text-[#4C6560]">外觀與刻字辨識</dt>
                    <dd className="mt-0.5 text-[#102320] leading-relaxed">
                      {drug.appearance.description}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-[#4C6560]">主要臨床適應症</dt>
                    <dd className="mt-0.5 text-[#102320] leading-relaxed">
                      {drug.primaryFunction}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-[#4C6560]">藥理作用機轉</dt>
                    <dd className="mt-0.5 text-[#2C4540] leading-relaxed">{drug.mechanism}</dd>
                  </div>
                </dl>

                {/* Clinical Exam Pearl */}
                <div className="rounded-lg border border-[#D4E4DF] bg-[#F3F8F6] p-3.5">
                  <div className="text-xs font-semibold text-[#0D7A6F]">
                    台灣藥師國考與臨床衛教重點
                  </div>
                  <p className="mt-1 text-sm text-[#16302C] leading-relaxed">{drug.examPearl}</p>
                </div>

                {/* If function was wrong, remind what they selected */}
                {selectedFunction && !functionCorrect && (
                  <p className="text-xs text-[#991B1B]">
                    您方才選擇的適應症：「{selectedFunction}」
                  </p>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setCompareModalMode('compare');
                    }}
                    className="px-4 py-3 rounded-lg border border-[#CFDAD6] bg-[#F4F8F7] hover:bg-[#E6F1EE] text-[#102320] text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Columns2 className="w-4 h-4 text-[#0D7A6F]" />
                    <span>並排對比相似藥品</span>
                  </button>
                  <button
                    type="button"
                    onClick={onNextPill}
                    className="flex-1 py-3 px-5 rounded-lg bg-[#0D7A6F] hover:bg-[#0A645B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>
                      {pillIndex + 1 >= totalPills ? '檢視本班結算報告' : '下一顆藥品（Enter）'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {compareModalMode && (
        <PillCompareModal
          currentDrug={drug}
          initialMode={compareModalMode}
          initialCompareDrug={
            stage === 'ROUND_REVIEW' && selectedNameId && selectedNameId !== drug.id
              ? nameChoices.find((c) => c.id === selectedNameId) ?? null
              : null
          }
          hideCurrentIdentity={stage === 'GUESS_NAME'}
          onClose={() => setCompareModalMode(null)}
        />
      )}
    </div>
  );
};
