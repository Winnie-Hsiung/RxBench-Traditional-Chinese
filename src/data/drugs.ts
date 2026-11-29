import type { DrugItem, PoolOrigin, SystemId } from '../types';
import { NIH_DRUGS } from './nihDrugs';
import { TAIWAN_DRUGS } from './taiwanDrugs';

export const NIH_PHOTO_BASE = 'https://data.lhncbc.nlm.nih.gov/public/Pills/';

export const ALL_DRUGS: DrugItem[] = [...TAIWAN_DRUGS, ...NIH_DRUGS];

export const ORIGIN_OPTIONS: { id: PoolOrigin; label: string; shortLabel: string; count: number }[] = [
  { id: 'all', label: '完整混合題庫（台灣＋NIH）', shortLabel: '全部題庫', count: ALL_DRUGS.length },
  { id: 'taiwan', label: '台灣臨床健保藥品', shortLabel: '台灣健保', count: TAIWAN_DRUGS.length },
  { id: 'nih', label: '美國 NIH 實拍藥典', shortLabel: 'NIH 實拍', count: NIH_DRUGS.length },
];

export const SYSTEM_OPTIONS: { id: SystemId; label: string }[] = [
  { id: 'all', label: '全系統綜合' },
  { id: 'cardiovascular', label: '心血管系統' },
  { id: 'endocrine_gi', label: '內分泌與腸胃' },
  { id: 'cns_psych', label: '中樞神經與精神' },
  { id: 'pain_rheum', label: '止痛與風濕免疫' },
  { id: 'infectious', label: '感染症抗生素' },
  { id: 'resp_spec', label: '呼吸過敏與泌尿' },
];

export const ALL_DRUG_CLASSES: string[] = Array.from(
  new Set(ALL_DRUGS.map((d) => d.drugClass))
).sort((a, b) => a.localeCompare(b, 'zh-Hant'));

export function getDrugPhotoUrl(drug: DrugItem): string | null {
  if (!drug.photoPath) return null;
  return `${NIH_PHOTO_BASE}${drug.photoPath}`;
}

export function getDrugsByFilter(origin: PoolOrigin, system: SystemId): DrugItem[] {
  return ALL_DRUGS.filter((drug) => {
    if (origin !== 'all' && drug.origin !== origin) return false;
    if (system !== 'all' && drug.system !== system) return false;
    return true;
  });
}

export function getDrugsByClass(drugClass: string): DrugItem[] {
  return ALL_DRUGS.filter((d) => d.drugClass === drugClass);
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 產生階段一「藥品名稱」四選一選項（優先挑選同系統、同來源、不重複成分的高品質干擾項）
 */
export function buildNameChoices(target: DrugItem): DrugItem[] {
  const sameSystemAndOrigin = ALL_DRUGS.filter(
    (d) =>
      d.id !== target.id &&
      d.genericName.toLowerCase() !== target.genericName.toLowerCase() &&
      d.system === target.system &&
      d.origin === target.origin
  );
  const sameSystem = ALL_DRUGS.filter(
    (d) =>
      d.id !== target.id &&
      d.genericName.toLowerCase() !== target.genericName.toLowerCase() &&
      d.system === target.system &&
      d.origin !== target.origin
  );
  const others = ALL_DRUGS.filter(
    (d) =>
      d.id !== target.id &&
      d.genericName.toLowerCase() !== target.genericName.toLowerCase() &&
      d.system !== target.system
  );

  const distractors: DrugItem[] = [];
  const usedGenerics = new Set<string>([target.genericName.toLowerCase()]);

  for (const pool of [shuffleArray(sameSystemAndOrigin), shuffleArray(sameSystem), shuffleArray(others)]) {
    for (const candidate of pool) {
      if (distractors.length >= 3) break;
      const key = candidate.genericName.toLowerCase();
      if (!usedGenerics.has(key)) {
        usedGenerics.add(key);
        distractors.push(candidate);
      }
    }
    if (distractors.length >= 3) break;
  }

  return shuffleArray([target, ...distractors]);
}

/**
 * 產生階段二「臨床適應症」四選一選項（排除同藥理分類以免出現兩個正確答案）
 */
export function buildFunctionChoices(target: DrugItem): string[] {
  const candidates = shuffleArray(
    ALL_DRUGS.filter(
      (d) =>
        d.id !== target.id &&
        d.drugClass !== target.drugClass &&
        d.primaryFunction !== target.primaryFunction
    )
  );

  const sameSystemDiffClass = candidates.filter((d) => d.system === target.system);
  const otherSystems = candidates.filter((d) => d.system !== target.system);

  const pickedFunctions: string[] = [target.primaryFunction];
  const seenClasses = new Set<string>([target.drugClass]);

  for (const pool of [sameSystemDiffClass, otherSystems]) {
    for (const item of pool) {
      if (pickedFunctions.length >= 4) break;
      if (!seenClasses.has(item.drugClass) && !pickedFunctions.includes(item.primaryFunction)) {
        seenClasses.add(item.drugClass);
        pickedFunctions.push(item.primaryFunction);
      }
    }
    if (pickedFunctions.length >= 4) break;
  }

  return shuffleArray(pickedFunctions);
}

function normalizeAnswer(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[\s\-_/.,()（）錠膠囊膜衣口溶腸溶緩釋微粒持續性]/g, '');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

/**
 * 自由輸入模式比對：支援中文商品名、中文學名、英文學名、英文商品名與輕微英文拼字容錯
 */
export function matchesDrugRecall(input: string, drug: DrugItem): boolean {
  const norm = normalizeAnswer(input);
  if (norm.length < 2) return false;

  const validTargets = new Set<string>([
    normalizeAnswer(drug.chineseName),
    normalizeAnswer(drug.chineseGeneric),
    normalizeAnswer(drug.genericName),
    ...drug.brandName.split('/').map((b) => normalizeAnswer(b)),
    ...drug.aliases.map((a) => normalizeAnswer(a)),
  ]);

  for (const target of validTargets) {
    if (!target || target.length < 2) continue;
    if (norm === target) return true;
    // Allow minor English typo tolerance (distance <= 1 for 5+ letters, <= 2 for 8+ letters)
    const isAscii = /^[a-z0-9]+$/.test(norm) && /^[a-z0-9]+$/.test(target);
    if (isAscii) {
      const dist = levenshtein(norm, target);
      if (target.length >= 8 && dist <= 2) return true;
      if (target.length >= 5 && dist <= 1) return true;
    }
  }
  return false;
}
