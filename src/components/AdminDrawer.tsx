import React, { useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Download,
  Globe,
  Heart,
  Moon,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { JOB_CATEGORIES, JOBS, getJobById } from '../data/jobs';
import { getFreePlots, searchJobs } from '../game/cityStore';
import { CityState, Gender, SimSpeed, StructureType } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

export type AdminTab = 'add' | 'work' | 'family' | 'world' | 'save';

interface AdminDrawerProps {
  open: boolean;
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  onClose: () => void;
  state: CityState;
  simSpeed: SimSpeed;
  preselectedPlot: string;
  preselectedCitizenForWork: string;
  onClearPreselections: () => void;
  onSpawnCitizen: (payload: {
    username: string;
    gender: Gender;
    structureType: StructureType;
    plotId: number | 'auto' | string;
    jobId: string;
  }) => string | null;
  onAssignJob: (citizenId: string, jobId: string) => void;
  onPairMates: (citizenAId: string, citizenBId: string) => string | null;
  onUnpairCitizen: (citizenId: string) => void;
  onToggleNight: () => void;
  onChangeSimSpeed: (speed: SimSpeed) => void;
  onFlyToCitizen: (citizenId: string) => void;
  onFlyToPlot: (plotId: number) => void;
  onResetCamera: () => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => string | null;
  onResetDemoCity: () => void;
}

export const AdminDrawer: React.FC<AdminDrawerProps> = ({
  open,
  activeTab,
  onTabChange,
  onClose,
  state,
  simSpeed,
  preselectedPlot,
  preselectedCitizenForWork,
  onClearPreselections,
  onSpawnCitizen,
  onAssignJob,
  onPairMates,
  onUnpairCitizen,
  onToggleNight,
  onChangeSimSpeed,
  onFlyToCitizen,
  onFlyToPlot,
  onResetCamera,
  onExportJson,
  onImportJson,
  onResetDemoCity,
}) => {
  // Add Citizen form state
  const [username, setUsername] = useState('');
  const [gender, setGender] = useState<Gender>('Male');
  const [structureType, setStructureType] = useState<StructureType>('house');
  const [plotChoice, setPlotChoice] = useState<string>('auto');
  const [spawnJobId, setSpawnJobId] = useState<string>('chaiwala');
  const [spawnError, setSpawnError] = useState<string | null>(null);

  // Work tab state
  const [workCitizenId, setWorkCitizenId] = useState<string>(state.citizens[0]?.id ?? '');
  const [jobQuery, setJobQuery] = useState('');
  const [jobCategory, setJobCategory] = useState<string>('All');

  // Family tab state
  const [mateA, setMateA] = useState<string>(state.citizens[2]?.id ?? state.citizens[0]?.id ?? '');
  const [mateB, setMateB] = useState<string>(state.citizens[3]?.id ?? state.citizens[1]?.id ?? '');
  const [pairError, setPairError] = useState<string | null>(null);

  // World tab state
  const [flyTarget, setFlyTarget] = useState<string>(state.citizens[0]?.id ?? '');

  // Import JSON state
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync external pre-selections (from clicking empty plot, tower, or citizen)
  React.useEffect(() => {
    if (preselectedPlot) {
      setPlotChoice(preselectedPlot);
      if (preselectedPlot.startsWith('tower:')) {
        setStructureType('tower');
      }
      onClearPreselections();
    }
  }, [preselectedPlot, onClearPreselections]);

  React.useEffect(() => {
    if (preselectedCitizenForWork) {
      setWorkCitizenId(preselectedCitizenForWork);
      onClearPreselections();
    }
  }, [preselectedCitizenForWork, onClearPreselections]);

  const effectiveWorkCitizenId = state.citizens.some((c) => c.id === workCitizenId)
    ? workCitizenId
    : state.citizens[0]?.id ?? '';

  const effectiveFlyTarget = state.citizens.some((c) => c.id === flyTarget)
    ? flyTarget
    : state.citizens[0]?.id ?? '';

  const freePlots = useMemo(() => getFreePlots(state), [state]);
  const towers = useMemo(
    () => state.buildings.filter((b) => b.type === 'tower'),
    [state.buildings]
  );
  const filteredJobs = useMemo(
    () => searchJobs(jobQuery, jobCategory),
    [jobQuery, jobCategory]
  );

  const pairedCouples = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ a: (typeof state.citizens)[number]; b: (typeof state.citizens)[number] }> =
      [];
    for (const c of state.citizens) {
      if (!c.mateId || seen.has(c.id)) continue;
      const partner = state.citizens.find((x) => x.id === c.mateId);
      if (partner) {
        seen.add(c.id);
        seen.add(partner.id);
        list.push({ a: c, b: partner });
      }
    }
    return list;
  }, [state.citizens]);

  if (!open) return null;

  const handleSpawnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = onSpawnCitizen({
      username,
      gender,
      structureType,
      plotId:
        plotChoice === 'auto' || plotChoice.startsWith('tower:')
          ? plotChoice
          : Number(plotChoice),
      jobId: spawnJobId,
    });
    if (err) {
      setSpawnError(err);
    } else {
      setSpawnError(null);
      setUsername('');
      setPlotChoice('auto');
    }
  };

  const handlePairSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = onPairMates(mateA, mateB);
    setPairError(err);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const err = onImportJson(content);
      setImportError(err);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'add', label: 'Add', icon: <UserPlus className="w-3.5 h-3.5" /> },
    { id: 'work', label: 'Jobs', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { id: 'family', label: 'Mates', icon: <Heart className="w-3.5 h-3.5" /> },
    { id: 'world', label: 'World', icon: <Globe className="w-3.5 h-3.5" /> },
    { id: 'save', label: 'Data', icon: <Download className="w-3.5 h-3.5" /> },
  ];

  const activeWorkCitizen = state.citizens.find((c) => c.id === effectiveWorkCitizenId);

  return (
    <aside
      data-testid="admin-drawer"
      aria-label="Developer Control Panel"
      className="pointer-events-auto fixed bottom-0 left-0 right-0 sm:top-16 sm:right-4 sm:bottom-4 sm:left-auto z-40 flex max-h-[78vh] sm:max-h-none sm:w-[360px] flex-col rounded-t-2xl sm:rounded-2xl border border-slate-700/90 bg-slate-950/95 text-slate-100 shadow-2xl"
    >
      {/* Drawer Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-white">City Control Panel</h2>
          <p className="text-[11px] text-slate-400">
            {JOBS.length} professions · {freePlots.length} empty plots
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Admin Panel"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Tabs */}
      <nav aria-label="Admin Sections" className="grid grid-cols-5 gap-1 border-b border-slate-800 p-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onTabChange(t.id)}
            aria-current={activeTab === t.id ? 'page' : undefined}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === t.id
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 city-scroll space-y-4">
        {/* TAB 1: ADD CITIZEN & PLOT */}
        {activeTab === 'add' && (
          <form onSubmit={handleSpawnSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="citizen-username" className="block text-xs font-semibold text-slate-300">
                Username
              </label>
              <input
                id="citizen-username"
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setSpawnError(null);
                }}
                placeholder="e.g. Aarav or @Neha"
                maxLength={24}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-300">Gender</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(['Male', 'Female'] as Gender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`rounded-lg border py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      gender === g
                        ? 'border-sky-400 bg-sky-600 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="structure-tier" className="block text-xs font-semibold text-slate-300">
                Engagement Structure Tier
              </label>
              <select
                id="structure-tier"
                value={structureType}
                onChange={(e) => setStructureType(e.target.value as StructureType)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="cabin">Wooden Cabin — Like</option>
                <option value="house">Red-Roof House — Comment</option>
                <option value="tower">High-Rise Tower Flat — Like + Comment + Share</option>
              </select>
            </div>

            <div>
              <label htmlFor="plot-select" className="block text-xs font-semibold text-slate-300">
                Plot Assignment
              </label>
              <select
                id="plot-select"
                value={plotChoice}
                onChange={(e) => setPlotChoice(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="auto">Auto-Assign Best Plot</option>
                {structureType === 'tower' && towers.length > 0 && (
                  <optgroup label="Move Into Existing Tower (Shared Flats)">
                    {towers.map((t) => (
                      <option key={t.id} value={`tower:${t.id}`}>
                        {t.name} (Plot #{t.plotId})
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label={`Empty Plots (${freePlots.length} Free)`}>
                  {freePlots.map((pid) => (
                    <option key={pid} value={String(pid)}>
                      Plot #{pid}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label htmlFor="spawn-job" className="block text-xs font-semibold text-slate-300">
                Starting Profession
              </label>
              <select
                id="spawn-job"
                value={spawnJobId}
                onChange={(e) => setSpawnJobId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-white focus:border-amber-400 focus:outline-none"
              >
                {JOBS.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>

            {spawnError && (
              <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-3 py-2 text-xs text-rose-300">
                {spawnError}
              </p>
            )}

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Spawn Citizen</span>
            </button>
          </form>
        )}

        {/* TAB 2: ASSIGN / CHANGE WORK (108 JOBS SEARCHABLE) */}
        {activeTab === 'work' && (
          <div className="space-y-3">
            <div>
              <label htmlFor="work-citizen-select" className="block text-xs font-semibold text-slate-300">
                Select Citizen
              </label>
              <select
                id="work-citizen-select"
                value={effectiveWorkCitizenId}
                onChange={(e) => setWorkCitizenId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-white focus:border-amber-400 focus:outline-none"
              >
                {state.citizens.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.username} — {getJobById(c.jobId).title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="search"
                  aria-label="Search 100+ professions"
                  value={jobQuery}
                  onChange={(e) => setJobQuery(e.target.value)}
                  placeholder="Search 108 jobs (Chaiwala, Police, Farmer...)"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <select
                aria-label="Filter job category"
                value={jobCategory}
                onChange={(e) => setJobCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
              >
                <option value="All">All Categories ({JOBS.length} jobs)</option>
                {JOB_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="text-[11px] text-slate-400">
              Showing {filteredJobs.length} professions — click any role to assign & update 3D stall
            </div>

            <div className="max-h-64 space-y-1 overflow-y-auto pr-1 city-scroll">
              {filteredJobs.map((job) => {
                const isCurrent = activeWorkCitizen?.jobId === job.id;
                return (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => {
                      if (effectiveWorkCitizenId) {
                        onAssignJob(effectiveWorkCitizenId, job.id);
                      }
                    }}
                    className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                        : 'border-slate-800 bg-slate-900/80 text-slate-200 hover:border-slate-600 hover:bg-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{job.title}</div>
                      <div className="text-[10px] text-slate-400 truncate">{job.category}</div>
                    </div>
                    <span
                      className="ml-2 h-3.5 w-3.5 rounded-sm border border-white/20 shrink-0"
                      style={{ backgroundColor: job.outfitColor }}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
              {filteredJobs.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-500">
                  No matching profession found.
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: PAIR MATE / FAMILY */}
        {activeTab === 'family' && (
          <div className="space-y-4">
            <form onSubmit={handlePairSubmit} className="space-y-3">
              <p className="text-xs text-slate-400 leading-relaxed">
                Paired mates share a home, show a heart badge above their avatar, and stroll
                together through the city.
              </p>

              <div>
                <label htmlFor="mate-a" className="block text-xs font-semibold text-slate-300">
                  Citizen 1 (Shared Home Owner)
                </label>
                <select
                  id="mate-a"
                  value={mateA}
                  onChange={(e) => {
                    setMateA(e.target.value);
                    setPairError(null);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                >
                  {state.citizens.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.username} {c.mateId ? '♥' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="mate-b" className="block text-xs font-semibold text-slate-300">
                  Citizen 2 (Partner)
                </label>
                <select
                  id="mate-b"
                  value={mateB}
                  onChange={(e) => {
                    setMateB(e.target.value);
                    setPairError(null);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                >
                  {state.citizens.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.username} {c.mateId ? '♥' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {pairError && (
                <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-3 py-2 text-xs text-rose-300">
                  {pairError}
                </p>
              )}

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-500 transition-colors cursor-pointer"
              >
                <Heart className="w-4 h-4" />
                <span>Pair Mates</span>
              </button>
            </form>

            <div className="border-t border-slate-800 pt-3">
              <h3 className="text-xs font-semibold text-slate-300">
                City Couples ({pairedCouples.length})
              </h3>
              {pairedCouples.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No paired couples yet.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {pairedCouples.map(({ a, b }) => (
                    <li
                      key={`${a.id}-${b.id}`}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-rose-200 truncate">
                        {a.username} ♥ {b.username}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUnpairCitizen(a.id)}
                        className="ml-2 text-[11px] font-medium text-slate-400 hover:text-white cursor-pointer"
                      >
                        Unpair
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: WORLD CONTROLS */}
        {activeTab === 'world' && (
          <div className="space-y-4">
            {/* Day / Night Mode */}
            <div>
              <span className="block text-xs font-semibold text-slate-300">Atmosphere</span>
              <button
                type="button"
                onClick={onToggleNight}
                className="mt-1.5 w-full flex items-center justify-between rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {state.isNight ? (
                    <Moon className="w-4 h-4 text-sky-400" />
                  ) : (
                    <Sun className="w-4 h-4 text-amber-400" />
                  )}
                  <span>{state.isNight ? 'Night Mode (Lamps & Windows Lit)' : 'Daylight Mode'}</span>
                </span>
                <span className="text-amber-400">Switch</span>
              </button>
            </div>

            {/* Simulation Speed */}
            <div>
              <span className="block text-xs font-semibold text-slate-300">Simulation Speed</span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(
                  [
                    { speed: 0 as SimSpeed, label: 'Pause', icon: <Pause className="w-3.5 h-3.5" /> },
                    { speed: 1 as SimSpeed, label: '1x', icon: <Play className="w-3.5 h-3.5" /> },
                    { speed: 2 as SimSpeed, label: '2x', icon: <Play className="w-3.5 h-3.5" /> },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.speed}
                    type="button"
                    onClick={() => onChangeSimSpeed(item.speed)}
                    aria-pressed={simSpeed === item.speed}
                    className={`flex items-center justify-center gap-1 rounded-lg border py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      simSpeed === item.speed
                        ? 'border-amber-400 bg-amber-500 text-slate-950'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Camera Fly-To Citizen */}
            <div className="border-t border-slate-800 pt-3">
              <label htmlFor="fly-citizen" className="block text-xs font-semibold text-slate-300">
                Camera Fly-To Citizen (with Confetti)
              </label>
              <div className="mt-1.5 flex gap-2">
                <select
                  id="fly-citizen"
                  value={effectiveFlyTarget}
                  onChange={(e) => setFlyTarget(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                >
                  {state.citizens.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.username}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => effectiveFlyTarget && onFlyToCitizen(effectiveFlyTarget)}
                  className="flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500 cursor-pointer shrink-0"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Fly To</span>
                </button>
              </div>
            </div>

            {/* Quick Fly-To Buildings */}
            <div>
              <span className="block text-xs font-semibold text-slate-300">Jump to Building</span>
              <div className="mt-1.5 max-h-36 space-y-1 overflow-y-auto city-scroll">
                {state.buildings.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onFlyToPlot(b.plotId)}
                    className="w-full flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-left text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
                  >
                    <span className="truncate font-medium">{b.name}</span>
                    <span className="font-mono-num text-[11px] text-slate-400 ml-2 shrink-0">
                      Plot #{b.plotId}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onResetCamera}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Isometric View</span>
            </button>
          </div>
        )}

        {/* TAB 5: DATA PERSISTENCE & PWA */}
        {activeTab === 'save' && (
          <div className="space-y-4">
            <p className="text-xs text-slate-400 leading-relaxed">
              Every citizen, house, tower, job, and couple auto-saves to your browser&apos;s{' '}
              <code className="text-slate-200">localStorage</code>. Back up or move your city anytime
              with JSON.
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportJson}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-xs font-semibold text-white hover:bg-slate-700 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Import File</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <div>
              <label htmlFor="paste-json" className="block text-xs font-semibold text-slate-300">
                Or Paste City Backup JSON
              </label>
              <textarea
                id="paste-json"
                rows={3}
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setImportError(null);
                }}
                placeholder='{"version":1,"buildings":[...],"citizens":[...]}'
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 p-2.5 font-mono text-[11px] text-slate-200 placeholder:text-slate-600 focus:border-amber-400 focus:outline-none"
              />
              {importError && (
                <p role="alert" className="mt-1 text-xs text-rose-400">
                  {importError}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  const err = onImportJson(importText);
                  setImportError(err);
                  if (!err) setImportText('');
                }}
                disabled={!importText.trim()}
                className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-800 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
              >
                Restore Pasted JSON
              </button>
            </div>

            <div className="border-t border-slate-800 pt-3 space-y-2.5">
              <div className="text-xs font-semibold text-slate-300">App & APK Install</div>
              <PWAInstallButton />
            </div>

            <div className="border-t border-slate-800 pt-3">
              <button
                type="button"
                onClick={onResetDemoCity}
                className="w-full rounded-lg border border-rose-500/40 bg-rose-950/40 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-950/70 transition-colors cursor-pointer"
              >
                Reset to Starter Demo City
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
