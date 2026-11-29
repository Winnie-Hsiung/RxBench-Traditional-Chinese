import React from 'react';
import { BookOpen, Home, Play, Volume2, VolumeX } from 'lucide-react';

interface PauseModalProps {
  muted: boolean;
  onToggleMute: () => void;
  onResume: () => void;
  onOpenFormulary: () => void;
  onQuitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  muted,
  onToggleMute,
  onResume,
  onOpenFormulary,
  onQuitToTitle,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="班次暫停選單"
    >
      <div className="w-full max-w-[380px] rounded-xl bg-[#F4F7F6] text-[#102320] border border-white/15 shadow-2xl p-6">
        <h2
          className="text-xl font-semibold text-[#102320]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          調劑班次已暫停
        </h2>
        <p className="mt-1 text-xs text-[#5C7570]">
          計時已暫時停止。您可隨時繼續作答或先翻閱藥品外觀圖鑑。
        </p>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 px-4 rounded-lg bg-[#0D7A6F] hover:bg-[#0A645B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>繼續班次（Esc）</span>
          </button>

          <button
            type="button"
            onClick={onOpenFormulary}
            className="w-full py-2.5 px-4 rounded-lg border border-[#CFDAD6] bg-white hover:bg-[#EDF3F1] text-[#1D3531] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#0D7A6F]" />
            <span>查詢藥品圖鑑</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="w-full py-2.5 px-4 rounded-lg border border-[#CFDAD6] bg-white hover:bg-[#EDF3F1] text-[#1D3531] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#0D7A6F]" />}
            <span>{muted ? '目前靜音（點擊開啟音效）' : '音效已開啟（點擊靜音）'}</span>
          </button>

          <button
            type="button"
            onClick={onQuitToTitle}
            className="w-full py-2.5 px-4 rounded-lg border border-[#E5C9C9] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>結束本班並返回首頁</span>
          </button>
        </div>
      </div>
    </div>
  );
};
