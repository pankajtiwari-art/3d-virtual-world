import React from 'react';
import { Flame, Radio, Siren, TrainFront } from 'lucide-react';
import { AmbulanceTelemetry, NewsBroadcast, TrainTelemetry } from '../game/types';

interface NewsTickerProps {
  newsFeed: NewsBroadcast[];
  ambulance: AmbulanceTelemetry;
  train: TrainTelemetry;
  onOpenMediaHouse: () => void;
  onTrackAmbulance: () => void;
  onTrackTrain: () => void;
}

const CATEGORY_STYLES: Record<NewsBroadcast['category'], string> = {
  BREAKING: 'bg-rose-600 text-white',
  CRIME: 'bg-red-700 text-white',
  BANK: 'bg-emerald-600 text-white',
  VIP: 'bg-amber-500 text-slate-950',
  WEATHER: 'bg-sky-600 text-white',
  CITY: 'bg-indigo-600 text-white',
  AI: 'bg-violet-600 text-white',
  VILLAGE: 'bg-lime-600 text-slate-950',
};

const AMBULANCE_LABELS: Record<AmbulanceTelemetry['phase'], string> = {
  idle: '',
  en_route: '108 AMBULANCE EN ROUTE TO PICK UP',
  loading: 'PARAMEDICS LOADING',
  to_cremation: 'TRANSPORTING TO SHANTI DHAM:',
  cremating: 'SACRED CREMATION AT SHANTI DHAM:',
  returning: 'AMBULANCE RETURNING TO HOSPITAL',
};

export const NewsTicker: React.FC<NewsTickerProps> = ({
  newsFeed,
  ambulance,
  train,
  onOpenMediaHouse,
  onTrackAmbulance,
  onTrackTrain,
}) => {
  const latest = newsFeed[0];
  if (!latest) return null;

  const showAmbulance = ambulance.phase !== 'idle';

  return (
    <div className="pointer-events-none fixed top-[116px] left-3 right-3 sm:top-4 sm:left-5 sm:right-auto sm:max-w-[330px] z-20 flex flex-col gap-1.5">
      <button
        type="button"
        onClick={onOpenMediaHouse}
        data-testid="news-ticker"
        aria-label="Open LCB 24x7 Media House Live Broadcast"
        className="pointer-events-auto flex items-center gap-2 rounded-lg border border-slate-700/90 bg-slate-950/92 px-2.5 py-1.5 text-left text-slate-100 shadow-lg hover:border-rose-400/70 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-1 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white shrink-0">
          <Radio className="w-3 h-3" />
          <span>LIVE</span>
        </span>
        <span
          className={`rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wide shrink-0 ${CATEGORY_STYLES[latest.category]}`}
        >
          {latest.category}
        </span>
        <span
          data-testid="news-ticker-headline"
          className="truncate text-[11px] font-medium text-slate-100"
        >
          {latest.headline}
        </span>
      </button>

      {/* Live Intercity Express Train Status Strip */}
      <button
        type="button"
        onClick={onTrackTrain}
        data-testid="train-status-banner"
        className={`pointer-events-auto flex items-center gap-2 rounded-lg border px-2.5 py-1 text-left text-[10px] font-bold shadow-lg transition-colors cursor-pointer ${
          train.phase === 'boarding_city' || train.phase === 'boarding_village'
            ? 'border-amber-400/60 bg-amber-950/90 text-amber-100 hover:bg-amber-900'
            : 'border-sky-500/50 bg-slate-950/90 text-sky-100 hover:bg-slate-900'
        }`}
      >
        <TrainFront className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span className="truncate">
          {train.phase === 'boarding_city' || train.phase === 'boarding_village'
            ? `BOARDING @ ${train.stationName}`
            : `EXPRESS → ${train.nextStationName}`}
        </span>
        <span className="ml-auto rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-mono-num shrink-0">
          {train.passengersOnboard} pax
        </span>
      </button>

      {showAmbulance && (
        <button
          type="button"
          onClick={onTrackAmbulance}
          data-testid="ambulance-banner"
          className="pointer-events-auto flex items-center gap-2 rounded-lg border border-rose-500/70 bg-rose-950/95 px-2.5 py-1.5 text-left text-[11px] font-semibold text-rose-100 shadow-lg hover:bg-rose-900 cursor-pointer"
        >
          {ambulance.phase === 'cremating' ? (
            <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          ) : (
            <Siren className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          )}
          <span className="truncate">
            {AMBULANCE_LABELS[ambulance.phase]}
            {ambulance.citizenName ? ` ${ambulance.citizenName}` : ''}
          </span>
        </button>
      )}
    </div>
  );
};
