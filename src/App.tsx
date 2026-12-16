import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminDrawer, AdminTab } from './components/AdminDrawer';
import { CityGramDrawer } from './components/CityGramDrawer';
import { FollowDirectorHud } from './components/FollowDirectorHud';
import { InspectorCard } from './components/InspectorCard';
import { NewsTicker } from './components/NewsTicker';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ReelsHeader } from './components/ReelsHeader';
import { getJobById } from './data/jobs';
import { evaluateAchievements } from './game/achievements';
import { CityAudioEngine } from './game/audio/CityAudioEngine';
import { PLOT_MAP } from './game/cityLayout';
import {
  addMayorCommentToPost,
  applyCitizenBrainChat,
  applyCitizenBrainThought,
  applyWorldFreeWillBatch,
  assignJobToCitizen,
  celebrateCityFestival,
  createInitialCityState,
  createMayorSocialPost,
  distributeCityBonus,
  formatRupees,
  getCityStats,
  killCitizen,
  loadCityStateFromStorage,
  markCitizenCremated,
  openBankAccount,
  pairCitizensAsMates,
  parseCityState,
  recordCitizenWorkIncome,
  recordTrainTripCompleted,
  reviveCitizen,
  runMassHealthCamp,
  saveCityStateToStorage,
  serializeCityState,
  setCitizenIllness,
  setCityWeather,
  spawnCitizenAndStructure,
  spawnRandomCitizensBatch,
  toggleLikeSocialPost,
  unpairCitizen,
  updateBankBalance,
} from './game/cityStore';
import { CityEngine } from './game/three/CityEngine';
import {
  AmbulanceTelemetry,
  CitizenLiveTelemetry,
  CityState,
  DeathCause,
  FollowCameraMode,
  Gender,
  InspectorSelection,
  LandmarkId,
  SimSpeed,
  StructureType,
  TrainTelemetry,
  WeatherMode,
} from './game/types';

