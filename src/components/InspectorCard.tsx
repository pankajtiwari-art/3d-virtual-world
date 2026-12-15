import React from 'react';
import { Briefcase, Building2, Heart, Home, MapPin, Navigation, Plus, User, X } from 'lucide-react';
import { getJobById } from '../data/jobs';
import { PLOT_MAP } from '../game/cityLayout';
import { CityState, InspectorSelection } from '../game/types';

interface InspectorCardProps {
  selection: InspectorSelection;
  state: CityState;
  onClose: () => void;
  onFlyToCitizen: (citizenId: string) => void;
  onFlyToPlot: (plotId: number) => void;
  onSelectCitizen: (citizenId: string) => void;
  onQuickChangeJob: (citizenId: string) => void;
  onQuickBuildOnPlot: (plotId: number) => void;
  onQuickAddTowerFlat: (buildingId: string) => void;
}

const STRUCTURE_LABELS = {
  cabin: 'Wooden Cabin (Like)',
  house: 'Red-Roof House (Comment)',
  tower: 'High-Rise Tower (Like+Comment+Share)',
};

export const InspectorCard: React.FC<InspectorCardProps> = ({
  selection,
  state,
  onClose,
  onFlyToCitizen,
  onFlyToPlot,
  onSelectCitizen,
  onQuickChangeJob,
  onQuickBuildOnPlot,
  onQuickAddTowerFlat,
}) => {
  if (!selection) return null;

  if (selection.kind === 'citizen') {
    const citizen = state.citizens.find((c) => c.id === selection.id);
    if (!citizen) return null;
    const building = state.buildings.find((b) => b.id === citizen.buildingId);
    const job = getJobById(citizen.jobId);
    const mate = citizen.mateId
      ? state.citizens.find((c) => c.id === citizen.mateId) ?? null
      : null;

    return (
      <aside
        data-testid="inspector-card"
        aria-label="Citizen Inspector"
        className="pointer-events-auto fixed bottom-4 left-4 z-30 w-[calc(100vw-2rem)] max-w-xs rounded-xl border border-slate-700/90 bg-slate-950/95 p-4 text-slate-100 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <User className="w-4 h-4 text-sky-400 shrink-0" />
              <h2 className="text-base font-bold text-white truncate">{citizen.username}</h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {citizen.gender} · Flat #{citizen.flatNumber}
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

        <dl className="mt-3 space-y-2 border-t border-slate-800 pt-3 text-xs">
          <div className="flex items-start justify-between gap-3">
            <dt className="flex items-center gap-1.5 text-slate-400 shrink-0">
              <Briefcase className="w-3.5 h-3.5" />
              <span>Job</span>
            </dt>
            <dd className="text-right font-semibold text-amber-300">{job.title}</dd>
          </div>
          <div className="flex items-start justify-between gap-3">
            <dt className="flex items-center gap-1.5 text-slate-400 shrink-0">
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </dt>
            <dd className="text-right text-slate-200">
              {building ? `${building.name} (Plot #${building.plotId})` : 'Unassigned'}
            </dd>
          </div>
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

        <div className="mt-3.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onFlyToCitizen(citizen.id)}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500 transition-colors cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Fly To</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickChangeJob(citizen.id)}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Change Job
          </button>
        </div>
      </aside>
    );
  }

  if (selection.kind === 'building') {
    const building = state.buildings.find((b) => b.id === selection.id);
    if (!building) return null;
    const residents = state.citizens.filter((c) => c.buildingId === building.id);

    return (
      <aside
        data-testid="inspector-card"
        aria-label="Building Inspector"
        className="pointer-events-auto fixed bottom-4 left-4 z-30 w-[calc(100vw-2rem)] max-w-xs rounded-xl border border-slate-700/90 bg-slate-950/95 p-4 text-slate-100 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-amber-400 shrink-0" />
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
          <ul className="mt-1.5 max-h-32 space-y-1 overflow-y-auto city-scroll">
            {residents.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => onSelectCitizen(r.id)}
                  className="w-full flex items-center justify-between rounded-md px-2 py-1.5 text-left text-xs hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <span className="font-semibold text-white">
                    {r.username} {r.mateId ? '♥' : ''}
                  </span>
                  <span className="text-slate-400 truncate max-w-[140px]">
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

  // Empty Plot
  const plot = PLOT_MAP[selection.plotId];
  if (!plot) return null;

  return (
    <aside
      data-testid="inspector-card"
      aria-label="Empty Plot Inspector"
      className="pointer-events-auto fixed bottom-4 left-4 z-30 w-[calc(100vw-2rem)] max-w-xs rounded-xl border border-slate-700/90 bg-slate-950/95 p-4 text-slate-100 shadow-2xl"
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
