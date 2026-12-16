import React from 'react';
import {
  Brain,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  IndianRupee,
  MapPin,
  TrainFront,
  X,
} from 'lucide-react';
import { getJobById } from '../data/jobs';
import {
  CitizenLiveTelemetry,
  CitizenRecord,
  FollowCameraMode,
  TrainTelemetry,
} from '../game/types';

interface FollowDirectorHudProps {
  citizen: CitizenRecord | null;
  telemetry: CitizenLiveTelemetry | null;
  followCameraMode: FollowCameraMode;
  followTrain: boolean;
  trainTelemetry: TrainTelemetry;
  isThinking: boolean;
  onChangeCameraMode: (mode: FollowCameraMode) => void;
  onPrevCitizen: () => void;
  onNextCitizen: () => void;
  onThinkNow: (citizenId: string) => void;
  onOpenProfile: (citizenId: string) => void;
  onStopFollow: () => void;
}

export const FollowDirectorHud: React.FC<FollowDirectorHudProps> = ({
  citizen,
  telemetry,
  followCameraMode,
  followTrain,
  trainTelemetry,
  isThinking,
  onChangeCameraMode,
  onPrevCitizen,
  onNextCitizen,
  onThinkNow,
  onOpenProfile,
  onStopFollow,
}) => {
  if (!citizen && !followTrain) return null;

  // Train Director HUD Mode
  if (followTrain && !citizen) {
    const isBoarding =
      trainTelemetry.phase === 'boarding_city' || trainTelemetry.phase === 'boarding_village';
    return (
      <div
        className="fixed bottom-14 left-1/2 -translate-x-1/2 z-30 w-[94vw] max-w-[540px] rounded-2xl bg-[#0b1220]/95 border border-sky-400/40 shadow-2xl px-4 py-3 text-white"
        data-testid="follow-director-hud"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/50 flex items-center justify-center shrink-0">
              <TrainFront className="w-5 h-5 text-sky-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-sky-200">
                  Intercity Express Cam
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                    isBoarding
                      ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                      : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                  }`}
                >
                  {isBoarding
                    ? `STOPPED: ${trainTelemetry.stationName}`
                    : `EN ROUTE → ${trainTelemetry.nextStationName}`}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {trainTelemetry.passengersOnboard} passenger
                {trainTelemetry.passengersOnboard === 1 ? '' : 's'} onboard • Connecting Live City &amp; Kisanpur Village
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onStopFollow}
            className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Exit
          </button>
        </div>
      </div>
    );
  }

  if (!citizen) return null;
  const job = getJobById(citizen.jobId);
  const workPct = telemetry?.workProgress ?? 0;
  const regionLabel =
    telemetry?.region === 'farmland'
      ? 'Kisanpur Farmlands'
      : telemetry?.region === 'village'
        ? 'Kisanpur Village'
        : telemetry?.region === 'highway'
          ? 'Intercity Highway'
          : 'Live City';

  return (
    <div
      className="fixed bottom-14 left-1/2 -translate-x-1/2 z-30 w-[94vw] max-w-[600px] rounded-2xl bg-[#0b1220]/95 border border-amber-400/40 shadow-2xl px-3.5 py-3 text-white space-y-2.5"
      data-testid="follow-director-hud"
    >
      {/* Top Row: Prev/Next + Citizen Name + Camera Modes + Exit */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onPrevCitizen}
            title="Previous Citizen"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onNextCitizen}
            title="Next Citizen"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenProfile(citizen.id)}
            className="text-left min-w-0 ml-1 cursor-pointer group"
          >
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black text-amber-300 group-hover:underline truncate">
                {citizen.displayName ? `${citizen.displayName} (${citizen.username})` : citizen.username}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-bold text-slate-200">
                {citizen.brain.mood}
              </span>
              {telemetry?.onTrain && (
                <span className="px-1.5 py-0.5 rounded bg-sky-500/25 border border-sky-400/40 text-[10px] font-extrabold text-sky-200 flex items-center gap-1">
                  <TrainFront className="w-3 h-3" />
                  On Train
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[10px] text-slate-300">
              <span>{job.title}</span>
              <span>•</span>
              <span className="text-emerald-300 font-bold flex items-center gap-0.5">
                <MapPin className="w-2.5 h-2.5" />
                {telemetry?.zone ?? regionLabel}
              </span>
              <span>•</span>
              <span className="text-amber-200 font-bold flex items-center">
                <IndianRupee className="w-2.5 h-2.5" />
                {citizen.bankBalance.toLocaleString('en-IN')}
              </span>
            </div>
          </button>
        </div>

        {/* 3 Follow Camera Angle Buttons */}
        <div className="flex items-center gap-1">
          {(
            [
              ['iso', 'Iso', Compass],
              ['close', 'Close', Eye],
              ['orbit', 'Orbit', Camera],
            ] as const
          ).map(([mode, label, Icon]) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeCameraMode(mode)}
              data-testid={`follow-cam-${mode}`}
              className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border flex items-center gap-1 cursor-pointer ${
                followCameraMode === mode
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-white/5 text-slate-200 border-white/15 hover:bg-white/15'
              }`}
            >
              <Icon className="w-3 h-3" />
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onThinkNow(citizen.id)}
            disabled={isThinking}
            title="Ask Citizen Brain to Think Now"
            className="px-2 py-1 rounded-lg text-[10px] font-extrabold bg-fuchsia-600/80 hover:bg-fuchsia-500 disabled:opacity-50 text-white flex items-center gap-1 cursor-pointer"
          >
            <Brain className="w-3 h-3" />
            {isThinking ? '...' : 'Think'}
          </button>
          <button
            type="button"
            onClick={onStopFollow}
            title="Stop Following"
            className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Thought & Activity + Work Shift Progress Bar */}
      <div className="rounded-xl bg-slate-900/90 border border-white/10 px-3 py-2 space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-sky-200 font-semibold truncate">
            {telemetry?.activity ?? citizen.brain.activity}
          </span>
          <span className="text-[10px] text-emerald-300 font-bold shrink-0">
            Shifts: {citizen.shiftsCompleted} (+₹{citizen.totalEarned.toLocaleString('en-IN')})
          </span>
        </div>

        <p className="text-[11px] italic text-slate-200 line-clamp-1">
          &ldquo;{citizen.brain.thought}&rdquo;
        </p>

        {workPct > 0 && (
          <div className="space-y-0.5">
            <div className="flex justify-between text-[10px] font-bold text-amber-300">
              <span>Live Work / Harvest Shift Progress</span>
              <span>{workPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all duration-300"
                style={{ width: `${Math.min(100, workPct)}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
