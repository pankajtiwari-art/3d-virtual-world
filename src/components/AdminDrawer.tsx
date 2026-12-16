import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  Brain,
  Briefcase,
  CloudRain,
  Crown,
  Download,
  Flame,
  Globe,
  Heart,
  Landmark,
  Leaf,
  Moon,
  Music,
  Navigation,
  PartyPopper,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Stethoscope,
  Sun,
  Trophy,
  Upload,
  UserPlus,
  Users,
  Volume2,
  Wallet,
  X,
} from 'lucide-react';
import { JOB_CATEGORIES, JOBS, getJobById } from '../data/jobs';
import { evaluateAchievements } from '../game/achievements';
import {
  CitizenHealthFilter,
  filterCitizens,
  formatRupees,
  getFreePlots,
  searchJobs,
} from '../game/cityStore';
import {
  CityState,
  Gender,
  LandmarkId,
  SimSpeed,
  StructureType,
  WeatherMode,
} from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

export type AdminTab = 'add' | 'find' | 'work' | 'family' | 'world' | 'goals' | 'save';

interface AdminDrawerProps {
  open: boolean;
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  onClose: () => void;
  state: CityState;
  simSpeed: SimSpeed;
  sfxEnabled: boolean;
  bgmEnabled: boolean;
  aiAutoThink: boolean;
  preselectedPlot: string;
  preselectedCitizenForWork: string;
  onClearPreselections: () => void;
  onSpawnCitizen: (payload: {
    username: string;
    gender: Gender;
    structureType: Exclude<StructureType, 'mansion'>;
    plotId: number | 'auto' | string;
    jobId: string;
  }) => string | null;
  onSpawnBatch: (count: number, region: 'mixed' | 'city' | 'village') => void;
  onAssignJob: (citizenId: string, jobId: string) => void;
  onPairMates: (citizenAId: string, citizenBId: string) => string | null;
  onUnpairCitizen: (citizenId: string) => void;
  onToggleNight: () => void;
  onToggleSfx: () => void;
  onToggleBgm: () => void;
  onToggleAiAutoThink: () => void;
  onChangeWeather: (weather: WeatherMode) => void;
  onChangeSimSpeed: (speed: SimSpeed) => void;
  onFlyToCitizen: (citizenId: string) => void;
  onInspectCitizen: (citizenId: string) => void;
  onFollowCitizen: (citizenId: string) => void;
  onFlyToPlot: (plotId: number) => void;
  onOpenLandmark: (landmarkId: LandmarkId) => void;
  onDistributeBonus: () => void;
  onRunHealthCamp: () => void;
  onCelebrateFestival: () => void;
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
  sfxEnabled,
  bgmEnabled,
  aiAutoThink,
  preselectedPlot,
  preselectedCitizenForWork,
  onClearPreselections,
  onSpawnCitizen,
  onSpawnBatch,
  onAssignJob,
  onPairMates,
  onUnpairCitizen,
  onToggleNight,
  onToggleSfx,
  onToggleBgm,
  onToggleAiAutoThink,
  onChangeWeather,
  onChangeSimSpeed,
  onFlyToCitizen,
  onInspectCitizen,
  onFollowCitizen,
  onFlyToPlot,
  onOpenLandmark,
  onDistributeBonus,
  onRunHealthCamp,
  onCelebrateFestival,
  onResetCamera,
  onExportJson,
  onImportJson,
  onResetDemoCity,
}) => {
  // Add Citizen form state
  const [username, setUsername] = useState('');
  const [gender, setGender] = useState<Gender>('Male');
  const [structureType, setStructureType] =
    useState<Exclude<StructureType, 'mansion'>>('house');
  const [plotChoice, setPlotChoice] = useState<string>('auto');
  const [spawnJobId, setSpawnJobId] = useState<string>('chaiwala');
  const [spawnError, setSpawnError] = useState<string | null>(null);

  // Quick-Search & Filter Citizens tab state
  const [citizenQuery, setCitizenQuery] = useState('');
  const [citizenCategory, setCitizenCategory] = useState<string>('All');
  const [citizenHealthFilter, setCitizenHealthFilter] = useState<CitizenHealthFilter>('all');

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

  // Milestones category filter
  const [goalCat, setGoalCat] = useState<string>('All');

  // Import JSON state
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
  const filteredCitizens = useMemo(
    () =>
      filterCitizens(state.citizens, {
        query: citizenQuery,
        jobCategory: citizenCategory,
        healthStatus: citizenHealthFilter,
        buildings: state.buildings,
      }),
    [state.citizens, state.buildings, citizenQuery, citizenCategory, citizenHealthFilter]
  );
  const milestones = useMemo(() => evaluateAchievements(state), [state]);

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
    { id: 'find', label: 'Find', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'work', label: 'Jobs', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { id: 'family', label: 'Mates', icon: <Heart className="w-3.5 h-3.5" /> },
    { id: 'world', label: 'World', icon: <Globe className="w-3.5 h-3.5" /> },
    { id: 'goals', label: 'Goals', icon: <Trophy className="w-3.5 h-3.5" /> },
    { id: 'save', label: 'Data', icon: <Download className="w-3.5 h-3.5" /> },
  ];

  const activeWorkCitizen = state.citizens.find((c) => c.id === effectiveWorkCitizenId);

  return (
    <aside
      data-testid="admin-drawer"
      aria-label="Developer Control Panel"
      className="pointer-events-auto fixed bottom-0 left-0 right-0 sm:top-16 sm:right-4 sm:bottom-4 sm:left-auto z-40 flex max-h-[80vh] sm:max-h-none sm:w-[376px] flex-col rounded-t-2xl sm:rounded-2xl border border-slate-700/90 bg-slate-950/95 text-slate-100 shadow-2xl"
    >
      {/* Drawer Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-white">City Control Panel</h2>
            <span className="rounded bg-amber-500/20 border border-amber-400/40 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
              {milestones.mayorRank}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            {JOBS.length} roles · {freePlots.length} empty plots · {milestones.unlockedCount}/{milestones.totalCount} goals
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss Control Panel"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 7-Section Compact Navigation Bar */}
      <nav aria-label="Admin Sections" className="grid grid-cols-7 gap-1 border-b border-slate-800 p-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            data-testid={`tab-${t.id}`}
            onClick={() => onTabChange(t.id)}
            aria-current={activeTab === t.id ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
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
                onChange={(e) =>
                  setStructureType(e.target.value as Exclude<StructureType, 'mansion'>)
                }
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
                Starting Profession ({JOBS.length} roles)
              </label>
              <select
                id="spawn-job"
                value={spawnJobId}
                onChange={(e) => setSpawnJobId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-white focus:border-amber-400 focus:outline-none"
              >
                {JOBS.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} ({j.category})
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

            <div className="border-t border-slate-800 pt-3 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                1-Click World Population Booster
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  data-testid="btn-spawn-batch-mixed"
                  onClick={() => onSpawnBatch(5, 'mixed')}
                  className="rounded-lg border border-emerald-600/50 bg-emerald-950/50 px-2 py-2 text-[11px] font-bold text-emerald-200 hover:bg-emerald-900/70 cursor-pointer"
                >
                  +5 Mixed
                </button>
                <button
                  type="button"
                  data-testid="btn-spawn-batch-city"
                  onClick={() => onSpawnBatch(5, 'city')}
                  className="rounded-lg border border-sky-600/50 bg-sky-950/50 px-2 py-2 text-[11px] font-bold text-sky-200 hover:bg-sky-900/70 cursor-pointer"
                >
                  +5 City
                </button>
                <button
                  type="button"
                  data-testid="btn-spawn-batch-village"
                  onClick={() => onSpawnBatch(5, 'village')}
                  className="rounded-lg border border-lime-600/50 bg-lime-950/50 px-2 py-2 text-[11px] font-bold text-lime-200 hover:bg-lime-900/70 cursor-pointer"
                >
                  +5 Farmers
                </button>
              </div>
            </div>
          </form>
        )}

        {/* TAB 2: QUICK-SEARCH & FILTER CITIZENS */}
        {activeTab === 'find' && (
          <div className="space-y-3" data-testid="citizen-search-panel">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
              <input
                type="search"
                data-testid="citizen-search-input"
                aria-label="Search citizens by name, job, illness, or thought"
                value={citizenQuery}
                onChange={(e) => setCitizenQuery(e.target.value)}
                placeholder="Search name, job, mood, illness..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Filter citizens by job category"
                data-testid="citizen-filter-category"
                value={citizenCategory}
                onChange={(e) => setCitizenCategory(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-[11px] text-slate-200 focus:border-amber-400 focus:outline-none"
              >
                <option value="All">All Job Roles</option>
                {JOB_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter citizens by health status"
                data-testid="citizen-filter-health"
                value={citizenHealthFilter}
                onChange={(e) => setCitizenHealthFilter(e.target.value as CitizenHealthFilter)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-[11px] text-slate-200 focus:border-amber-400 focus:outline-none"
              >
                <option value="all">All Regions &amp; Status</option>
                <option value="city">Live City Residents</option>
                <option value="village">Kisanpur Village Farmers</option>
                <option value="healthy">Healthy Only</option>
                <option value="sick">Sick (Any Bimari)</option>
                <option value="deceased">Deceased</option>
                <option value="cremated">Cremated at Shanti Dham</option>
                <option value="vip">VIP Residents</option>
                <option value="no_bank">No Bank Account</option>
              </select>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span data-testid="citizen-filter-count">
                Showing {filteredCitizens.length} of {state.citizens.length} citizens
              </span>
              {(citizenQuery || citizenCategory !== 'All' || citizenHealthFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setCitizenQuery('');
                    setCitizenCategory('All');
                    setCitizenHealthFilter('all');
                  }}
                  className="text-amber-400 hover:underline cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>

            <ul className="max-h-[420px] space-y-2 overflow-y-auto pr-1 city-scroll">
              {filteredCitizens.map((c) => {
                const job = getJobById(c.jobId);
                return (
                  <li
                    key={c.id}
                    className="rounded-lg border border-slate-800 bg-slate-900/90 p-2.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">
                          {c.displayName ? `${c.displayName} (${c.username})` : c.username}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {job.title} · {c.hasBankAccount ? formatRupees(c.bankBalance) : 'No Bank'}
                        </div>
                      </div>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                          c.isDead
                            ? 'bg-rose-950 text-rose-300 border border-rose-500/40'
                            : c.illness !== 'Healthy'
                              ? 'bg-amber-950 text-amber-300 border border-amber-500/40'
                              : 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                        }`}
                      >
                        {c.isDead ? (c.isCremated ? 'Cremated' : 'Deceased') : c.illness}
                      </span>
                    </div>

                    {!c.isDead && (
                      <div className="text-[10px] text-violet-300 truncate">
                        AI Mood: {c.brain.mood} — &ldquo;{c.brain.thought}&rdquo;
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          onInspectCitizen(c.id);
                          if (!c.isCremated) onFlyToCitizen(c.id);
                        }}
                        className="flex-1 rounded bg-sky-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-sky-500 cursor-pointer"
                      >
                        Inspect Card
                      </button>
                      {!c.isCremated && (
                        <button
                          type="button"
                          onClick={() => {
                            onInspectCitizen(c.id);
                            onFollowCitizen(c.id);
                          }}
                          className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
                        >
                          Follow
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
              {filteredCitizens.length === 0 && (
                <p className="py-8 text-center text-xs text-slate-500">
                  No citizens match your search filters.
                </p>
              )}
            </ul>
          </div>
        )}

        {/* TAB 3: ASSIGN / CHANGE WORK (155 JOBS SEARCHABLE) */}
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
                  aria-label="Search professions"
                  value={jobQuery}
                  onChange={(e) => setJobQuery(e.target.value)}
                  placeholder={`Search ${JOBS.length} jobs (Constable, Robber, Purohit...)`}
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
                        : job.isEvil
                          ? 'border-rose-900/60 bg-rose-950/20 text-rose-200 hover:border-rose-500/60 hover:bg-rose-950/50'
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
            </div>
          </div>
        )}

        {/* TAB 4: PAIR MATE / FAMILY */}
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

        {/* TAB 5: WORLD CONTROLS (Weather, Audio, Gemini AI Auto-Brain, Policies, 6 Landmarks) */}
        {activeTab === 'world' && (
          <div className="space-y-4">
            {/* Weather Effects */}
            <div>
              <span className="block text-xs font-semibold text-slate-300">3D Weather Effects</span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {(
                  [
                    { mode: 'clear' as WeatherMode, label: 'Clear', icon: <Sun className="w-3.5 h-3.5" /> },
                    { mode: 'rain' as WeatherMode, label: 'Rain', icon: <CloudRain className="w-3.5 h-3.5" /> },
                    { mode: 'leaves' as WeatherMode, label: 'Leaves', icon: <Leaf className="w-3.5 h-3.5" /> },
                  ] as const
                ).map((w) => (
                  <button
                    key={w.mode}
                    type="button"
                    data-testid={`weather-${w.mode}`}
                    onClick={() => onChangeWeather(w.mode)}
                    aria-pressed={state.weather === w.mode}
                    className={`flex items-center justify-center gap-1 rounded-lg border py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      state.weather === w.mode
                        ? 'border-sky-400 bg-sky-600 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {w.icon}
                    <span>{w.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Web Audio Soundscape & Gemini AI Auto-Think */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-300">
                City Audio & Autonomous Gemini Brains
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onToggleSfx}
                  aria-pressed={sfxEnabled}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold cursor-pointer ${
                    sfxEnabled
                      ? 'border-emerald-400 bg-emerald-600 text-white'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>City SFX: {sfxEnabled ? 'On' : 'Off'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleBgm}
                  aria-pressed={bgmEnabled}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold cursor-pointer ${
                    bgmEnabled
                      ? 'border-violet-400 bg-violet-600 text-white'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>Music: {bgmEnabled ? 'On' : 'Off'}</span>
                </button>
              </div>

              <button
                type="button"
                data-testid="toggle-ai-auto"
                onClick={onToggleAiAutoThink}
                aria-pressed={aiAutoThink}
                className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                  aiAutoThink
                    ? 'border-violet-400 bg-violet-600/25 text-violet-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Brain className="w-4 h-4 text-violet-400" />
                  <span>Auto Gemini Brain Pulse</span>
                </span>
                <span className="font-bold">{aiAutoThink ? 'LIVE' : 'Manual'}</span>
              </button>
            </div>

            {/* Day / Night & Speed */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={onToggleNight}
                className="w-full flex items-center justify-between rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {state.isNight ? (
                    <Moon className="w-4 h-4 text-sky-400" />
                  ) : (
                    <Sun className="w-4 h-4 text-amber-400" />
                  )}
                  <span>{state.isNight ? 'Night Mode (Stars & Lamps Lit)' : 'Daylight Mode'}</span>
                </span>
                <span className="text-amber-400">Switch</span>
              </button>

              <div className="grid grid-cols-3 gap-2">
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
                    className={`flex items-center justify-center gap-1 rounded-lg border py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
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

            {/* Mayor City Policies */}
            <div className="border-t border-slate-800 pt-3">
              <span className="block text-xs font-semibold text-slate-300">Mayor City Policies</span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={onDistributeBonus}
                  className="flex flex-col items-center gap-1 rounded-lg border border-emerald-700/60 bg-emerald-950/40 p-2 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-900/60 cursor-pointer"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>+₹50k Bonus</span>
                </button>
                <button
                  type="button"
                  onClick={onRunHealthCamp}
                  className="flex flex-col items-center gap-1 rounded-lg border border-sky-700/60 bg-sky-950/40 p-2 text-[10px] font-semibold text-sky-300 hover:bg-sky-900/60 cursor-pointer"
                >
                  <Stethoscope className="w-3.5 h-3.5" />
                  <span>Heal Camp</span>
                </button>
                <button
                  type="button"
                  onClick={onCelebrateFestival}
                  className="flex flex-col items-center gap-1 rounded-lg border border-amber-700/60 bg-amber-950/40 p-2 text-[10px] font-semibold text-amber-300 hover:bg-amber-900/60 cursor-pointer"
                >
                  <PartyPopper className="w-3.5 h-3.5" />
                  <span>City Utsav</span>
                </button>
              </div>
            </div>

            {/* 10 Civic, Railway & Kisanpur Village Landmarks Quick Jump */}
            <div className="border-t border-slate-800 pt-3">
              <span className="block text-xs font-semibold text-slate-300">
                10 World Landmarks (City + Kisanpur Gaon)
              </span>
              <div className="mt-1.5 grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  data-testid="jump-mansion"
                  onClick={() => onOpenLandmark('mansion')}
                  className="flex items-center gap-2 rounded-lg border border-amber-500/50 bg-amber-950/40 px-3 py-2 text-left text-xs font-semibold text-amber-200 hover:bg-amber-900/50 cursor-pointer"
                >
                  <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="truncate">Tiwari Mansion (@pankaj_tiwari.0)</span>
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    data-testid="jump-bank"
                    onClick={() => onOpenLandmark('bank')}
                    className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-slate-800 cursor-pointer"
                  >
                    <Landmark className="w-3.5 h-3.5 shrink-0" />
                    <span>City Bank</span>
                  </button>
                  <button
                    type="button"
                    data-testid="jump-media"
                    onClick={() => onOpenLandmark('media_house')}
                    className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs font-semibold text-rose-300 hover:bg-slate-800 cursor-pointer"
                  >
                    <Radio className="w-3.5 h-3.5 shrink-0" />
                    <span>Media House</span>
                  </button>
                  <button
                    type="button"
                    data-testid="jump-police"
                    onClick={() => onOpenLandmark('police_station')}
                    className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs font-semibold text-sky-300 hover:bg-slate-800 cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5 shrink-0" />
                    <span>Police HQ</span>
                  </button>
                  <button
                    type="button"
                    data-testid="jump-hospital"
                    onClick={() => onOpenLandmark('hospital')}
                    className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs font-semibold text-teal-300 hover:bg-slate-800 cursor-pointer"
                  >
                    <Stethoscope className="w-3.5 h-3.5 shrink-0" />
                    <span>Hospital</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLandmark('city_station')}
                    className="flex items-center gap-1.5 rounded-lg border border-sky-900/60 bg-sky-950/30 px-2.5 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-900/50 cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5 shrink-0" />
                    <span>City Station</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLandmark('village_station')}
                    className="flex items-center gap-1.5 rounded-lg border border-lime-900/60 bg-lime-950/30 px-2.5 py-2 text-xs font-semibold text-lime-200 hover:bg-lime-900/50 cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5 shrink-0" />
                    <span>Kisanpur Stn</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLandmark('village_chaupal')}
                    className="flex items-center gap-1.5 rounded-lg border border-emerald-900/60 bg-emerald-950/30 px-2.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-900/50 cursor-pointer"
                  >
                    <Leaf className="w-3.5 h-3.5 shrink-0" />
                    <span>Chaupal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLandmark('kisan_mandi')}
                    className="flex items-center gap-1.5 rounded-lg border border-amber-900/60 bg-amber-950/30 px-2.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-900/50 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>Kisan Mandi</span>
                  </button>
                </div>
                <button
                  type="button"
                  data-testid="jump-cremation"
                  onClick={() => onOpenLandmark('cremation_ground')}
                  className="flex items-center gap-2 rounded-lg border border-orange-700/60 bg-orange-950/40 px-3 py-2 text-left text-xs font-semibold text-orange-200 hover:bg-orange-900/50 cursor-pointer"
                >
                  <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                  <span className="truncate">Shanti Dham Moksha Ghat ({state.cremationLog.length})</span>
                </button>
              </div>
            </div>

            {/* Inspect & Fly-To Citizen */}
            <div className="border-t border-slate-800 pt-3">
              <label htmlFor="fly-citizen" className="block text-xs font-semibold text-slate-300">
                Inspect & Fly-To Citizen
              </label>
              <div className="mt-1.5 flex gap-1.5">
                <select
                  id="fly-citizen"
                  value={effectiveFlyTarget}
                  onChange={(e) => setFlyTarget(e.target.value)}
                  className="flex-1 min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                >
                  {state.citizens.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.displayName ? `${c.displayName} (${c.username})` : c.username}
                      {c.isDead ? (c.isCremated ? ' [Cremated]' : ' [Dead]') : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (effectiveFlyTarget) {
                      onInspectCitizen(effectiveFlyTarget);
                      onFlyToCitizen(effectiveFlyTarget);
                    }
                  }}
                  className="flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500 cursor-pointer shrink-0"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Go</span>
                </button>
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

        {/* TAB 6: CITY ACHIEVEMENTS & MILESTONES PANEL */}
        {activeTab === 'goals' && (
          <div className="space-y-3" data-testid="achievements-panel">
            {/* Mayor Rank Card */}
            <div className="rounded-xl border border-amber-500/50 bg-amber-950/30 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" />
                  <div>
                    <div className="text-xs font-bold text-amber-200" data-testid="mayor-rank-title">
                      {milestones.mayorRank}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {milestones.unlockedCount} of {milestones.totalCount} Milestones Unlocked
                    </div>
                  </div>
                </div>
                <div className="font-mono-num text-sm font-extrabold text-amber-300">
                  {milestones.totalXp} XP
                </div>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-amber-400 transition-all"
                  style={{ width: `${milestones.rankProgressPct}%` }}
                />
              </div>
              <div className="text-[10px] text-slate-400">
                {milestones.nextRankName
                  ? `Next Rank: ${milestones.nextRankName} (${milestones.nextRankXp} XP)`
                  : 'Maximum Mayor Rank Achieved!'}
              </div>
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap gap-1">
              {['All', 'Population', 'Buildings', 'Economy', 'Civic', 'AI & World'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setGoalCat(cat)}
                  className={`rounded-md px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                    goalCat === cat
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Achievements List */}
            <ul className="max-h-[360px] space-y-2 overflow-y-auto pr-1 city-scroll">
              {milestones.achievements
                .filter((a) => goalCat === 'All' || a.category === goalCat)
                .map((ach) => {
                  const pct = Math.min(100, Math.round((ach.current / ach.target) * 100));
                  return (
                    <li
                      key={ach.id}
                      className={`rounded-lg border p-2.5 text-xs space-y-1.5 ${
                        ach.unlocked
                          ? 'border-emerald-500/50 bg-emerald-950/30'
                          : 'border-slate-800 bg-slate-900/90'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <Trophy
                              className={`w-3.5 h-3.5 shrink-0 ${
                                ach.unlocked ? 'text-amber-400' : 'text-slate-600'
                              }`}
                            />
                            <span className="truncate">{ach.title}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5">{ach.description}</p>
                        </div>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                            ach.unlocked
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          +{ach.xp} XP
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full ${ach.unlocked ? 'bg-emerald-400' : 'bg-sky-500'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-[10px] text-slate-400 shrink-0">
                          {ach.id === 'vault_3cr'
                            ? `${formatRupees(ach.current)} / ₹3Cr`
                            : `${Math.min(ach.current, ach.target)} / ${ach.target}`}
                        </span>
                      </div>
                    </li>
                  );
                })}
            </ul>
          </div>
        )}

        {/* TAB 7: DATA PERSISTENCE & PWA */}
        {activeTab === 'save' && (
          <div className="space-y-4">
            <p className="text-xs text-slate-400 leading-relaxed">
              Every citizen, AI brain memory, building, bank account, and cremation log auto-saves
              to <code className="text-slate-200">localStorage</code>. Back up or transfer your city
              anytime with JSON.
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
                placeholder='{"version":3,"buildings":[...],"citizens":[...]}'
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
