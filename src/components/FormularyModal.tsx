import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Search, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { DrugItem, PoolOrigin, SystemId } from '../types';
import { ALL_DRUGS, ORIGIN_OPTIONS, SYSTEM_OPTIONS } from '../data/drugs';
import { PillRenderer, type PillViewMode } from './PillRenderer';

interface FormularyModalProps {
  onClose: () => void;
}

type SearchScope = 'all' | 'name' | 'nhi' | 'indication';

const SEARCH_SCOPE_OPTIONS: { id: SearchScope; label: string; placeholder: string }[] = [
  {
    id: 'all',
    label: '全部欄位',
    placeholder: '搜尋藥品名稱、健保代碼（例：BC21571100）、臨床適應症或外觀刻字…',
  },
  {
    id: 'name',
    label: '藥品名稱',
    placeholder: '輸入中文商品名、學名或英文商品名（例：脈優、Amlodipine、Norvasc）…',
  },
  {
    id: 'nhi',
    label: '健保代碼',
    placeholder: '輸入台灣健保藥品代碼（例：BC21571100、AC44171100、BC264）…',
  },
  {
    id: 'indication',
    label: '臨床適應症',
    placeholder: '輸入臨床適應症關鍵字（例：高血壓、心衰竭、胃食道逆流、降血糖、失眠）…',
  },
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightText({ text, tokens }: { text: string; tokens: string[] }) {
  if (!tokens.length || !text) return <>{text}</>;
  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  return (
    <>
      {parts.map((part, idx) => {
        const isMatch = tokens.some((t) => part.toLowerCase() === t.toLowerCase());
        return isMatch ? (
          <mark
            key={idx}
            className="bg-[#D5F2EC] text-[#084C45] rounded-xs px-0.5 font-medium"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        );
      })}
    </>
  );
}

export const FormularyModal: React.FC<FormularyModalProps> = ({ onClose }) => {
  const [originFilter, setOriginFilter] = useState<PoolOrigin>('all');
  const [systemFilter, setSystemFilter] = useState<SystemId>('all');
  const [searchScope, setSearchScope] = useState<SearchScope>('all');
  const [query, setQuery] = useState('');
  const [selectedDrug, setSelectedDrug] = useState<DrugItem | null>(null);
  const [viewMode, setViewMode] = useState<PillViewMode>('both');
  const [zoomed, setZoomed] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && !selectedDrug && document.activeElement !== searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDrug]);

  const queryTokens = useMemo(
    () =>
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter((t) => t.length > 0),
    [query]
  );

  const activeScopeConfig = useMemo(
    () => SEARCH_SCOPE_OPTIONS.find((opt) => opt.id === searchScope) ?? SEARCH_SCOPE_OPTIONS[0],
    [searchScope]
  );

  const filteredDrugs = useMemo(() => {
    return ALL_DRUGS.filter((d) => {
      if (originFilter !== 'all' && d.origin !== originFilter) return false;
      if (systemFilter !== 'all' && d.system !== systemFilter) return false;
      if (queryTokens.length === 0) return true;

      let fields: string[];
      if (searchScope === 'name') {
        fields = [d.chineseName, d.chineseGeneric, d.genericName, d.brandName, ...d.aliases];
      } else if (searchScope === 'nhi') {
        fields = [d.nhiCode || ''];
      } else if (searchScope === 'indication') {
        fields = [d.primaryFunction, d.drugClass, d.systemLabel, d.mechanism];
      } else {
        fields = [
          d.chineseName,
          d.chineseGeneric,
          d.genericName,
          d.brandName,
          d.nhiCode || '',
          d.primaryFunction,
          d.drugClass,
          d.systemLabel,
          d.mechanism,
          d.appearance.frontImprint,
          d.appearance.backImprint,
          d.appearance.description,
          d.manufacturer || '',
          ...d.aliases,
        ];
      }

      const haystack = fields.join(' ').toLowerCase();
      return queryTokens.every((token) => haystack.includes(token));
    });
  }, [originFilter, systemFilter, searchScope, queryTokens]);

  const handleSelectDrug = (drug: DrugItem) => {
    setSelectedDrug(drug);
    setViewMode('both');
    setZoomed(false);
  };

  const handleResetFilters = () => {
    setQuery('');
    setSearchScope('all');
    setOriginFilter('all');
    setSystemFilter('all');
    searchInputRef.current?.focus();
  };

  const hasActiveFilter =
    query.trim().length > 0 ||
    searchScope !== 'all' ||
    originFilter !== 'all' ||
    systemFilter !== 'all';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="台灣健保與 NIH 藥品外觀圖鑑"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[1120px] h-dvh sm:h-[88vh] bg-[#F4F7F6] text-[#102320] sm:rounded-xl border border-white/15 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-7 py-4 bg-[#0F2422] text-white flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold">
              藥品外觀圖鑑與臨床藥典（共 {ALL_DRUGS.length} 品項）
            </h2>
            <p className="text-xs text-[#A5C2BC] mt-0.5">
              支援依據藥品名稱、台灣健保代碼或臨床適應症關鍵字即時過濾（按 / 快速聚焦搜尋）
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉圖鑑"
            className="w-9 h-9 rounded-lg border border-white/15 hover:bg-white/10 flex items-center justify-center text-[#D4E3DF] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Filters */}
        {!selectedDrug && (
          <div className="px-5 sm:px-7 py-3.5 bg-white border-b border-[#DCE5E2] space-y-3 shrink-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[240px]">
                <Search
                  aria-hidden="true"
                  className="w-4 h-4 text-[#5C7570] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="搜尋藥品名稱、健保代碼或臨床適應症關鍵字"
                  placeholder={activeScopeConfig.placeholder}
                  className="w-full pl-10 pr-9 py-2.5 rounded-lg border border-[#C6D5D0] bg-[#F8FAF9] text-sm text-[#102320] placeholder:text-[#6E8580] focus:outline-none focus:border-[#0D7A6F] focus:bg-white focus:ring-2 focus:ring-[#0D7A6F]/15 transition-colors"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      searchInputRef.current?.focus();
                    }}
                    aria-label="清除搜尋關鍵字"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md hover:bg-[#E4ECE9] text-[#5C7570] hover:text-[#102320] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Search Scope Segmented Control */}
              <div
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E4ECE9]"
                role="group"
                aria-label="搜尋欄位範圍"
              >
                {SEARCH_SCOPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSearchScope(opt.id);
                      searchInputRef.current?.focus();
                    }}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      searchScope === opt.id
                        ? 'bg-white text-[#102320] shadow-xs font-semibold'
                        : 'text-[#4C6560] hover:text-[#102320]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Origin Filter */}
              <div
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E4ECE9]"
                role="group"
                aria-label="題庫來源篩選"
              >
                {ORIGIN_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOriginFilter(opt.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      originFilter === opt.id
                        ? 'bg-white text-[#102320] shadow-xs font-semibold'
                        : 'text-[#4C6560] hover:text-[#102320]'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {SYSTEM_OPTIONS.map((sys) => (
                  <button
                    key={sys.id}
                    type="button"
                    onClick={() => setSystemFilter(sys.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      systemFilter === sys.id
                        ? 'bg-[#0D7A6F] border-[#0D7A6F] text-white'
                        : 'bg-[#F8FAF9] border-[#DCE5E2] text-[#4C6560] hover:border-[#0D7A6F]'
                    }`}
                  >
                    {sys.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3 text-xs text-[#5C7570]">
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 font-medium text-[#0D7A6F] hover:text-[#085C53] whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>重設篩選</span>
                  </button>
                )}
                <span className="font-mono tabular-nums whitespace-nowrap">
                  符合 {filteredDrugs.length} / {ALL_DRUGS.length} 筆
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Content: Either Grid or Selected Detail View */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          {selectedDrug ? (
            <div className="space-y-5">
              <button
                type="button"
                onClick={() => setSelectedDrug(null)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0D7A6F] hover:text-[#085C53] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>返回藥品圖鑑列表</span>
              </button>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-6 bg-white rounded-xl border border-[#DCE5E2] p-4 sm:p-5">
                  <PillRenderer
                    drug={selectedDrug}
                    viewMode={viewMode}
                    zoomed={zoomed}
                    onClick={() => setZoomed((z) => !z)}
                  />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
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
                            setZoomed(false);
                            setViewMode(mode);
                          }}
                          className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                            viewMode === mode && !zoomed
                              ? 'bg-white text-[#102320] shadow-xs font-semibold'
                              : 'text-[#4C6560]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setZoomed((z) => !z)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                        zoomed
                          ? 'bg-[#0D7A6F] border-[#0D7A6F] text-white'
                          : 'bg-white border-[#CFDAD6] text-[#2C4540]'
                      }`}
                    >
                      {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
                      <span>2.1× 放大鏡</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6 bg-white rounded-xl border border-[#DCE5E2] p-5 sm:p-6 space-y-4">
                  <div className="pb-3 border-b border-[#E3EBE8]">
                    <div className="text-xs text-[#5C7570]">
                      {selectedDrug.origin === 'taiwan' ? '台灣臨床健保藥品' : '美國 NIH 實拍藥典'} ·{' '}
                      {selectedDrug.systemLabel} · {selectedDrug.drugClass}
                    </div>
                    <h3 className="mt-1 text-2xl font-semibold text-[#102320]">
                      {selectedDrug.chineseName}
                    </h3>
                    <div className="mt-1 text-sm text-[#0D7A6F] font-medium">
                      {selectedDrug.brandName} · {selectedDrug.strength} · {selectedDrug.dosageForm}
                    </div>
                    <div className="mt-1 text-xs font-mono text-[#4C6560]">
                      學名：{selectedDrug.genericName}（{selectedDrug.chineseGeneric}）
                      {selectedDrug.nhiCode ? ` · 健保代碼：${selectedDrug.nhiCode}` : ''}
                      {selectedDrug.manufacturer ? ` · 廠牌：${selectedDrug.manufacturer}` : ''}
                    </div>
                  </div>

                  <dl className="space-y-3 text-sm">
                    <div>
                      <dt className="text-xs font-semibold text-[#4C6560]">外觀與刻字特徵</dt>
                      <dd className="mt-0.5 text-[#102320]">{selectedDrug.appearance.description}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-[#4C6560]">臨床適應症</dt>
                      <dd className="mt-0.5 text-[#102320]">{selectedDrug.primaryFunction}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-[#4C6560]">藥理作用機轉</dt>
                      <dd className="mt-0.5 text-[#2C4540]">{selectedDrug.mechanism}</dd>
                    </div>
                  </dl>

                  <div className="rounded-lg border border-[#D4E4DF] bg-[#F3F8F6] p-3.5">
                    <div className="text-xs font-semibold text-[#0D7A6F]">
                      台灣藥師國考與臨床調劑重點
                    </div>
                    <p className="mt-1 text-sm text-[#16302C] leading-relaxed">
                      {selectedDrug.examPearl}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : filteredDrugs.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <p className="text-sm text-[#4C6560]">
                查無符合「{query || activeScopeConfig.label}」的藥品資料，請嘗試其他藥品名稱、健保代碼或臨床適應症關鍵字。
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CFDAD6] bg-white hover:bg-[#EDF3F1] text-xs font-semibold text-[#102320] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>清除搜尋與所有篩選</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDrugs.map((drug) => (
                <button
                  key={drug.id}
                  type="button"
                  onClick={() => handleSelectDrug(drug)}
                  className="text-left bg-white rounded-xl border border-[#DCE5E2] hover:border-[#0D7A6F] p-3.5 transition-colors flex flex-col gap-3 cursor-pointer"
                >
                  <PillRenderer drug={drug} compact />
                  <div className="min-w-0">
                    <div className="text-xs text-[#5C7570] truncate">
                      {drug.origin === 'taiwan' ? '台灣健保' : 'NIH 實拍'} ·{' '}
                      <HighlightText text={drug.drugClass} tokens={queryTokens} />
                      {drug.nhiCode && (
                        <>
                          {' · '}
                          <span className="font-mono text-[#3F5A54]">
                            <HighlightText text={drug.nhiCode} tokens={queryTokens} />
                          </span>
                        </>
                      )}
                    </div>
                    <div className="mt-0.5 text-base font-semibold text-[#102320] truncate">
                      <HighlightText text={drug.chineseName} tokens={queryTokens} />
                      <span className="ml-1.5 text-xs font-normal text-[#4C6560]">
                        {drug.strength}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-[#0D7A6F] truncate">
                      <HighlightText
                        text={`${drug.genericName} / ${drug.brandName}`}
                        tokens={queryTokens}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-[#2C4540] line-clamp-2 leading-relaxed">
                      <HighlightText text={drug.primaryFunction} tokens={queryTokens} />
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
