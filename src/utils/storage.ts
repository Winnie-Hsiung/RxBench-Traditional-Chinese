import type {
  AnswerMode,
  DrugItem,
  PoolOrigin,
  ProgressState,
  ScheduledPill,
} from '../types';

const STORAGE_KEY = 'rxbench_tw_progress_v1';

const DEFAULT_PROGRESS: ProgressState = {
  highScore: 0,
  totalShifts: 0,
  mastery: {},
  history: [],
};

export function loadProgress(): ProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
      totalShifts: typeof parsed.totalShifts === 'number' ? parsed.totalShifts : 0,
      mastery: parsed.mastery && typeof parsed.mastery === 'object' ? parsed.mastery : {},
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 30) : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetProgress(): ProgressState {
  saveProgress(DEFAULT_PROGRESS);
  return { ...DEFAULT_PROGRESS, mastery: {}, history: [] };
}

export function recordDrugAttempt(
  prev: ProgressState,
  drug: DrugItem,
  nameCorrect: boolean,
  functionCorrect: boolean
): ProgressState {
  const existing = prev.mastery[drug.id] ?? {
    attempts: 0,
    nameCorrect: 0,
    functionCorrect: 0,
    fullCorrect: 0,
    wrongCount: 0,
    consecutiveFullCorrect: 0,
    lastSeenAt: 0,
  };

  const fullCorrect = nameCorrect && functionCorrect;
  const updated = {
    attempts: existing.attempts + 1,
    nameCorrect: existing.nameCorrect + (nameCorrect ? 1 : 0),
    functionCorrect: existing.functionCorrect + (functionCorrect ? 1 : 0),
    fullCorrect: existing.fullCorrect + (fullCorrect ? 1 : 0),
    wrongCount: existing.wrongCount + (fullCorrect ? 0 : 1),
    consecutiveFullCorrect: fullCorrect ? existing.consecutiveFullCorrect + 1 : 0,
    lastSeenAt: Date.now(),
  };

  const next: ProgressState = {
    ...prev,
    mastery: {
      ...prev.mastery,
      [drug.id]: updated,
    },
  };
  saveProgress(next);
  return next;
}

export function recordShiftSummary(
  prev: ProgressState,
  entry: {
    score: number;
    totalPills: number;
    fullCorrect: number;
    nameCorrect: number;
    functionCorrect: number;
    bestStreak: number;
    mode: AnswerMode;
    origin: PoolOrigin;
  }
): ProgressState {
  const next: ProgressState = {
    ...prev,
    highScore: Math.max(prev.highScore, entry.score),
    totalShifts: prev.totalShifts + 1,
    history: [
      {
        timestamp: Date.now(),
        ...entry,
      },
      ...prev.history,
    ].slice(0, 30),
  };
  saveProgress(next);
  return next;
}

export function isDrugMastered(progress: ProgressState, drugId: string): boolean {
  const rec = progress.mastery[drugId];
  if (!rec) return false;
  return rec.consecutiveFullCorrect >= 2 || (rec.fullCorrect >= 2 && rec.fullCorrect / rec.attempts >= 0.8);
}

export function countMastered(progress: ProgressState, drugs: DrugItem[]): number {
  return drugs.filter((d) => isDrugMastered(progress, d.id)).length;
}

export interface OverallStats {
  totalAttempts: number;
  nameAccuracyPct: number | null;
  functionAccuracyPct: number | null;
  overallAccuracyPct: number | null;
  practicedCount: number;
}

export function computeOverallStats(progress: ProgressState): OverallStats {
  const records = Object.values(progress.mastery);
  let totalAttempts = 0;
  let nameCorrect = 0;
  let functionCorrect = 0;
  let fullCorrect = 0;

  for (const r of records) {
    totalAttempts += r.attempts;
    nameCorrect += r.nameCorrect;
    functionCorrect += r.functionCorrect;
    fullCorrect += r.fullCorrect;
  }

  return {
    totalAttempts,
    practicedCount: records.filter((r) => r.attempts > 0).length,
    nameAccuracyPct: totalAttempts > 0 ? Math.round((nameCorrect / totalAttempts) * 100) : null,
    functionAccuracyPct: totalAttempts > 0 ? Math.round((functionCorrect / totalAttempts) * 100) : null,
    overallAccuracyPct: totalAttempts > 0 ? Math.round((fullCorrect / totalAttempts) * 100) : null,
  };
}

export interface WeakDrugEntry {
  drug: DrugItem;
  wrongCount: number;
  attempts: number;
  accuracyPct: number;
}

