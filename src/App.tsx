import { useCallback, useEffect, useState } from 'react';
import type {
  AnswerMode,
  DrugItem,
  PoolOrigin,
  ProgressState,
  RoundResult,
  ScheduledPill,
  SystemId,
} from './types';
import {
  ALL_DRUGS,
  ORIGIN_OPTIONS,
  SYSTEM_OPTIONS,
  getDrugsByClass,
  getDrugsByFilter,
} from './data/drugs';
import {
  getWeakestDrugs,
  loadProgress,
  recordDrugAttempt,
  recordShiftSummary,
  resetProgress,
  scheduleAdaptiveShift,
} from './utils/storage';
import { soundEngine } from './utils/sound';
import { TitleScreen } from './components/TitleScreen';
import { GameBoard } from './components/GameBoard';
import { PauseModal } from './components/PauseModal';
import { ShiftSummaryModal } from './components/ShiftSummaryModal';
import { PerformanceDashboard } from './components/PerformanceDashboard';
import { FormularyModal } from './components/FormularyModal';

type ScreenState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'SHIFT_SUMMARY';

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('TITLE_MENU');
  const [selectedOrigin, setSelectedOrigin] = useState<PoolOrigin>('all');
  const [selectedSystem, setSelectedSystem] = useState<SystemId>('all');
  const [answerMode, setAnswerMode] = useState<AnswerMode>('multiple_choice');
  const [shiftLength, setShiftLength] = useState<number>(10);
  const [timedMode, setTimedMode] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);

  const [showDashboard, setShowDashboard] = useState<boolean>(false);
  const [showFormulary, setShowFormulary] = useState<boolean>(false);

  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());

  const [shiftQueue, setShiftQueue] = useState<ScheduledPill[]>([]);
  const [shiftLabel, setShiftLabel] = useState<string>('');
  const [pillIndex, setPillIndex] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [isNewHighScore, setIsNewHighScore] = useState<boolean>(false);
  const [shiftRunKey, setShiftRunKey] = useState<number>(0);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      if (!next) soundEngine.playClick();
      return next;
    });
  }, []);

  const launchShift = useCallback((queue: ScheduledPill[], label: string) => {
    if (queue.length === 0) return;
    soundEngine.playClick();
    setShiftQueue(queue);
    setShiftLabel(label);
    setPillIndex(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setResults([]);
    setIsNewHighScore(false);
    setShiftRunKey((k) => k + 1);
    setShowDashboard(false);
    setShowFormulary(false);
    setScreen('PLAYING');
  }, []);

  const handleStartConfiguredShift = useCallback(() => {
    const pool = getDrugsByFilter(selectedOrigin, selectedSystem);
    if (pool.length === 0) return;
    const queue = scheduleAdaptiveShift(pool, shiftLength, progress);
    const originName = ORIGIN_OPTIONS.find((o) => o.id === selectedOrigin)?.shortLabel ?? '全部題庫';
    const sysName = SYSTEM_OPTIONS.find((s) => s.id === selectedSystem)?.label ?? '全系統綜合';
    launchShift(queue, `${originName} · ${sysName}`);
  }, [selectedOrigin, selectedSystem, shiftLength, progress, launchShift]);

  const handleDrillClass = useCallback(
    (drugClass: string) => {
      const pool = getDrugsByClass(drugClass);
      if (pool.length === 0) return;
      const queue = scheduleAdaptiveShift(pool, Math.min(15, pool.length), progress);
      launchShift(queue, `分類特訓 · ${drugClass}`);
    },
    [progress, launchShift]
  );

  const handleDrillWeakest = useCallback(
    (customDrugs?: DrugItem[]) => {
      const targetDrugs =
        customDrugs && customDrugs.length > 0
          ? customDrugs
          : getWeakestDrugs(progress, ALL_DRUGS)
              .slice(0, 15)
              .map((w) => w.drug);
      if (targetDrugs.length === 0) {
        handleStartConfiguredShift();
        return;
      }
      const queue: ScheduledPill[] = targetDrugs.map((drug) => ({
        drug,
        isReinforcement: true,
        priorMisses: progress.mastery[drug.id]?.wrongCount ?? 1,
        priorityWeight: 10,
      }));
      launchShift(queue, '錯題強化特訓');
    },
    [progress, handleStartConfiguredShift, launchShift]
  );

  const handleCompleteRound = useCallback((res: RoundResult) => {
    setScore((prev) => prev + res.pointsEarned);
    setResults((prev) => [...prev, res]);
    if (res.nameCorrect && res.functionCorrect) {
      setStreak((prev) => {
        const next = prev + 1;
        setBestStreak((best) => Math.max(best, next));
        return next;
      });
    } else {
      setStreak(0);
    }
    setProgress((prev) =>
      recordDrugAttempt(prev, res.drug, res.nameCorrect, res.functionCorrect)
    );
  }, []);

  const handleNextPill = useCallback(() => {
    soundEngine.playClick();
    if (pillIndex + 1 >= shiftQueue.length) {
      const fullCorrect = results.filter((r) => r.nameCorrect && r.functionCorrect).length;
      const nameCorrect = results.filter((r) => r.nameCorrect).length;
      const functionCorrect = results.filter((r) => r.functionCorrect).length;

      setProgress((prev) => {
        const newBest = score > prev.highScore && score > 0;
        setIsNewHighScore(newBest);
        return recordShiftSummary(prev, {
          score,
          totalPills: results.length,
          fullCorrect,
          nameCorrect,
          functionCorrect,
          bestStreak,
          mode: answerMode,
          origin: selectedOrigin,
        });
      });
      soundEngine.playShiftComplete();
      setScreen('SHIFT_SUMMARY');
    } else {
      setPillIndex((i) => i + 1);
    }
  }, [pillIndex, shiftQueue.length, results, score, bestStreak, answerMode, selectedOrigin]);

  const handleReviewMissedFromShift = useCallback(() => {
    const missed = results
      .filter((r) => !r.nameCorrect || !r.functionCorrect)
      .map((r) => r.drug);
    handleDrillWeakest(missed);
  }, [results, handleDrillWeakest]);

  const handleReturnHome = useCallback(() => {
    soundEngine.playClick();
    setShowDashboard(false);
    setShowFormulary(false);
    setScreen('TITLE_MENU');
  }, []);

  const handleResetProgress = useCallback(() => {
    soundEngine.playClick();
    setProgress(resetProgress());
  }, []);

  // Global keyboard shortcuts (Esc to close modals/toggle pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showFormulary) {
        e.preventDefault();
        setShowFormulary(false);
      } else if (showDashboard) {
        e.preventDefault();
        setShowDashboard(false);
      } else if (screen === 'PAUSED') {
        e.preventDefault();
        setScreen('PLAYING');
      } else if (screen === 'PLAYING') {
        e.preventDefault();
        setScreen('PAUSED');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showFormulary, showDashboard, screen]);

  const currentPill = shiftQueue[pillIndex];
  const nextPill = shiftQueue[pillIndex + 1]?.drug;

  return (
    <>
      {screen === 'TITLE_MENU' && (
        <TitleScreen
          selectedOrigin={selectedOrigin}
          onSelectOrigin={setSelectedOrigin}
          selectedSystem={selectedSystem}
          onSelectSystem={setSelectedSystem}
          answerMode={answerMode}
          onSelectMode={setAnswerMode}
          shiftLength={shiftLength}
          onSelectShiftLength={setShiftLength}
          timedMode={timedMode}
          onToggleTimedMode={() => {
            soundEngine.playClick();
            setTimedMode((t) => !t);
          }}
          muted={muted}
          onToggleMute={handleToggleMute}
          progress={progress}
          onStartShift={handleStartConfiguredShift}
          onDrillWeakest={() => handleDrillWeakest()}
          onOpenDashboard={() => {
            soundEngine.playClick();
            setShowDashboard(true);
          }}
          onOpenFormulary={() => {
            soundEngine.playClick();
            setShowFormulary(true);
          }}
        />
      )}

      {(screen === 'PLAYING' || screen === 'PAUSED') && currentPill && (
        <GameBoard
          key={`${shiftRunKey}-${pillIndex}`}
          scheduledPill={currentPill}
          nextDrug={nextPill}
          pillIndex={pillIndex}
          totalPills={shiftQueue.length}
          score={score}
          streak={streak}
          shiftLabel={shiftLabel}
          answerMode={answerMode}
          timedMode={timedMode}
          isPaused={screen === 'PAUSED' || showFormulary || showDashboard}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPause={() => {
            soundEngine.playClick();
            setScreen('PAUSED');
          }}
          onCompleteRound={handleCompleteRound}
          onNextPill={handleNextPill}
        />
      )}

      {screen === 'PAUSED' && (
        <PauseModal
          muted={muted}
          onToggleMute={handleToggleMute}
          onResume={() => {
            soundEngine.playClick();
            setScreen('PLAYING');
          }}
          onOpenFormulary={() => {
            soundEngine.playClick();
            setShowFormulary(true);
          }}
          onQuitToTitle={handleReturnHome}
        />
      )}

      {screen === 'SHIFT_SUMMARY' && (
        <ShiftSummaryModal
          results={results}
          score={score}
          bestStreak={bestStreak}
          isNewHighScore={isNewHighScore}
          shiftLabel={shiftLabel}
          onReviewMissed={handleReviewMissedFromShift}
          onStartNewShift={handleStartConfiguredShift}
          onOpenDashboard={() => {
            soundEngine.playClick();
            setShowDashboard(true);
          }}
          onReturnHome={handleReturnHome}
        />
      )}

      {showDashboard && (
        <PerformanceDashboard
          progress={progress}
          onClose={() => {
            soundEngine.playClick();
            setShowDashboard(false);
          }}
          onDrillClass={handleDrillClass}
          onDrillWeakDrugs={(drugs) => handleDrillWeakest(drugs)}
          onResetProgress={handleResetProgress}
        />
      )}

      {showFormulary && (
        <FormularyModal
          onClose={() => {
            soundEngine.playClick();
            setShowFormulary(false);
          }}
        />
      )}
    </>
  );
}
