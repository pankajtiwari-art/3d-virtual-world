import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminDrawer, AdminTab } from './components/AdminDrawer';
import { InspectorCard } from './components/InspectorCard';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ReelsHeader } from './components/ReelsHeader';
import { getJobById } from './data/jobs';
import {
  assignJobToCitizen,
  createInitialCityState,
  getCityStats,
  loadCityStateFromStorage,
  pairCitizensAsMates,
  parseCityState,
  saveCityStateToStorage,
  serializeCityState,
  spawnCitizenAndStructure,
  unpairCitizen,
} from './game/cityStore';
import { CityEngine } from './game/three/CityEngine';
import {
  CityState,
  Gender,
  InspectorSelection,
  SimSpeed,
  StructureType,
} from './game/types';

export default function App() {
  const [cityState, setCityState] = useState<CityState>(() => loadCityStateFromStorage());
  const [simSpeed, setSimSpeed] = useState<SimSpeed>(1);
  const [recordMode, setRecordMode] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminTab, setAdminTab] = useState<AdminTab>('add');
  const [selection, setSelection] = useState<InspectorSelection>(null);
  const [preselectedPlot, setPreselectedPlot] = useState('');
  const [preselectedCitizenForWork, setPreselectedCitizenForWork] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CityEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Mark playing state for verification hooks
  useEffect(() => {
    document.body.dataset.state = 'playing';
  }, []);

  // Mount Three.js engine once in isolated container
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new CityEngine(container, {
      onSelect: (sel) => setSelection(sel),
    });
    engineRef.current = engine;
    engine.syncCityState(cityState);

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally mounted once; cityState synced in dedicated effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync CityState -> 3D Engine & localStorage auto-save
  useEffect(() => {
    saveCityStateToStorage(cityState);
    engineRef.current?.syncCityState(cityState);
  }, [cityState]);

  // Sync SimSpeed -> 3D Engine
  useEffect(() => {
    engineRef.current?.setSimSpeed(simSpeed);
  }, [simSpeed]);

  const stats = useMemo(() => getCityStats(cityState), [cityState]);

  const handleSpawnCitizen = useCallback(
    (payload: {
      username: string;
      gender: Gender;
      structureType: StructureType;
      plotId: number | 'auto' | string;
      jobId: string;
    }): string | null => {
      const res = spawnCitizenAndStructure(cityState, payload);
      if (!res.ok) return res.error;
      setCityState(res.state);
      setSelection({ kind: 'citizen', id: res.citizen.id });
      showToast(`Spawned ${res.citizen.username} at ${res.building.name}`);
      // Fly camera smoothly to the new plot with confetti!
      window.setTimeout(() => {
        engineRef.current?.flyToPlot(res.building.plotId, true);
      }, 60);
      return null;
    },
    [cityState, showToast]
  );

  const handleAssignJob = useCallback(
    (citizenId: string, jobId: string) => {
      const job = getJobById(jobId);
      const cit = cityState.citizens.find((c) => c.id === citizenId);
      setCityState((prev) => assignJobToCitizen(prev, citizenId, jobId));
      if (cit) {
        showToast(`${cit.username} is now ${job.title}`);
        engineRef.current?.flyToCitizen(citizenId, false);
      }
    },
    [cityState.citizens, showToast]
  );

  const handlePairMates = useCallback(
    (aId: string, bId: string): string | null => {
      const res = pairCitizensAsMates(cityState, aId, bId);
      if (!res.ok) return res.error;
      setCityState(res.state);
      const a = res.state.citizens.find((c) => c.id === aId);
      const b = res.state.citizens.find((c) => c.id === bId);
      showToast(`Paired ${a?.username ?? ''} ♥ ${b?.username ?? ''}`);
      engineRef.current?.flyToCitizen(aId, true);
      return null;
    },
    [cityState, showToast]
  );

  const handleUnpairCitizen = useCallback(
    (citizenId: string) => {
      setCityState((prev) => unpairCitizen(prev, citizenId));
      showToast('Couple unpaired');
    },
    [showToast]
  );

  const handleToggleNight = useCallback(() => {
    setCityState((prev) => ({ ...prev, isNight: !prev.isNight }));
  }, []);

  const handleExportJson = useCallback(() => {
    const json = serializeCityState(cityState);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'live-city-build-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported city backup JSON');
  }, [cityState, showToast]);

  const handleImportJson = useCallback(
    (raw: string): string | null => {
      const res = parseCityState(raw);
      if (!res.ok) return res.error;
      setCityState(res.state);
      setSelection(null);
      showToast(`Restored ${res.state.citizens.length} citizens & ${res.state.buildings.length} buildings`);
      return null;
    },
    [showToast]
  );

  const handleResetDemoCity = useCallback(() => {
    const starter = createInitialCityState();
    setCityState(starter);
    setSelection(null);
    engineRef.current?.resetCamera();
    showToast('Reset to starter city');
  }, [showToast]);

  const handleClearPreselections = useCallback(() => {
    setPreselectedPlot('');
    setPreselectedCitizenForWork('');
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-950">
      {/* Isolated 3D WebGL Viewport Container */}
      <div
        ref={canvasMountRef}
        data-testid="city-canvas-container"
        className="absolute inset-0 h-full w-full"
      />

      {/* Top Reels Floating Overlay */}
      <ReelsHeader
        stats={stats}
        recordMode={recordMode}
        adminOpen={adminOpen}
        onToggleRecordMode={() => {
          setRecordMode((prev) => {
            const next = !prev;
            if (next) {
              setAdminOpen(false);
              setSelection(null);
            }
            return next;
          });
        }}
        onToggleAdmin={() => setAdminOpen((prev) => !prev)}
      />

      {/* Citizen / Building / Plot Floating Inspector */}
      {!recordMode && (
        <InspectorCard
          selection={selection}
          state={cityState}
          onClose={() => setSelection(null)}
          onFlyToCitizen={(id) => engineRef.current?.flyToCitizen(id, true)}
          onFlyToPlot={(pid) => engineRef.current?.flyToPlot(pid, true)}
          onSelectCitizen={(id) => setSelection({ kind: 'citizen', id })}
          onQuickChangeJob={(id) => {
            setPreselectedCitizenForWork(id);
            setAdminTab('work');
            setAdminOpen(true);
          }}
          onQuickBuildOnPlot={(pid) => {
            setPreselectedPlot(String(pid));
            setAdminTab('add');
            setAdminOpen(true);
          }}
          onQuickAddTowerFlat={(bid) => {
            setPreselectedPlot(`tower:${bid}`);
            setAdminTab('add');
            setAdminOpen(true);
          }}
        />
      )}

      {/* Collapsible Developer Admin Dashboard */}
      {!recordMode && (
        <AdminDrawer
          open={adminOpen}
          activeTab={adminTab}
          onTabChange={setAdminTab}
          onClose={() => setAdminOpen(false)}
          state={cityState}
          simSpeed={simSpeed}
          preselectedPlot={preselectedPlot}
          preselectedCitizenForWork={preselectedCitizenForWork}
          onClearPreselections={handleClearPreselections}
          onSpawnCitizen={handleSpawnCitizen}
          onAssignJob={handleAssignJob}
          onPairMates={handlePairMates}
          onUnpairCitizen={handleUnpairCitizen}
          onToggleNight={handleToggleNight}
          onChangeSimSpeed={setSimSpeed}
          onFlyToCitizen={(id) => engineRef.current?.flyToCitizen(id, true)}
          onFlyToPlot={(pid) => engineRef.current?.flyToPlot(pid, true)}
          onResetCamera={() => engineRef.current?.resetCamera()}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onResetDemoCity={handleResetDemoCity}
        />
      )}

      {/* Subtle Action Toast */}
      {!recordMode && toast && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-slate-700 bg-slate-950/95 px-4 py-2 text-xs font-semibold text-amber-300 shadow-xl whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {/* Offline Status Banner */}
      {!recordMode && <OfflineIndicator />}
    </main>
  );
}
