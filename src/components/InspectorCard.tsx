import React, { useState } from 'react';
import {
  Activity,
  Brain,
  Briefcase,
  Building2,
  Crown,
  Crosshair,
  Flame,
  Heart,
  HeartPulse,
  Home,
  Landmark,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  Radio,
  Send,
  Shield,
  Siren,
  Skull,
  Sparkles,
  Stethoscope,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { getJobById } from '../data/jobs';
import { LANDMARK_MAP, PLOT_MAP } from '../game/cityLayout';
import { DEATH_CAUSES, ILLNESS_OPTIONS, formatRupees, getCityStats } from '../game/cityStore';
import {
  AmbulanceTelemetry,
  CitizenLiveTelemetry,
  CityState,
  DeathCause,
  InspectorSelection,
  StructureType,
} from '../game/types';

interface InspectorCardProps {
  selection: InspectorSelection;
  state: CityState;
  followingCitizenId: string | null;
  liveTelemetry: CitizenLiveTelemetry | null;
  ambulance: AmbulanceTelemetry;
  brainLoadingCitizenId: string | null;
  brainError: string | null;
  onClose: () => void;
  onFlyToCitizen: (citizenId: string) => void;
  onFlyToPlot: (plotId: number) => void;
  onTrackAmbulance: () => void;
  onSelectCitizen: (citizenId: string) => void;
  onToggleFollow: (citizenId: string) => void;
  onKillCitizen: (citizenId: string, cause?: DeathCause) => void;
  onReviveCitizen: (citizenId: string) => void;
  onOpenBankAccount: (citizenId: string) => void;
  onUpdateBankBalance: (citizenId: string, delta: number) => void;
  onSetIllness: (citizenId: string, illness: string) => void;
  onBrainThink: (citizenId: string) => void;
  onBrainChat: (citizenId: string, message: string) => Promise<void>;
  onQuickChangeJob: (citizenId: string) => void;
  onQuickBuildOnPlot: (plotId: number) => void;
  onQuickAddTowerFlat: (buildingId: string) => void;
}

const STRUCTURE_LABELS: Record<StructureType, string> = {
  cabin: 'Wooden Cabin (Like)',
  house: 'Red-Roof House (Comment)',
  tower: 'High-Rise Tower (Like+Comment+Share)',
  mansion: 'VIP Grand Mansion Estate',
};

const NEWS_BADGE: Record<string, string> = {
  BREAKING: 'bg-rose-600 text-white',
  CRIME: 'bg-red-700 text-white',
  BANK: 'bg-emerald-600 text-white',
  VIP: 'bg-amber-500 text-slate-950',
  WEATHER: 'bg-sky-600 text-white',
  CITY: 'bg-indigo-600 text-white',
  AI: 'bg-violet-600 text-white',
  VILLAGE: 'bg-lime-600 text-slate-950',
};

export const InspectorCard: React.FC<InspectorCardProps> = ({
  selection,
  state,
  followingCitizenId,
  liveTelemetry,
  ambulance,
  brainLoadingCitizenId,
  brainError,
  onClose,
  onFlyToCitizen,
  onFlyToPlot,
  onTrackAmbulance,
  onSelectCitizen,
  onToggleFollow,
  onKillCitizen,
  onReviveCitizen,
  onOpenBankAccount,
  onUpdateBankBalance,
  onSetIllness,
  onBrainThink,
  onBrainChat,
  onQuickChangeJob,
  onQuickBuildOnPlot,
  onQuickAddTowerFlat,
}) => {
  const [selectedCause, setSelectedCause] = useState<'random' | DeathCause>('random');
  const [chatInput, setChatInput] = useState('');

  if (!selection) return null;

  // =========================================================================
  // 1. CITIZEN PLAYER CARD (Gemini Brain + Live Tracking + Bank + Illness + Kill)
  // =========================================================================
  if (selection.kind === 'citizen') {
    const citizen = state.citizens.find((c) => c.id === selection.id);
    if (!citizen) return null;
    const building = state.buildings.find((b) => b.id === citizen.buildingId);
    const job = getJobById(citizen.jobId);
    const mate = citizen.mateId
      ? state.citizens.find((c) => c.id === citizen.mateId) ?? null
      : null;
    const isFollowing = followingCitizenId === citizen.id;
    const telemetry =
      liveTelemetry && liveTelemetry.citizenId === citizen.id ? liveTelemetry : null;
    const isBrainBusy = brainLoadingCitizenId === citizen.id;

    const isPolice = job.category === 'Police & Law Force';
    const isEvil = Boolean(job.isEvil);
    const isSick = citizen.illness !== 'Healthy';
    const isAmbulanceOnCitizen = ambulance.citizenId === citizen.id && ambulance.phase !== 'idle';

    const handleChatSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      const msg = chatInput.trim();
      if (!msg || isBrainBusy) return;
      setChatInput('');
      await onBrainChat(citizen.id, msg);
    };

    return (
      <aside
        data-testid="inspector-card"
        aria-label="Citizen Player Card"
        className="pointer-events-auto fixed bottom-4 left-3 sm:left-4 z-30 w-[calc(100vw-1.5rem)] max-w-[356px] max-h-[76vh] overflow-y-auto city-scroll rounded-xl border border-slate-700/90 bg-slate-950/95 p-4 text-slate-100 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              {citizen.isVip ? (
                <Crown className="w-4 h-4 text-amber-400 shrink-0" />
              ) : citizen.isDead ? (
                <Skull className="w-4 h-4 text-rose-400 shrink-0" />
              ) : (
                <User className="w-4 h-4 text-sky-400 shrink-0" />
              )}
              <h2 className="text-base font-bold text-white truncate">
                {citizen.displayName ? citizen.displayName : citizen.username}
              </h2>
              {citizen.isVip && (
                <span className="rounded bg-amber-500/20 border border-amber-400/50 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                  VIP
                </span>
              )}
              {citizen.isDead && (
                <span
                  data-testid="citizen-dead-badge"
                  className="rounded bg-rose-600/25 border border-rose-500/60 px-1.5 py-0.5 text-[10px] font-bold text-rose-300"
                >
                  {citizen.isCremated ? 'CREMATED' : 'DECEASED'}
                </span>
              )}
              {isEvil && !citizen.isDead && (
                <span className="rounded bg-red-600/25 border border-red-500/50 px-1.5 py-0.5 text-[10px] font-bold text-red-300">
                  WANTED
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {citizen.displayName ? `${citizen.username} · ` : ''}
              {citizen.gender} · Flat #{citizen.flatNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Inspector"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Death Cause & Ambulance Cremation Status OR Live Activity Tracking */}
        {citizen.isDead ? (
          <div
            data-testid="death-cause-banner"
            className="mt-3 rounded-lg border border-rose-500/50 bg-rose-950/60 px-3 py-2 text-xs text-rose-200 space-y-1.5"
          >
            <div className="font-bold text-rose-300">
              {citizen.isCremated ? 'Sacred Cremation Completed' : 'Passed Away'}
            </div>
            <div>
              Cause of Death: <span className="font-semibold text-white">{citizen.causeOfDeath}</span>
            </div>
            {citizen.isCremated ? (
              <div className="flex items-center gap-1.5 text-[11px] text-amber-300">
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span>Memorialized at Shanti Dham Moksha Ghat</span>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="flex items-center gap-1 text-[11px] text-amber-200">
                  <Siren className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>
                    {isAmbulanceOnCitizen
                      ? `Ambulance: ${ambulance.phase.replace('_', ' ')}`
                      : 'Ambulance dispatched to pickup spot'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onTrackAmbulance}
                  className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-rose-500 cursor-pointer shrink-0"
                >
                  Watch 108
                </button>
              </div>
            )}
          </div>
        ) : (
          <div
            data-testid="live-telemetry-box"
            className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
              isFollowing
                ? 'border-sky-400/70 bg-sky-950/60 text-sky-100'
                : 'border-slate-800 bg-slate-900/90 text-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-semibold text-sky-300">
                <Activity className="w-3.5 h-3.5 shrink-0" />
                <span>{isFollowing ? 'Tracking Live (Camera Locked)' : 'Live Location & Activity'}</span>
              </span>
            </div>
            <div className="mt-1 text-[11px] font-medium text-white">
              {telemetry ? telemetry.activity : citizen.brain.activity}
            </div>
            <div className="text-[10px] text-slate-400">
              {telemetry ? `Location: ${telemetry.zone}` : 'Monitoring world movement...'}
            </div>
            {telemetry && telemetry.workProgress > 0 && (
              <div className="mt-1.5 space-y-0.5">
                <div className="flex justify-between text-[10px] font-bold text-emerald-300">
                  <span>Active Work / Harvest Shift</span>
                  <span>{telemetry.workProgress}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400"
                    style={{ width: `${Math.min(100, telemetry.workProgress)}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* INDIVIDUAL GEMINI AI BRAIN PANEL (Alive Citizens) */}
        {!citizen.isDead && (
          <div
            data-testid="citizen-ai-brain"
            className="mt-3 rounded-lg border border-violet-500/40 bg-violet-950/30 p-3 text-xs space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-bold text-violet-300">
                <Brain className="w-3.5 h-3.5" />
                <span>Gemini AI Brain</span>
              </span>
              <span className="rounded bg-violet-500/25 border border-violet-400/40 px-1.5 py-0.5 text-[10px] font-semibold text-violet-200">
                Mood: {citizen.brain.mood}
              </span>
            </div>

            <p className="text-[11px] italic text-slate-200 leading-snug" data-testid="ai-thought-text">
              &ldquo;{citizen.brain.thought}&rdquo;
            </p>
            <p className="text-[10px] text-slate-400">
              Personality: {citizen.brain.personality}
            </p>

            {/* Recent Chat Bubbles */}
            {citizen.brain.chatHistory.length > 0 && (
              <div className="max-h-24 space-y-1 overflow-y-auto rounded bg-slate-950/70 p-2 city-scroll">
                {citizen.brain.chatHistory.slice(-4).map((entry, idx) => (
                  <div
                    key={`${entry.timestamp}_${idx}`}
                    className={`text-[11px] leading-snug ${
                      entry.role === 'mayor' ? 'text-amber-300' : 'text-violet-200'
                    }`}
                  >
                    <span className="font-bold">
                      {entry.role === 'mayor' ? 'You: ' : `${citizen.username}: `}
                    </span>
                    <span>{entry.text}</span>
                  </div>
                ))}
              </div>
            )}

            {brainError && (
              <p role="alert" className="text-[11px] text-rose-300">
                {brainError}
              </p>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="btn-ai-think"
                disabled={isBrainBusy}
                onClick={() => onBrainThink(citizen.id)}
                className="flex items-center gap-1 rounded-md bg-violet-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-violet-500 disabled:opacity-50 cursor-pointer shrink-0"
              >
                {isBrainBusy ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Sparkles className="w-3 h-3" />
                )}
                <span>Think</span>
              </button>

              <form onSubmit={handleChatSubmit} className="flex flex-1 items-center gap-1 min-w-0">
                <input
                  type="text"
                  data-testid="ai-chat-input"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Talk to ${citizen.username}...`}
                  maxLength={220}
                  disabled={isBrainBusy}
                  className="flex-1 min-w-0 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
                />
                <button
                  type="submit"
                  data-testid="ai-chat-send"
                  disabled={isBrainBusy || !chatInput.trim()}
                  aria-label="Send message to citizen brain"
                  className="rounded-md bg-slate-800 border border-slate-700 p-1.5 text-violet-300 hover:bg-violet-600 hover:text-white disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Citizen Profile Details */}
        <dl className="mt-3 space-y-2.5 border-t border-slate-800 pt-3 text-xs">
          {/* Job */}
          <div className="flex items-start justify-between gap-3">
            <dt className="flex items-center gap-1.5 text-slate-400 shrink-0">
              <Briefcase className="w-3.5 h-3.5" />
              <span>Job</span>
            </dt>
            <dd className="text-right">
              <div
                className={`font-semibold ${
                  isEvil
                    ? 'text-rose-300'
                    : isPolice
                      ? 'text-sky-300'
                      : 'text-amber-300'
                }`}
              >
                {job.title}
              </div>
              <div className="text-[10px] text-slate-400">{job.category}</div>
              <div className="text-[10px] text-emerald-300 font-medium">
                {citizen.shiftsCompleted} shifts · Earned {formatRupees(citizen.totalEarned)}
              </div>
            </dd>
          </div>

          {/* Bank Account & Balance */}
          <div className="flex items-start justify-between gap-3">
            <dt className="flex items-center gap-1.5 text-slate-400 shrink-0">
              <Wallet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Bank Balance</span>
            </dt>
            <dd className="text-right">
              {citizen.hasBankAccount ? (
                <div>
                  <div
                    data-testid="citizen-bank-balance"
                    className="font-mono-num font-bold text-emerald-300"
                  >
                    {formatRupees(citizen.bankBalance)}
                  </div>
                  <div className="text-[10px] text-slate-400">{citizen.accountNumber}</div>
                  {!citizen.isDead && (
                    <div className="mt-1 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onUpdateBankBalance(citizen.id, 10000)}
                        className="rounded border border-emerald-600/50 bg-emerald-950/60 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-900 cursor-pointer"
                      >
                        +₹10k
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateBankBalance(citizen.id, -10000)}
                        className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300 hover:bg-slate-700 cursor-pointer"
                      >
                        -₹10k
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-end gap-1">
                  <span className="text-slate-400">No Account</span>
                  <button
                    type="button"
                    onClick={() => onOpenBankAccount(citizen.id)}
                    className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    Open Account
                  </button>
                </div>
              )}
            </dd>
          </div>

          {/* Health / Bimari */}
          <div className="flex items-start justify-between gap-3">
            <dt className="flex items-center gap-1.5 text-slate-400 shrink-0 pt-0.5">
              <HeartPulse className={`w-3.5 h-3.5 ${isSick ? 'text-amber-400' : 'text-emerald-400'}`} />
              <span>Health / Bimari</span>
            </dt>
            <dd className="text-right">
              <div className="flex items-center justify-end gap-1.5">
                <select
                  aria-label="Citizen Health Status"
                  value={citizen.illness}
                  disabled={citizen.isDead}
                  onChange={(e) => onSetIllness(citizen.id, e.target.value)}
                  className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold focus:outline-none ${
                    isSick
                      ? 'border-amber-500/60 bg-amber-950/60 text-amber-200'
                      : 'border-slate-700 bg-slate-900 text-emerald-300'
                  }`}
                >
                  {ILLNESS_OPTIONS.map((ill) => (
                    <option key={ill} value={ill}>
                      {ill}
                    </option>
                  ))}
                </select>
                {isSick && !citizen.isDead && (
                  <button
                    type="button"
                    onClick={() => onSetIllness(citizen.id, 'Healthy')}
                    className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    Heal
                  </button>
                )}
              </div>
            </dd>
          </div>

          {/* Home */}
          <div className="flex items-start justify-between gap-3">
            <dt className="flex items-center gap-1.5 text-slate-400 shrink-0">
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </dt>
            <dd className="text-right text-slate-200">
              {building ? `${building.name} (Plot #${building.plotId})` : 'Unassigned'}
            </dd>
          </div>

          {/* Mate */}
          <div className="flex items-start justify-between gap-3">
            <dt className="flex items-center gap-1.5 text-slate-400 shrink-0">
              <Heart className="w-3.5 h-3.5 text-rose-400" />
              <span>Mate</span>
            </dt>
            <dd className="text-right font-medium text-rose-300">
              {mate ? (
                <button
                  type="button"
                  onClick={() => onSelectCitizen(mate.id)}
                  className="underline decoration-rose-400/50 hover:text-rose-200 cursor-pointer"
                >
                  {mate.username} ♥
                </button>
              ) : (
                <span className="text-slate-500">Single</span>
              )}
            </dd>
          </div>
        </dl>

        {/* Bottom Action Controls: Follow, Change Job, Kill / Revive */}
        <div className="mt-3.5 space-y-2 border-t border-slate-800 pt-3">
          {!citizen.isCremated && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="btn-follow-citizen"
                onClick={() => onToggleFollow(citizen.id)}
                aria-pressed={isFollowing}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  isFollowing
                    ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                    : 'bg-sky-600 text-white hover:bg-sky-500'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>{isFollowing ? 'Stop Follow' : 'Follow Live'}</span>
              </button>

              <button
                type="button"
                onClick={() => onQuickChangeJob(citizen.id)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Change Job
              </button>
            </div>
          )}

          {!citizen.isDead ? (
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Cause of death"
                value={selectedCause}
                onChange={(e) => setSelectedCause(e.target.value as 'random' | DeathCause)}
                className="flex-1 min-w-0 rounded-lg border border-rose-900/80 bg-slate-900 px-2 py-2 text-[11px] text-slate-200 focus:border-rose-500 focus:outline-none"
              >
                <option value="random">Random Death Cause</option>
                {DEATH_CAUSES.map((cause) => (
                  <option key={cause} value={cause}>
                    {cause}
                  </option>
                ))}
              </select>
              <button
                type="button"
                data-testid="btn-kill-citizen"
                onClick={() =>
                  onKillCitizen(
                    citizen.id,
                    selectedCause === 'random' ? undefined : selectedCause
                  )
                }
                className="flex items-center justify-center gap-1 rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500 transition-colors cursor-pointer shrink-0"
              >
                <Skull className="w-3.5 h-3.5" />
                <span>Kill</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="btn-revive-citizen"
              onClick={() => onReviveCitizen(citizen.id)}
              className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition-colors cursor-pointer"
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>
                {citizen.isCremated ? 'Reincarnate / Revive Citizen' : 'Revive at City Hospital'}
              </span>
            </button>
          )}
        </div>
      </aside>
    );
  }

  // =========================================================================
  // 2. LANDMARK INSPECTOR (Bank / Media / Police / Hospital / Mansion / Shanti Dham)
  // =========================================================================
  if (selection.kind === 'landmark') {
    const landmark = LANDMARK_MAP[selection.landmarkId];
    const stats = getCityStats(state);

    return (
      <aside
        data-testid="inspector-card"
        aria-label={`${landmark.name} Inspector`}
        className="pointer-events-auto fixed bottom-4 left-3 sm:left-4 z-30 w-[calc(100vw-1.5rem)] max-w-[360px] max-h-[74vh] overflow-y-auto city-scroll rounded-xl border border-slate-700/90 bg-slate-950/95 p-4 text-slate-100 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              {selection.landmarkId === 'bank' && <Landmark className="w-4 h-4 text-amber-400" />}
              {selection.landmarkId === 'media_house' && <Radio className="w-4 h-4 text-rose-400" />}
              {selection.landmarkId === 'police_station' && <Shield className="w-4 h-4 text-sky-400" />}
              {selection.landmarkId === 'hospital' && <Stethoscope className="w-4 h-4 text-emerald-400" />}
              {selection.landmarkId === 'mansion' && <Crown className="w-4 h-4 text-amber-400" />}
              {selection.landmarkId === 'cremation_ground' && <Flame className="w-4 h-4 text-orange-400" />}
              <h2 className="text-base font-bold text-white">{landmark.name}</h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">{landmark.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Inspector"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* SHANTI DHAM MOKSHA GHAT */}
        {selection.landmarkId === 'cremation_ground' && (
          <div className="mt-3 space-y-3 border-t border-slate-800 pt-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-orange-900/60 bg-orange-950/30 p-2.5">
                <div className="text-[10px] uppercase tracking-wide text-orange-300">Cremations</div>
                <div
                  data-testid="cremation-count"
                  className="mt-0.5 font-mono-num text-sm font-bold text-white"
                >
                  {state.cremationLog.length}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5">
                <div className="text-[10px] uppercase tracking-wide text-slate-400">108 Ambulance</div>
                <div className="mt-0.5 text-xs font-bold text-amber-300 capitalize">
                  {ambulance.phase === 'idle' ? 'Standby at Hospital' : ambulance.phase.replace('_', ' ')}
                </div>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-orange-300">
                Sacred Memorial & Ash Urn Registry
              </div>
              {state.cremationLog.length === 0 ? (
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  No cremations recorded yet. When any citizen passes away, the 108 Emergency
                  Ambulance drives to their exact location and brings them here for sacred last
                  rites.
                </p>
              ) : (
                <ul className="mt-2 max-h-52 space-y-1.5 overflow-y-auto pr-1 city-scroll">
                  {state.cremationLog.map((rec) => (
                    <li
                      key={rec.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-orange-900/50 bg-slate-900/90 px-2.5 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-amber-200 truncate">
                          {rec.displayName ? `${rec.displayName} (${rec.username})` : rec.username}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Cause: {rec.causeOfDeath}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onReviveCitizen(rec.citizenId)}
                        className="rounded bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-500 cursor-pointer shrink-0"
                      >
                        Revive
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* CITY BANK LEDGER */}
        {selection.landmarkId === 'bank' && (
          <div className="mt-3 space-y-3 border-t border-slate-800 pt-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5">
                <div className="text-[10px] uppercase tracking-wide text-slate-400">Total Vault</div>
                <div
                  data-testid="bank-total-deposits"
                  className="mt-0.5 font-mono-num text-sm font-bold text-emerald-300"
                >
                  {formatRupees(stats.totalBankDeposits)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5">
                <div className="text-[10px] uppercase tracking-wide text-slate-400">Accounts</div>
                <div className="mt-0.5 font-mono-num text-sm font-bold text-white">
                  {stats.bankAccountHolders} / {state.citizens.length}
                </div>
              </div>
            </div>

            <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-1 city-scroll">
              {[...state.citizens]
                .sort((a, b) => b.bankBalance - a.bankBalance)
                .map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectCitizen(c.id)}
                      className="min-w-0 text-left hover:text-amber-300 cursor-pointer"
                    >
                      <div className="font-semibold text-white truncate">
                        {c.displayName ? `${c.displayName} (${c.username})` : c.username}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {c.hasBankAccount ? c.accountNumber : 'No Bank Account'}
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {c.hasBankAccount ? (
                        <>
                          <span className="font-mono-num font-bold text-emerald-300">
                            {formatRupees(c.bankBalance)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateBankBalance(c.id, 25000)}
                            className="rounded border border-emerald-600/50 bg-emerald-950/60 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-900 cursor-pointer"
                          >
                            +₹25k
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenBankAccount(c.id)}
                          className="rounded bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                        >
                          Open Acc
                        </button>
                      )}
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        )}

        {/* MEDIA HOUSE 24x7 LIVE BROADCAST */}
        {selection.landmarkId === 'media_house' && (
          <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-rose-300">
              Live City Broadcast Feed ({state.newsFeed.length} bulletins)
            </div>
            <ul className="max-h-64 space-y-2 overflow-y-auto pr-1 city-scroll">
              {state.newsFeed.map((item) => (
                <li
                  key={item.id}
                  className="rounded-lg border border-slate-800 bg-slate-900/90 p-2.5 text-xs"
                >
                  <span
                    className={`inline-block rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wide ${
                      NEWS_BADGE[item.category] ?? 'bg-slate-700 text-white'
                    }`}
                  >
                    {item.category}
                  </span>
                  <p className="mt-1 text-slate-100 leading-snug">{item.headline}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* POLICE STATION HQ */}
        {selection.landmarkId === 'police_station' && (
          <div className="mt-3 space-y-3 border-t border-slate-800 pt-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-sky-300">
                Active Police Force (Constable → Commissioner)
              </div>
              <ul className="mt-1.5 space-y-1">
                {state.citizens
                  .filter((c) => getJobById(c.jobId).category === 'Police & Law Force')
                  .map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => onSelectCitizen(c.id)}
                        className="w-full flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs hover:bg-slate-800 cursor-pointer"
                      >
                        <span className="font-semibold text-white">{c.username}</span>
                        <span className="text-sky-300">{getJobById(c.jobId).title}</span>
                      </button>
                    </li>
                  ))}
              </ul>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-rose-300">
                Wanted Underworld Suspects
              </div>
              <ul className="mt-1.5 space-y-1">
                {state.citizens
                  .filter((c) => getJobById(c.jobId).isEvil)
                  .map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => onSelectCitizen(c.id)}
                        className="w-full flex items-center justify-between rounded-lg border border-rose-900/60 bg-rose-950/30 px-2.5 py-1.5 text-xs hover:bg-rose-950/60 cursor-pointer"
                      >
                        <span className="font-semibold text-white">
                          {c.username} {c.isDead ? (c.isCremated ? '(Cremated)' : '(Deceased)') : ''}
                        </span>
                        <span className="text-rose-300">{getJobById(c.jobId).title}</span>
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        )}

        {/* CITY GENERAL HOSPITAL */}
        {selection.landmarkId === 'hospital' && (
          <div className="mt-3 space-y-3 border-t border-slate-800 pt-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
                Doctors, Nurses & 108 Paramedics
              </div>
              <ul className="mt-1.5 space-y-1">
                {state.citizens
                  .filter((c) =>
                    ['doctor', 'chief_surgeon', 'cardiologist', 'nurse', 'head_nurse', 'ambulance_driver', 'paramedic'].includes(
                      c.jobId
                    )
                  )
                  .map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => onSelectCitizen(c.id)}
                        className="w-full flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs hover:bg-slate-800 cursor-pointer"
                      >
                        <span className="font-semibold text-white">{c.username}</span>
                        <span className="text-emerald-300">{getJobById(c.jobId).title}</span>
                      </button>
                    </li>
                  ))}
              </ul>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-300">
                Patients & Emergency Ward
              </div>
              {state.citizens.filter((c) => c.isDead || c.illness !== 'Healthy').length === 0 ? (
                <p className="mt-1 text-xs text-slate-400">All citizens are currently healthy.</p>
              ) : (
                <ul className="mt-1.5 space-y-1.5">
                  {state.citizens
                    .filter((c) => c.isDead || c.illness !== 'Healthy')
                    .map((c) => (
                      <li
                        key={c.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectCitizen(c.id)}
                          className="text-left min-w-0 cursor-pointer"
                        >
                          <div className="font-semibold text-white truncate">{c.username}</div>
                          <div className="text-[10px] text-amber-300">
                            {c.isDead
                              ? c.isCremated
                                ? 'Cremated at Shanti Dham'
                                : `Deceased: ${c.causeOfDeath}`
                              : c.illness}
                          </div>
                        </button>
                        {c.isDead ? (
                          <button
                            type="button"
                            onClick={() => onReviveCitizen(c.id)}
                            className="rounded bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-500 cursor-pointer shrink-0"
                          >
                            Revive
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSetIllness(c.id, 'Healthy')}
                            className="rounded bg-sky-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-sky-500 cursor-pointer shrink-0"
                          >
                            Heal
                          </button>
                        )}
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* TIWARI GRAND MANSION VIP ESTATE */}
        {selection.landmarkId === 'mansion' && (
          <div className="mt-3 space-y-3 border-t border-slate-800 pt-3">
            {(() => {
              const pankaj = state.citizens.find(
                (c) => c.isVip || c.username.toLowerCase() === '@pankaj_tiwari.0'
              );
              if (!pankaj) {
                return <p className="text-xs text-slate-400">VIP Estate ready for residency.</p>;
              }
              return (
                <>
                  <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-xs">
                    <div className="font-bold text-amber-300">
                      {pankaj.displayName ?? 'Pankaj Tiwari'} ({pankaj.username})
                    </div>
                    <div className="mt-1 text-slate-200">
                      Role: {getJobById(pankaj.jobId).title}
                    </div>
                    <div className="mt-0.5 font-mono-num font-semibold text-emerald-300">
                      Vault Balance: {formatRupees(pankaj.bankBalance)}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectCitizen(pankaj.id)}
                      className="rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                    >
                      Open Player Card
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCitizen(pankaj.id);
                        onToggleFollow(pankaj.id);
                      }}
                      className="rounded-lg bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
                    >
                      Follow Live
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        )}
        {/* INTERCITY RAILWAY STATIONS (City Central Junction & Kisanpur Gram Station) */}
        {(selection.landmarkId === 'city_station' || selection.landmarkId === 'village_station') && (
          <div className="mt-3 space-y-3 border-t border-slate-800 pt-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-sky-800/60 bg-sky-950/30 p-2.5">
                <div className="text-[10px] uppercase tracking-wide text-sky-300">Total Trips</div>
                <div className="mt-0.5 font-mono-num text-sm font-bold text-white">
                  {state.totalTrainTrips}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5">
                <div className="text-[10px] uppercase tracking-wide text-slate-400">Line</div>
                <div className="mt-0.5 text-xs font-bold text-amber-300">
                  Shahar ↔ Kisanpur
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              The Intercity Express halts at both platforms so citizens and farmers can freely travel
              between Live City Central Junction and Kisanpur Gram Station.
            </p>
          </div>
        )}

        {/* KISANPUR BANYAN CHAUPAL & KISAN MANDI */}
        {(selection.landmarkId === 'village_chaupal' || selection.landmarkId === 'kisan_mandi') && (
          <div className="mt-3 space-y-3 border-t border-slate-800 pt-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-lime-800/60 bg-lime-950/30 p-2.5">
                <div className="text-[10px] uppercase tracking-wide text-lime-300">Harvests</div>
                <div className="mt-0.5 font-mono-num text-sm font-bold text-white">
                  {state.totalHarvests}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5">
                <div className="text-[10px] uppercase tracking-wide text-slate-400">Villagers</div>
                <div className="mt-0.5 font-mono-num text-sm font-bold text-emerald-300">
                  {stats.villagePopulation}
                </div>
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-lime-300">
                Kisanpur Farmers &amp; Village Artisans
              </div>
              <ul className="mt-1.5 max-h-48 space-y-1 overflow-y-auto city-scroll">
                {state.citizens
                  .filter((c) => {
                    const b = state.buildings.find((x) => x.id === c.buildingId);
                    return b && PLOT_MAP[b.plotId]?.region === 'village';
                  })
                  .map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => onSelectCitizen(c.id)}
                        className="w-full flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs hover:bg-slate-800 cursor-pointer"
                      >
                        <span className="font-semibold text-white">{c.username}</span>
                        <span className="text-lime-300">{getJobById(c.jobId).title}</span>
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        )}
      </aside>
    );
  }

  // =========================================================================
  // 3. BUILDING INSPECTOR
  // =========================================================================
  if (selection.kind === 'building') {
    const building = state.buildings.find((b) => b.id === selection.id);
    if (!building) return null;
    const residents = state.citizens.filter((c) => c.buildingId === building.id);

    return (
      <aside
        data-testid="inspector-card"
        aria-label="Building Inspector"
        className="pointer-events-auto fixed bottom-4 left-3 sm:left-4 z-30 w-[calc(100vw-1.5rem)] max-w-xs rounded-xl border border-slate-700/90 bg-slate-950/95 p-4 text-slate-100 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              {building.type === 'mansion' ? (
                <Crown className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <Building2 className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <h2 className="text-base font-bold text-white truncate">{building.name}</h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Plot #{building.plotId} · {STRUCTURE_LABELS[building.type]}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Inspector"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 border-t border-slate-800 pt-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Residents ({residents.length})
          </div>
          <ul className="mt-1.5 max-h-36 space-y-1 overflow-y-auto city-scroll">
            {residents.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => onSelectCitizen(r.id)}
                  className="w-full flex items-center justify-between rounded-md px-2 py-1.5 text-left text-xs hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <span className="font-semibold text-white truncate">
                    {r.displayName ? `${r.displayName} ` : ''}
                    {r.username} {r.mateId ? '♥' : ''} {r.isDead ? '†' : ''}
                  </span>
                  <span className="text-slate-400 truncate max-w-[130px]">
                    {building.type === 'tower' ? `Flat #${r.flatNumber} · ` : ''}
                    {getJobById(r.jobId).title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onFlyToPlot(building.plotId)}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500 transition-colors cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Fly To</span>
          </button>
          {building.type === 'tower' && (
            <button
              type="button"
              onClick={() => onQuickAddTowerFlat(building.id)}
              className="flex-1 flex items-center justify-center gap-1 rounded-lg border border-amber-500/50 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Flat</span>
            </button>
          )}
        </div>
      </aside>
    );
  }

  // =========================================================================
  // 4. EMPTY PLOT INSPECTOR
  // =========================================================================
  const plot = PLOT_MAP[selection.plotId];
  if (!plot) return null;

  return (
    <aside
      data-testid="inspector-card"
      aria-label="Empty Plot Inspector"
      className="pointer-events-auto fixed bottom-4 left-3 sm:left-4 z-30 w-[calc(100vw-1.5rem)] max-w-xs rounded-xl border border-slate-700/90 bg-slate-950/95 p-4 text-slate-100 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
            <h2 className="text-base font-bold text-white">{plot.label}</h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">{plot.zone} Zone · Available for Build</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Inspector"
          className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onQuickBuildOnPlot(plot.id)}
        className="mt-3.5 w-full flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Build on {plot.label}</span>
      </button>
    </aside>
  );
};