export function getWeakestDrugs(progress: ProgressState, drugs: DrugItem[]): WeakDrugEntry[] {
  const list: WeakDrugEntry[] = [];
  for (const drug of drugs) {
    const rec = progress.mastery[drug.id];
    if (!rec || rec.wrongCount === 0) continue;
    if (isDrugMastered(progress, drug.id)) continue;
    const accuracyPct = Math.round((rec.fullCorrect / Math.max(1, rec.attempts)) * 100);
    list.push({
      drug,
      wrongCount: rec.wrongCount,
      attempts: rec.attempts,
      accuracyPct,
    });
  }
  return list.sort((a, b) => {
    if (a.accuracyPct !== b.accuracyPct) return a.accuracyPct - b.accuracyPct;
    return b.wrongCount - a.wrongCount;
  });
}

export interface ClassPerformanceRow {
  drugClass: string;
  systemLabel: string;
  totalDrugs: number;
  masteredDrugs: number;
  attempts: number;
  nameAccuracyPct: number | null;
  functionAccuracyPct: number | null;
  overallAccuracyPct: number | null;
}

export function computeClassPerformance(
  progress: ProgressState,
  drugs: DrugItem[]
): ClassPerformanceRow[] {
  const map = new Map<
    string,
    {
      systemLabel: string;
      totalDrugs: number;
      masteredDrugs: number;
      attempts: number;
      nameCorrect: number;
      functionCorrect: number;
      fullCorrect: number;
    }
  >();

  for (const drug of drugs) {
    const entry = map.get(drug.drugClass) ?? {
      systemLabel: drug.systemLabel,
      totalDrugs: 0,
      masteredDrugs: 0,
      attempts: 0,
      nameCorrect: 0,
      functionCorrect: 0,
      fullCorrect: 0,
    };
    entry.totalDrugs += 1;
    if (isDrugMastered(progress, drug.id)) entry.masteredDrugs += 1;

    const rec = progress.mastery[drug.id];
    if (rec) {
      entry.attempts += rec.attempts;
      entry.nameCorrect += rec.nameCorrect;
      entry.functionCorrect += rec.functionCorrect;
      entry.fullCorrect += rec.fullCorrect;
    }
    map.set(drug.drugClass, entry);
  }

  return Array.from(map.entries()).map(([drugClass, val]) => ({
    drugClass,
    systemLabel: val.systemLabel,
    totalDrugs: val.totalDrugs,
    masteredDrugs: val.masteredDrugs,
    attempts: val.attempts,
    nameAccuracyPct: val.attempts > 0 ? Math.round((val.nameCorrect / val.attempts) * 100) : null,
    functionAccuracyPct:
      val.attempts > 0 ? Math.round((val.functionCorrect / val.attempts) * 100) : null,
    overallAccuracyPct:
      val.attempts > 0 ? Math.round((val.fullCorrect / val.attempts) * 100) : null,
  }));
}

/**
 * 自適應間隔重複抽題演算法：
 * 曾答錯且未精熟藥品權重最高，全新藥品次之，已精熟藥品低權重抽測複習
 */
export function scheduleAdaptiveShift(
  pool: DrugItem[],
  count: number,
  progress: ProgressState
): ScheduledPill[] {
  const targetCount = Math.min(count, pool.length);
  const candidates = pool.map((drug) => {
    const rec = progress.mastery[drug.id];
    let weight = 3.2; // Unseen drug baseline
    let isReinforcement = false;
    let priorMisses = 0;

    if (rec && rec.attempts > 0) {
      priorMisses = rec.wrongCount;
      if (rec.consecutiveFullCorrect === 0 && rec.wrongCount > 0) {
        weight = 9.5 + Math.min(rec.wrongCount * 2, 8);
        isReinforcement = true;
      } else if (isDrugMastered(progress, drug.id)) {
        weight = 0.8;
      } else {
        weight = 4.2;
      }
    }

    return { drug, isReinforcement, priorMisses, priorityWeight: weight };
  });

  const selected: ScheduledPill[] = [];
  const remaining = [...candidates];

  while (selected.length < targetCount && remaining.length > 0) {
    const totalWeight = remaining.reduce((sum, c) => sum + c.priorityWeight, 0);
    let r = Math.random() * totalWeight;
    let chosenIdx = 0;
    for (let i = 0; i < remaining.length; i++) {
      r -= remaining[i].priorityWeight;
      if (r <= 0) {
        chosenIdx = i;
        break;
      }
    }
    selected.push(remaining[chosenIdx]);
    remaining.splice(chosenIdx, 1);
  }

  return selected;
}
