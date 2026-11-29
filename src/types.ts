export type SystemId =
  | 'all'
  | 'cardiovascular'
  | 'endocrine_gi'
  | 'cns_psych'
  | 'pain_rheum'
  | 'infectious'
  | 'resp_spec';

export type PoolOrigin = 'all' | 'taiwan' | 'nih';

export type AnswerMode = 'multiple_choice' | 'recall';

export type PillShape =
  | 'round'
  | 'oval'
  | 'capsule'
  | 'octagon'
  | 'heart'
  | 'square'
  | 'diamond'
  | 'oblong';

export type ScoreLine = 'none' | 'single' | 'cross';

export interface PillAppearance {
  shape: PillShape;
  colorPrimary: string;
  colorSecondary?: string;
  isTransparentBody?: boolean;
  beadsColor?: string;
  bandColor?: string;
  frontImprint: string;
  backImprint: string;
  frontScore: ScoreLine;
  backScore: ScoreLine;
  finish: 'matte' | 'film' | 'glossy';
  description: string;
}

export interface DrugItem {
  id: string;
  origin: 'taiwan' | 'nih';
  chineseName: string;
  chineseGeneric: string;
  genericName: string;
  brandName: string;
  aliases: string[];
  strength: string;
  dosageForm: string;
  system: Exclude<SystemId, 'all'>;
  systemLabel: string;
  drugClass: string;
  primaryFunction: string;
  mechanism: string;
  examPearl: string;
  nhiCode?: string;
  manufacturer?: string;
  photoPath?: string;
  appearance: PillAppearance;
}

export interface ScheduledPill {
  drug: DrugItem;
  isReinforcement: boolean;
  priorMisses: number;
  priorityWeight: number;
}

export interface RoundResult {
  drug: DrugItem;
  nameCorrect: boolean;
  functionCorrect: boolean;
  pointsEarned: number;
  hintsUsed: number;
  timedOut: boolean;
  userNameAnswer: string;
}

export interface DrugMasteryRecord {
  attempts: number;
  nameCorrect: number;
  functionCorrect: number;
  fullCorrect: number;
  wrongCount: number;
  consecutiveFullCorrect: number;
  lastSeenAt: number;
}

export interface ShiftHistoryEntry {
  timestamp: number;
  score: number;
  totalPills: number;
  fullCorrect: number;
  nameCorrect: number;
  functionCorrect: number;
  bestStreak: number;
  mode: AnswerMode;
  origin: PoolOrigin;
}

export interface ProgressState {
  highScore: number;
  totalShifts: number;
  mastery: Record<string, DrugMasteryRecord>;
  history: ShiftHistoryEntry[];
}
