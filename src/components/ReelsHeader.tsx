import React from 'react';
import { SlidersHorizontal, Video, VideoOff } from 'lucide-react';
import { CityStats } from '../game/types';

interface ReelsHeaderProps {
  stats: CityStats;
  recordMode: boolean;
  adminOpen: boolean;
  onToggleRecordMode: () => void;
  onToggleAdmin: () => void;
}

export const ReelsHeader: React.FC<ReelsHeaderProps> = ({
  stats,
  recordMode,
  adminOpen,
  onToggleRecordMode,
  onToggleAdmin,
}) => {
  return (
    <>
      {/* Top Center Floating Reels Overlay Header — symmetrical on both 9:16 Mobile & Desktop */}
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex justify-center px-3 pt-3 sm:pt-4">
        <div
          data-testid="reels-header"
          className="pointer-events-auto flex flex-col items-center rounded-xl border border-slate-700/80 bg-slate-950/90 px-4 py-2 sm:px-6 sm:py-2.5 shadow-xl max-w-[calc(100vw-24px)]"
        >
          <span className="text-xs sm:text-sm font-extrabold tracking-wider text-amber-400 whitespace-nowrap">
            LIVE CITY BUILD
          </span>

          <div className="mt-1 flex items-center gap-3 sm:gap-6 text-slate-100">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[9px] sm:text-[11px] font-semibold tracking-wide text-slate-400">
                HOUSES
              </span>
              <span
                data-testid="stat-houses"
                className="font-mono-num text-sm sm:text-base font-bold text-white"
              >
                {stats.houses}
              </span>
            </div>

            <span className="text-slate-600" aria-hidden="true">
              /
            </span>

            <div className="flex items-baseline gap-1.5">
              <span className="text-[9px] sm:text-[11px] font-semibold tracking-wide text-slate-400">
                TOWERS
              </span>
              <span
                data-testid="stat-towers"
                className="font-mono-num text-sm sm:text-base font-bold text-sky-300"
              >
                {stats.towers}
              </span>
            </div>

            <span className="text-slate-600" aria-hidden="true">
              /
            </span>

            <div className="flex items-baseline gap-1.5">
              <span className="text-[9px] sm:text-[11px] font-semibold tracking-wide text-slate-400">
                POPULATION
              </span>
              <span
                data-testid="stat-population"
                className="font-mono-num text-sm sm:text-base font-bold text-emerald-300"
              >
                {stats.population}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Corner Utility Controls: Top-Right on Desktop, Bottom-Right on Mobile (zero clipping!) */}
      <div className="pointer-events-auto fixed bottom-4 right-3 sm:top-4 sm:bottom-auto sm:right-5 z-30 flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleRecordMode}
          aria-pressed={recordMode}
          aria-label={recordMode ? 'Exit Record Mode' : 'Record Mode'}
          title={recordMode ? 'Exit Record Mode' : 'Hide UI for Reels screen recording'}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            recordMode
              ? 'border border-white/15 bg-slate-950/35 text-slate-200 opacity-35 hover:opacity-100'
              : 'border border-slate-700 bg-slate-950/90 text-slate-100 hover:bg-slate-800 shadow-lg'
          }`}
        >
          {recordMode ? (
            <VideoOff className="w-4 h-4 shrink-0" />
          ) : (
            <Video className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span className={recordMode ? 'hidden' : 'inline'}>
            {recordMode ? 'Exit' : 'Record Mode'}
          </span>
        </button>

        {!recordMode && (
          <button
            type="button"
            onClick={onToggleAdmin}
            aria-expanded={adminOpen}
            aria-label={adminOpen ? 'Close Admin Panel' : 'Open Admin Panel'}
            title="Developer Control Panel"
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-lg ${
              adminOpen
                ? 'border-amber-400 bg-amber-500 text-slate-950'
                : 'border-slate-700 bg-slate-950/90 text-slate-100 hover:bg-slate-800'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span>Admin</span>
          </button>
        )}
      </div>
    </>
  );
};