export default function App() {
  const [cityState, setCityState] = useState<CityState>(() => loadCityStateFromStorage());
  const [simSpeed, setSimSpeed] = useState<SimSpeed>(1);
  const [recordMode, setRecordMode] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [cityGramOpen, setCityGramOpen] = useState(false);
  const [adminTab, setAdminTab] = useState<AdminTab>('add');
  const [selection, setSelection] = useState<InspectorSelection>(null);
  const [followingCitizenId, setFollowingCitizenId] = useState<string | null>(null);
  const [followCameraMode, setFollowCameraMode] = useState<FollowCameraMode>('iso');
  const [followTrain, setFollowTrain] = useState(false);
  const [liveTelemetry, setLiveTelemetry] = useState<CitizenLiveTelemetry | null>(null);
  const [trainTelemetry, setTrainTelemetry] = useState<TrainTelemetry>({
    phase: 'moving_to_city',
    stationName: 'Intercity Express Corridor',
    nextStationName: 'Live City Central Junction',
    passengersOnboard: 0,
    passengerNames: [],
    dwellRemaining: 0,
  });
  const [ambulance, setAmbulance] = useState<AmbulanceTelemetry>({
    phase: 'idle',
    citizenId: null,
    citizenName: null,
  });
  const [sfxEnabled, setSfxEnabled] = useState(false);
  const [bgmEnabled, setBgmEnabled] = useState(false);
  // Individual Free-Will Gemini Brains ON by default!
  const [aiAutoThink, setAiAutoThink] = useState(true);
  const [isWorldPulseLoading, setIsWorldPulseLoading] = useState(false);
  const [brainLoadingCitizenId, setBrainLoadingCitizenId] = useState<string | null>(null);
  const [brainError, setBrainError] = useState<string | null>(null);
  const [preselectedPlot, setPreselectedPlot] = useState('');
  const [preselectedCitizenForWork, setPreselectedCitizenForWork] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CityEngine | null>(null);
  const audioRef = useRef<CityAudioEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const stateRef = useRef<CityState>(cityState);
  const pulseCursorRef = useRef<number>(0);
  const pulseInFlightRef = useRef<boolean>(false);
  const unlockedIdsRef = useRef<Set<string>>(
    new Set(evaluateAchievements(cityState).achievements.filter((a) => a.unlocked).map((a) => a.id))
  );

  useEffect(() => {
    stateRef.current = cityState;
  }, [cityState]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  // Mark playing state for verification hooks & mount procedural Web Audio engine
  useEffect(() => {
    document.body.dataset.state = 'playing';
    const audio = new CityAudioEngine();
    audioRef.current = audio;
    return () => {
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  // Mount Three.js engine once in isolated container
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new CityEngine(container, {
      onSelect: (sel) => {
        setSelection(sel);
        setBrainError(null);
        if (sel?.kind !== 'citizen') {
          setFollowingCitizenId(null);
        }
      },
      onFollowStop: () => {
        setFollowingCitizenId(null);
        setFollowTrain(false);
      },
      onTelemetry: (telemetry) => setLiveTelemetry(telemetry),
      onAmbulanceUpdate: (status) => {
        setAmbulance(status);
        audioRef.current?.setAmbulanceActive(
          status.phase === 'en_route' || status.phase === 'to_cremation'
        );
      },
      onCremationComplete: (citizenId) => {
        audioRef.current?.playCremationBell();
        setCityState((prev) => markCitizenCremated(prev, citizenId));
        showToast('Sacred cremation completed at Shanti Dham Moksha Ghat');
      },
      onTrainUpdate: (telemetry) => {
        setTrainTelemetry(telemetry);
      },
      onWorkShiftComplete: (citizenId, amount, summary, isHarvest) => {
        setCityState((prev) =>
          recordCitizenWorkIncome(prev, citizenId, amount, summary, isHarvest)
        );
      },
      onTrainTripComplete: (citizenId, stationName) => {
        setCityState((prev) => recordTrainTripCompleted(prev, citizenId, stationName));
      },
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

  // Sync CityState -> 3D Engine, Audio Environment, Achievement Unlocks & localStorage
  useEffect(() => {
    saveCityStateToStorage(cityState);
    engineRef.current?.syncCityState(cityState);
    audioRef.current?.updateEnvironment(cityState.weather, cityState.isNight);

    const evalRes = evaluateAchievements(cityState);
    for (const ach of evalRes.achievements) {
      if (ach.unlocked && !unlockedIdsRef.current.has(ach.id)) {
        unlockedIdsRef.current.add(ach.id);
        audioRef.current?.playAchievementFanfare();
        showToast(`Milestone Unlocked: ${ach.title} (+${ach.xp} XP)`);
        break;
      }
    }
  }, [cityState, showToast]);

  // Sync SimSpeed, Follow Camera Mode & Train Follow -> 3D Engine
  useEffect(() => {
    engineRef.current?.setSimSpeed(simSpeed);
  }, [simSpeed]);

  useEffect(() => {
    engineRef.current?.setFollowCameraMode(followCameraMode);
  }, [followCameraMode]);

  useEffect(() => {
    engineRef.current?.setFollowTrain(followTrain);
  }, [followTrain]);

  // Sync tracked & followed citizen -> 3D Engine
  useEffect(() => {
    const trackedId = selection?.kind === 'citizen' ? selection.id : followingCitizenId;
    engineRef.current?.setTrackedCitizen(trackedId);
  }, [selection, followingCitizenId]);

  useEffect(() => {
    engineRef.current?.setFollowCitizen(followingCitizenId);
  }, [followingCitizenId]);

  const stats = useMemo(() => getCityStats(cityState), [cityState]);

  const buildBrainPayload = useCallback(
    (citizenId: string, mode: 'think' | 'chat', userMessage?: string) => {
      const curr = stateRef.current;
      const citizen = curr.citizens.find((c) => c.id === citizenId);
      if (!citizen || citizen.isDead) return null;
      const job = getJobById(citizen.jobId);
      const building = curr.buildings.find((b) => b.id === citizen.buildingId);
      const plot = building ? PLOT_MAP[building.plotId] : null;
      const mate = citizen.mateId
        ? curr.citizens.find((m) => m.id === citizen.mateId)?.username ?? 'Single'
        : 'Single';
      const zone =
        liveTelemetry && liveTelemetry.citizenId === citizen.id
          ? liveTelemetry.zone
          : plot?.region === 'village'
            ? 'Kisanpur Village'
            : 'Live City Avenue';

      return {
        mode,
        userMessage,
        citizen: {
          username: citizen.username,
          displayName: citizen.displayName,
          gender: citizen.gender,
          jobTitle: job.title,
          jobCategory: job.category,
          isEvil: Boolean(job.isEvil),
          isVip: Boolean(citizen.isVip),
          hasBankAccount: citizen.hasBankAccount,
          bankBalance: citizen.bankBalance,
          illness: citizen.illness,
          mateName: mate,
          personality: citizen.brain.personality,
          mood: citizen.brain.mood,
          memories: citizen.brain.memories,
          zone,
        },
        cityContext: {
          weather: curr.weather,
          isNight: curr.isNight,
          population: getCityStats(curr).population,
          recentNews: curr.newsFeed.slice(0, 3).map((n) => n.headline),
        },
      };
    },
    [liveTelemetry]
  );

  const handleBrainThink = useCallback(
    async (citizenId: string) => {
      const payload = buildBrainPayload(citizenId, 'think');
      if (!payload) return;
      setBrainLoadingCitizenId(citizenId);
      setBrainError(null);
      try {
        const resp = await fetch('/api/citizen-brain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data?.error || `Gemini Brain error (${resp.status})`);
        }
        setCityState((prev) => applyCitizenBrainThought(prev, citizenId, data));
        engineRef.current?.directCitizenToDestination(citizenId, data.destination, data.activity);
        audioRef.current?.playBrainPing();
      } catch (err) {
        setBrainError(err instanceof Error ? err.message : 'Could not reach Gemini Brain API.');
      } finally {
        setBrainLoadingCitizenId((curr) => (curr === citizenId ? null : curr));
      }
    },
    [buildBrainPayload]
  );

  const handleBrainChat = useCallback(
    async (citizenId: string, message: string) => {
      const payload = buildBrainPayload(citizenId, 'chat', message);
      if (!payload) return;
      setBrainLoadingCitizenId(citizenId);
      setBrainError(null);
      try {
        const resp = await fetch('/api/citizen-brain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data?.error || `Gemini Brain error (${resp.status})`);
        }
        setCityState((prev) => applyCitizenBrainChat(prev, citizenId, message, data));
        engineRef.current?.directCitizenToDestination(citizenId, data.destination, data.activity);
        audioRef.current?.playBrainPing();
      } catch (err) {
        setBrainError(err instanceof Error ? err.message : 'Could not reach Gemini Brain API.');
      } finally {
        setBrainLoadingCitizenId((curr) => (curr === citizenId ? null : curr));
      }
    },
    [buildBrainPayload]
  );

  // Multi-Citizen Autonomous Free-Will World Pulse (3 citizens think, act, travel & post on CityGram!)
  const handleWorldFreeWillPulse = useCallback(async (manual = false) => {
    if (pulseInFlightRef.current) return;
    const curr = stateRef.current;
    const alive = curr.citizens.filter((c) => !c.isDead);
    if (alive.length === 0) return;

    // Pick 3 living citizens round-robin so every citizen gets individual Gemini free will
    const batch: typeof alive = [];
    const batchSize = Math.min(3, alive.length);
    for (let i = 0; i < batchSize; i++) {
      const idx = (pulseCursorRef.current + i) % alive.length;
      batch.push(alive[idx]);
    }
    pulseCursorRef.current = (pulseCursorRef.current + batchSize) % alive.length;

    const payload = {
      citizens: batch.map((c) => {
        const job = getJobById(c.jobId);
        const b = curr.buildings.find((x) => x.id === c.buildingId);
        const homeRegion = b && PLOT_MAP[b.plotId]?.region === 'village' ? 'village' : 'city';
        return {
          id: c.id,
          username: c.username,
          displayName: c.displayName,
          jobTitle: job.title,
          jobCategory: job.category,
          homeRegion,
          bankBalance: c.bankBalance,
          illness: c.illness,
          personality: c.brain.personality,
          mood: c.brain.mood,
          zone: homeRegion === 'village' ? 'Kisanpur Village' : 'Live City',
        };
      }),
      recentPosts: curr.socialFeed.slice(0, 5).map((p) => ({
        id: p.id,
        authorUsername: p.authorUsername,
        text: p.text,
      })),
      worldContext: {
        weather: curr.weather,
        isNight: curr.isNight,
        population: getCityStats(curr).population,
        totalHarvests: curr.totalHarvests,
      },
    };

    pulseInFlightRef.current = true;
    setIsWorldPulseLoading(true);
    try {
      const resp = await fetch('/api/world-pulse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!resp.ok || !Array.isArray(data?.decisions)) {
        if (manual) showToast(data?.error || 'Free-will AI pulse busy, try again.');
        return;
      }

      setCityState((prev) => applyWorldFreeWillBatch(prev, data.decisions));
      for (const d of data.decisions) {
        engineRef.current?.directCitizenToDestination(d.citizenId, d.destination, d.activity);
      }
      if (manual) {
        audioRef.current?.playBrainPing();
        showToast(`${data.decisions.length} citizens updated via Gemini Free-Will AI!`);
      }
    } catch {
      if (manual) showToast('Could not reach Free-Will Gemini API.');
    } finally {
      pulseInFlightRef.current = false;
      setIsWorldPulseLoading(false);
    }
  }, [showToast]);

  // Autonomous Free-Will Pulse Loop (ON by default! Runs 5s after load, then every 15s)
  useEffect(() => {
    if (!aiAutoThink || simSpeed === 0) return;
    const initialTimer = window.setTimeout(() => {
      void handleWorldFreeWillPulse(false);
    }, 5000);
    const intervalId = window.setInterval(() => {
      void handleWorldFreeWillPulse(false);
    }, 28000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, [aiAutoThink, simSpeed, handleWorldFreeWillPulse]);

  const handleToggleSfx = useCallback(() => {
    setSfxEnabled((prev) => {
      const next = !prev;
      audioRef.current?.setSfxEnabled(next);
      return next;
    });
  }, []);

  const handleToggleBgm = useCallback(() => {
    setBgmEnabled((prev) => {
      const next = !prev;
      audioRef.current?.setBgmEnabled(next);
      return next;
    });
  }, []);

  const handleSpawnCitizen = useCallback(
    (payload: {
      username: string;
      gender: Gender;
      structureType: Exclude<StructureType, 'mansion'>;
      plotId: number | 'auto' | string;
      jobId: string;
    }): string | null => {
      const res = spawnCitizenAndStructure(cityState, payload);
      if (!res.ok) return res.error;
      setCityState(res.state);
      setSelection({ kind: 'citizen', id: res.citizen.id });
      audioRef.current?.playSpawnChime();
      showToast(`Spawned ${res.citizen.username} at ${res.building.name}`);
      window.setTimeout(() => {
        engineRef.current?.flyToPlot(res.building.plotId, true);
      }, 60);
      return null;
    },
    [cityState, showToast]
  );

  const handleSpawnBatch = useCallback(
    (count: number, region: 'mixed' | 'city' | 'village') => {
      const res = spawnRandomCitizensBatch(
        cityState,
        count,
        region === 'mixed' ? undefined : region
      );
      if (res.spawnedCount === 0) {
        showToast('All plots & towers in this region are currently full!');
        return;
      }
      setCityState(res.state);
      audioRef.current?.playSpawnChime();
      showToast(
        `Welcome ${res.spawnedCount} new ${region === 'village' ? 'Kisanpur Farmers' : region === 'city' ? 'City Residents' : 'World Residents'}!`
      );
      if (region === 'village') {
        engineRef.current?.flyToRegion('village');
      }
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

  const handleKillCitizen = useCallback(
    (citizenId: string, cause?: DeathCause) => {
      const res = killCitizen(cityState, citizenId, cause);
      if (!res) return;
      setCityState(res.state);
      setFollowingCitizenId((curr) => (curr === citizenId ? null : curr));
      audioRef.current?.playAmbulanceSiren();
      showToast(`RIP ${res.citizenName} (${res.cause}) — 108 Ambulance dispatched!`);
      engineRef.current?.flyToCitizen(citizenId, false);
    },
    [cityState, showToast]
  );

  const handleReviveCitizen = useCallback(
    (citizenId: string) => {
      const target = cityState.citizens.find((c) => c.id === citizenId);
      setCityState((prev) => reviveCitizen(prev, citizenId));
      if (target) {
        audioRef.current?.playSpawnChime();
        showToast(`${target.username} revived at City General Hospital!`);
        window.setTimeout(() => engineRef.current?.flyToCitizen(citizenId, true), 60);
      }
    },
    [cityState.citizens, showToast]
  );

  const handleOpenBankAccount = useCallback(
    (citizenId: string) => {
      const target = cityState.citizens.find((c) => c.id === citizenId);
      setCityState((prev) => openBankAccount(prev, citizenId));
      audioRef.current?.playCoinClink();
      if (target) showToast(`Opened Bank Account for ${target.username}`);
    },
    [cityState.citizens, showToast]
  );

  const handleUpdateBankBalance = useCallback(
    (citizenId: string, delta: number) => {
      const target = cityState.citizens.find((c) => c.id === citizenId);
      setCityState((prev) => updateBankBalance(prev, citizenId, delta));
      audioRef.current?.playCoinClink();
      if (target) {
        const verb = delta >= 0 ? `Credited ${formatRupees(delta)}` : `Debited ${formatRupees(-delta)}`;
        showToast(`${verb} · ${target.username}`);
      }
    },
    [cityState.citizens, showToast]
  );

  const handleSetIllness = useCallback(
    (citizenId: string, illness: string) => {
      const target = cityState.citizens.find((c) => c.id === citizenId);
      setCityState((prev) => setCitizenIllness(prev, citizenId, illness));
      if (target) {
        showToast(
          illness === 'Healthy'
            ? `${target.username} healed at Hospital!`
            : `${target.username} diagnosed: ${illness}`
        );
      }
    },
    [cityState.citizens, showToast]
  );

  const handleToggleFollow = useCallback(
    (citizenId: string) => {
      setFollowTrain(false);
      setFollowingCitizenId((prev) => {
        const next = prev === citizenId ? null : citizenId;
        const target = cityState.citizens.find((c) => c.id === citizenId);
        if (next && target) {
          showToast(`Director Cam locked on ${target.username}`);
        }
        return next;
      });
    },
    [cityState.citizens, showToast]
  );

  const handleCycleFollowedCitizen = useCallback(
    (delta: 1 | -1) => {
      const living = cityState.citizens.filter((c) => !c.isCremated);
      if (living.length === 0) return;
      const curIdx = living.findIndex((c) => c.id === followingCitizenId);
      const nextIdx = curIdx === -1 ? 0 : (curIdx + delta + living.length) % living.length;
      const nextCit = living[nextIdx];
      setFollowTrain(false);
      setFollowingCitizenId(nextCit.id);
      setSelection({ kind: 'citizen', id: nextCit.id });
    },
    [cityState.citizens, followingCitizenId]
  );

  const handleTeleportRegion = useCallback(
    (region: 'city' | 'mansion' | 'village' | 'farmlands' | 'train') => {
      setFollowingCitizenId(null);
      if (region === 'mansion') {
        setFollowTrain(false);
        setSelection({ kind: 'landmark', landmarkId: 'mansion' });
        engineRef.current?.flyToLandmark('mansion');
        return;
      }
      if (region === 'train') {
        setSelection(null);
        setFollowTrain(true);
        engineRef.current?.flyToRegion('train');
        showToast('Riding Intercity Express Train Camera!');
        return;
      }
      setFollowTrain(false);
      setSelection(null);
      engineRef.current?.flyToRegion(region);
    },
    [showToast]
  );

  const handleOpenLandmark = useCallback((landmarkId: LandmarkId) => {
    setFollowingCitizenId(null);
    setFollowTrain(false);
    setSelection({ kind: 'landmark', landmarkId });
    engineRef.current?.flyToLandmark(landmarkId);
  }, []);

  const handlePairMates = useCallback(
    (aId: string, bId: string): string | null => {
      const res = pairCitizensAsMates(cityState, aId, bId);
      if (!res.ok) return res.error;
      setCityState(res.state);
      const a = res.state.citizens.find((c) => c.id === aId);
      const b = res.state.citizens.find((c) => c.id === bId);
      audioRef.current?.playSpawnChime();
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

  const handleChangeWeather = useCallback(
    (weather: WeatherMode) => {
      setCityState((prev) => setCityWeather(prev, weather));
      const label =
        weather === 'rain'
          ? 'Gentle Rain enabled'
          : weather === 'leaves'
            ? 'Autumn Leaves enabled'
            : 'Clear Skies enabled';
      showToast(label);
    },
    [showToast]
  );

  const handleExportJson = useCallback(() => {
    const json = serializeCityState(cityState);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'live-city-build-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported world backup JSON');
  }, [cityState, showToast]);

  const handleImportJson = useCallback(
    (raw: string): string | null => {
      const res = parseCityState(raw);
      if (!res.ok) return res.error;
      setCityState(res.state);
      setSelection(null);
      setFollowingCitizenId(null);
      setFollowTrain(false);
      showToast(`Restored ${res.state.citizens.length} citizens & ${res.state.buildings.length} buildings`);
      return null;
    },
    [showToast]
  );

  const handleResetDemoCity = useCallback(() => {
    const starter = createInitialCityState();
    setCityState(starter);
    setSelection(null);
    setFollowingCitizenId(null);
    setFollowTrain(false);
    engineRef.current?.resetCamera();
    showToast('Reset to starter Live City & Kisanpur World');
  }, [showToast]);

  const handleClearPreselections = useCallback(() => {
    setPreselectedPlot('');
    setPreselectedCitizenForWork('');
  }, []);

  const followedCitizen = useMemo(
    () =>
      followingCitizenId
        ? cityState.citizens.find((c) => c.id === followingCitizenId) ?? null
        : null,
    [cityState.citizens, followingCitizenId]
  );

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-950">
      {/* Isolated 3D WebGL Viewport Container */}
      <div
        ref={canvasMountRef}
        data-testid="city-canvas-container"
        className="absolute inset-0 h-full w-full"
      />

      {/* Top Reels Floating Overlay + Region Teleport + CityGram & Audio Controls */}
      <ReelsHeader
        stats={stats}
        recordMode={recordMode}
        adminOpen={adminOpen}
        cityGramOpen={cityGramOpen}
        sfxEnabled={sfxEnabled}
        bgmEnabled={bgmEnabled}
        onToggleRecordMode={() => {
          setRecordMode((prev) => {
            const next = !prev;
            if (next) {
              setAdminOpen(false);
              setCityGramOpen(false);
              setSelection(null);
            }
            return next;
          });
        }}
        onToggleAdmin={() => setAdminOpen((prev) => !prev)}
        onToggleCityGram={() => setCityGramOpen((prev) => !prev)}
        onToggleSfx={handleToggleSfx}
        onToggleBgm={handleToggleBgm}
        onTeleportRegion={handleTeleportRegion}
      />

      {/* Live Media House Breaking News Ticker + Express Train Status + 108 Ambulance Banner */}
      {!recordMode && (
        <NewsTicker
          newsFeed={cityState.newsFeed}
          ambulance={ambulance}
          train={trainTelemetry}
          onOpenMediaHouse={() => handleOpenLandmark('media_house')}
          onTrackAmbulance={() => engineRef.current?.flyToAmbulance()}
          onTrackTrain={() => handleTeleportRegion('train')}
        />
      )}

      {/* In-World Live Social Media Feed (CityGram) */}
      {!recordMode && (
        <CityGramDrawer
          isOpen={cityGramOpen}
          onClose={() => setCityGramOpen(false)}
          posts={cityState.socialFeed}
          citizens={cityState.citizens}
          isWorldPulseLoading={isWorldPulseLoading}
          onTriggerFreeWillPulse={() => void handleWorldFreeWillPulse(true)}
          onCreateMayorPost={(text) => {
            setCityState((prev) => createMayorSocialPost(prev, text));
            showToast('Posted on CityGram as @pankaj_tiwari.0');
          }}
          onLikePost={(postId) => setCityState((prev) => toggleLikeSocialPost(prev, postId))}
          onCommentPost={(postId, text) =>
            setCityState((prev) => addMayorCommentToPost(prev, postId, text))
          }
          onJumpToCitizen={(id) => {
            setCityGramOpen(false);
            setSelection({ kind: 'citizen', id });
            setFollowingCitizenId(id);
            setFollowTrain(false);
          }}
        />
      )}

      {/* Upgraded Director Follow Camera HUD (Iso / Close / Orbit + Prev/Next + Work Bar + Train Cam) */}
      {!recordMode && (
        <FollowDirectorHud
          citizen={followedCitizen}
          telemetry={liveTelemetry}
          followCameraMode={followCameraMode}
          followTrain={followTrain}
          trainTelemetry={trainTelemetry}
          isThinking={Boolean(
            followedCitizen && brainLoadingCitizenId === followedCitizen.id
          )}
          onChangeCameraMode={setFollowCameraMode}
          onPrevCitizen={() => handleCycleFollowedCitizen(-1)}
          onNextCitizen={() => handleCycleFollowedCitizen(1)}
          onThinkNow={(id) => void handleBrainThink(id)}
          onOpenProfile={(id) => setSelection({ kind: 'citizen', id })}
          onStopFollow={() => {
            setFollowingCitizenId(null);
            setFollowTrain(false);
          }}
        />
      )}

      {/* Citizen Player Card (with Gemini Brain) / Landmark / Building / Plot Inspector */}
      {!recordMode && (
        <InspectorCard
          selection={selection}
          state={cityState}
          followingCitizenId={followingCitizenId}
          liveTelemetry={liveTelemetry}
          ambulance={ambulance}
          brainLoadingCitizenId={brainLoadingCitizenId}
          brainError={brainError}
          onClose={() => {
            setSelection(null);
            setFollowingCitizenId(null);
            setBrainError(null);
          }}
          onFlyToCitizen={(id) => engineRef.current?.flyToCitizen(id, true)}
          onFlyToPlot={(pid) => engineRef.current?.flyToPlot(pid, true)}
          onTrackAmbulance={() => engineRef.current?.flyToAmbulance()}
          onSelectCitizen={(id) => {
            setSelection({ kind: 'citizen', id });
            setBrainError(null);
          }}
          onToggleFollow={handleToggleFollow}
          onKillCitizen={handleKillCitizen}
          onReviveCitizen={handleReviveCitizen}
          onOpenBankAccount={handleOpenBankAccount}
          onUpdateBankBalance={handleUpdateBankBalance}
          onSetIllness={handleSetIllness}
          onBrainThink={handleBrainThink}
          onBrainChat={handleBrainChat}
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

      {/* Collapsible Developer Admin Dashboard (Add, Find, Jobs, Mates, World, Goals, Data) */}
      {!recordMode && (
        <AdminDrawer
          open={adminOpen}
          activeTab={adminTab}
          onTabChange={setAdminTab}
          onClose={() => setAdminOpen(false)}
          state={cityState}
          simSpeed={simSpeed}
          sfxEnabled={sfxEnabled}
          bgmEnabled={bgmEnabled}
          aiAutoThink={aiAutoThink}
          preselectedPlot={preselectedPlot}
          preselectedCitizenForWork={preselectedCitizenForWork}
          onClearPreselections={handleClearPreselections}
          onSpawnCitizen={handleSpawnCitizen}
          onSpawnBatch={handleSpawnBatch}
          onAssignJob={handleAssignJob}
          onPairMates={handlePairMates}
          onUnpairCitizen={handleUnpairCitizen}
          onToggleNight={handleToggleNight}
          onToggleSfx={handleToggleSfx}
          onToggleBgm={handleToggleBgm}
          onToggleAiAutoThink={() =>
            setAiAutoThink((prev) => {
              const next = !prev;
              showToast(
                next ? 'Autonomous Free-Will Gemini Brains: LIVE' : 'Free-Will Brains set to Manual'
              );
              return next;
            })
          }
          onChangeWeather={handleChangeWeather}
          onChangeSimSpeed={setSimSpeed}
          onFlyToCitizen={(id) => engineRef.current?.flyToCitizen(id, true)}
          onInspectCitizen={(id) => {
            setSelection({ kind: 'citizen', id });
            setBrainError(null);
          }}
          onFollowCitizen={(id) => {
            setFollowTrain(false);
            setFollowingCitizenId(id);
            showToast('Director Cam locked on citizen');
          }}
          onFlyToPlot={(pid) => engineRef.current?.flyToPlot(pid, true)}
          onOpenLandmark={handleOpenLandmark}
          onDistributeBonus={() => {
            setCityState((prev) => distributeCityBonus(prev, 50000));
            audioRef.current?.playCoinClink();
            showToast('Distributed ₹50,000 bonus to all account holders!');
          }}
          onRunHealthCamp={() => {
            setCityState((prev) => runMassHealthCamp(prev));
            audioRef.current?.playSpawnChime();
            showToast('Swasth Nagar Medical Camp healed sick citizens!');
          }}
          onCelebrateFestival={() => {
            setCityState((prev) => celebrateCityFestival(prev));
            engineRef.current?.launchFestivalConfetti();
            audioRef.current?.playAchievementFanfare();
            showToast('Grand City & Kisanpur Utsav Festival launched!');
          }}
          onResetCamera={() => {
            setFollowingCitizenId(null);
            setFollowTrain(false);
            engineRef.current?.resetCamera();
          }}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onResetDemoCity={handleResetDemoCity}
        />
      )}

      {/* Subtle Action Toast */}
      {!recordMode && toast && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-slate-700 bg-slate-950/95 px-4 py-2 text-xs font-semibold text-amber-300 shadow-xl whitespace-nowrap max-w-[calc(100vw-2rem)] truncate"
        >
          {toast}
        </div>
      )}

      {/* Offline Status Banner */}
      {!recordMode && <OfflineIndicator />}
    </main>
  );
}
