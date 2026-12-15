import { JOBS, getJobById } from '../data/jobs';
import { CITY_PLOTS, PLOT_MAP } from './cityLayout';
import {
  BuildingRecord,
  CitizenRecord,
  CityState,
  CityStats,
  Gender,
  JobDefinition,
  StructureType,
} from './types';

export const STORAGE_KEY = 'live_city_build_state_v1';

const SKIN_TONES = ['#f5d0b5', '#e6b89c', '#d19a72', '#b97c52', '#8d5524'];
const HAIR_COLORS = ['#18181b', '#27272a', '#3f2e21', '#523420', '#1e1b4b'];
const CABIN_ROOFS = ['#9a5b32', '#8c4e27', '#7c431f', '#a16236'];
const HOUSE_ROOFS = ['#dc2626', '#c81e1e', '#b91c1c', '#e11d48'];
const HOUSE_WALLS = ['#fef3c7', '#f8fafc', '#ffedd5', '#e0f2fe', '#fce7f3'];
const TOWER_WALLS = ['#cbd5e1', '#bae6fd', '#e2e8f0', '#ddd6fe', '#fed7aa'];
const TOWER_ACCENTS = ['#0284c7', '#4f46e5', '#0d9488', '#e11d48', '#d97706'];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function createInitialCityState(): CityState {
  const now = 1735689600000;
  const buildings: BuildingRecord[] = [
    {
      id: 'b_tower_1',
      plotId: 4,
      type: 'tower',
      name: 'Skyline Residency Tower',
      roofColor: '#0284c7',
      wallColor: '#e2e8f0',
      createdAt: now,
    },
    {
      id: 'b_house_1',
      plotId: 3,
      type: 'house',
      name: 'Rohan & Priya Villa',
      roofColor: '#dc2626',
      wallColor: '#fef3c7',
      createdAt: now + 1,
    },
    {
      id: 'b_house_2',
      plotId: 9,
      type: 'house',
      name: 'Meera Kutir',
      roofColor: '#b91c1c',
      wallColor: '#ffedd5',
      createdAt: now + 2,
    },
    {
      id: 'b_cabin_1',
      plotId: 1,
      type: 'cabin',
      name: 'Kabir Timber Cabin',
      roofColor: '#8c4e27',
      wallColor: '#b47b49',
      createdAt: now + 3,
    },
    {
      id: 'b_cabin_2',
      plotId: 8,
      type: 'cabin',
      name: 'Sana Chai Cottage',
      roofColor: '#9a5b32',
      wallColor: '#c08452',
      createdAt: now + 4,
    },
    {
      id: 'b_house_3',
      plotId: 12,
      type: 'house',
      name: 'Vikram Niwas',
      roofColor: '#c81e1e',
      wallColor: '#e0f2fe',
      createdAt: now + 5,
    },
  ];

  const citizens: CitizenRecord[] = [
    {
      id: 'c_1',
      username: '@Rohan',
      gender: 'Male',
      buildingId: 'b_house_1',
      flatNumber: 1,
      jobId: 'chaiwala',
      mateId: 'c_2',
      skinTone: SKIN_TONES[2],
      hairColor: HAIR_COLORS[0],
      createdAt: now + 10,
    },
    {
      id: 'c_2',
      username: '@Priya',
      gender: 'Female',
      buildingId: 'b_house_1',
      flatNumber: 1,
      jobId: 'doctor',
      mateId: 'c_1',
      skinTone: SKIN_TONES[1],
      hairColor: HAIR_COLORS[0],
      createdAt: now + 11,
    },
    {
      id: 'c_3',
      username: '@Arjun',
      gender: 'Male',
      buildingId: 'b_tower_1',
      flatNumber: 1,
      jobId: 'software_dev',
      mateId: null,
      skinTone: SKIN_TONES[2],
      hairColor: HAIR_COLORS[1],
      createdAt: now + 12,
    },
    {
      id: 'c_4',
      username: '@Ananya',
      gender: 'Female',
      buildingId: 'b_tower_1',
      flatNumber: 2,
      jobId: 'vlogger',
      mateId: null,
      skinTone: SKIN_TONES[0],
      hairColor: HAIR_COLORS[2],
      createdAt: now + 13,
    },
    {
      id: 'c_5',
      username: '@Meera',
      gender: 'Female',
      buildingId: 'b_house_2',
      flatNumber: 1,
      jobId: 'flower_seller',
      mateId: null,
      skinTone: SKIN_TONES[1],
      hairColor: HAIR_COLORS[0],
      createdAt: now + 14,
    },
    {
      id: 'c_6',
      username: '@Kabir',
      gender: 'Male',
      buildingId: 'b_cabin_1',
      flatNumber: 1,
      jobId: 'farmer',
      mateId: null,
      skinTone: SKIN_TONES[3],
      hairColor: HAIR_COLORS[0],
      createdAt: now + 15,
    },
    {
      id: 'c_7',
      username: '@Sana',
      gender: 'Female',
      buildingId: 'b_cabin_2',
      flatNumber: 1,
      jobId: 'bakery_owner',
      mateId: null,
      skinTone: SKIN_TONES[1],
      hairColor: HAIR_COLORS[2],
      createdAt: now + 16,
    },
    {
      id: 'c_8',
      username: '@Vikram',
      gender: 'Male',
      buildingId: 'b_house_3',
      flatNumber: 1,
      jobId: 'police',
      mateId: null,
      skinTone: SKIN_TONES[3],
      hairColor: HAIR_COLORS[1],
      createdAt: now + 17,
    },
  ];

  return {
    version: 1,
    buildings,
    citizens,
    isNight: false,
  };
}

export function getCityStats(state: CityState): CityStats {
  let cabins = 0;
  let redRoofHouses = 0;
  let towers = 0;
  for (const b of state.buildings) {
    if (b.type === 'cabin') cabins++;
    else if (b.type === 'house') redRoofHouses++;
    else if (b.type === 'tower') towers++;
  }
  const pairedCount = state.citizens.filter((c) => c.mateId !== null).length;
  return {
    houses: cabins + redRoofHouses,
    cabins,
    redRoofHouses,
    towers,
    population: state.citizens.length,
    occupiedPlots: state.buildings.length,
    totalPlots: CITY_PLOTS.length,
    pairedCouples: Math.floor(pairedCount / 2),
  };
}

export function getFreePlots(state: CityState): number[] {
  const used = new Set(state.buildings.map((b) => b.plotId));
  return CITY_PLOTS.filter((p) => !used.has(p.id)).map((p) => p.id);
}

export interface SpawnInput {
  username: string;
  gender: Gender;
  structureType: StructureType;
  plotId: number | 'auto' | string; // 'auto', plot number, or 'tower:<buildingId>'
  jobId?: string;
}

export interface SpawnResult {
  ok: true;
  state: CityState;
  citizen: CitizenRecord;
  building: BuildingRecord;
}

export interface SpawnError {
  ok: false;
  error: string;
}

export function spawnCitizenAndStructure(
  state: CityState,
  input: SpawnInput,
  now = Date.now()
): SpawnResult | SpawnError {
  const cleanName = input.username.trim();
  if (!cleanName) {
    return { ok: false, error: 'Please enter a username.' };
  }
  if (cleanName.length > 24) {
    return { ok: false, error: 'Username must be 24 characters or fewer.' };
  }

  const displayName = cleanName.startsWith('@') ? cleanName : `@${cleanName}`;
  const duplicate = state.citizens.some(
    (c) => c.username.toLowerCase() === displayName.toLowerCase()
  );
  if (duplicate) {
    return { ok: false, error: `Citizen ${displayName} already lives in the city.` };
  }

  const h = hashString(displayName + now.toString());
  const chosenJobId = input.jobId && JOBS.some((j) => j.id === input.jobId)
    ? input.jobId
    : JOBS[h % JOBS.length].id;

  let targetBuilding: BuildingRecord | null = null;
  const nextBuildings = [...state.buildings];
  let flatNumber = 1;

  // Handle adding a flat directly into an existing tower
  if (typeof input.plotId === 'string' && input.plotId.startsWith('tower:')) {
    const existingId = input.plotId.slice('tower:'.length);
    const found = state.buildings.find((b) => b.id === existingId && b.type === 'tower');
    if (!found) {
      return { ok: false, error: 'Selected High-Rise Tower was not found.' };
    }
    targetBuilding = found;
    const currentFlats = state.citizens.filter((c) => c.buildingId === found.id).length;
    flatNumber = currentFlats + 1;
  } else {
    // Check if auto-assigning a tower flat when an existing tower has space (< 8 flats)
    const freePlots = getFreePlots(state);
    let chosenPlotId: number | null = null;

    if (input.plotId === 'auto') {
      if (input.structureType === 'tower') {
        // Fill existing tower up to 6 flats before starting a new tower if plots are getting full,
        // or if all plots are full definitely add to existing tower.
        const existingTowerWithRoom = state.buildings.find((b) => {
          if (b.type !== 'tower') return false;
          const residents = state.citizens.filter((c) => c.buildingId === b.id).length;
          return residents < 6;
        });
        if (existingTowerWithRoom && (freePlots.length === 0 || state.buildings.filter((b) => b.type === 'tower').length >= 3)) {
          targetBuilding = existingTowerWithRoom;
          flatNumber = state.citizens.filter((c) => c.buildingId === existingTowerWithRoom.id).length + 1;
        } else if (freePlots.length > 0) {
          chosenPlotId = freePlots[0];
        } else if (existingTowerWithRoom) {
          targetBuilding = existingTowerWithRoom;
          flatNumber = state.citizens.filter((c) => c.buildingId === existingTowerWithRoom.id).length + 1;
        } else {
          // Any tower even with >6 flats
          const anyTower = state.buildings.find((b) => b.type === 'tower');
          if (anyTower) {
            targetBuilding = anyTower;
            flatNumber = state.citizens.filter((c) => c.buildingId === anyTower.id).length + 1;
          }
        }
      } else if (freePlots.length > 0) {
        chosenPlotId = freePlots[0];
      }
    } else {
      const numericPlot = Number(input.plotId);
      if (!PLOT_MAP[numericPlot]) {
        return { ok: false, error: 'Selected plot does not exist.' };
      }
      const existingOnPlot = state.buildings.find((b) => b.plotId === numericPlot);
      if (existingOnPlot) {
        if (existingOnPlot.type === 'tower' && input.structureType === 'tower') {
          targetBuilding = existingOnPlot;
          flatNumber = state.citizens.filter((c) => c.buildingId === existingOnPlot.id).length + 1;
        } else {
          return {
            ok: false,
            error: `Plot #${numericPlot} is already occupied by ${existingOnPlot.name}.`,
          };
        }
      } else {
        chosenPlotId = numericPlot;
      }
    }

    if (!targetBuilding) {
      if (chosenPlotId === null) {
        return {
          ok: false,
          error: 'All 24 plots are occupied! Choose High-Rise Tower Flat to move into an existing tower.',
        };
      }
      const buildingId = `b_${now}_${h % 10000}`;
      const baseLabel = cleanName.replace(/^@/, '');
      const name =
        input.structureType === 'cabin'
          ? `${baseLabel}'s Cabin`
          : input.structureType === 'house'
            ? `${baseLabel}'s House`
            : `${baseLabel} Heights Tower`;

      const roofColor =
        input.structureType === 'cabin'
          ? CABIN_ROOFS[h % CABIN_ROOFS.length]
          : input.structureType === 'house'
            ? HOUSE_ROOFS[h % HOUSE_ROOFS.length]
            : TOWER_ACCENTS[h % TOWER_ACCENTS.length];

      const wallColor =
        input.structureType === 'cabin'
          ? '#b87d4b'
          : input.structureType === 'house'
            ? HOUSE_WALLS[h % HOUSE_WALLS.length]
            : TOWER_WALLS[h % TOWER_WALLS.length];

      targetBuilding = {
        id: buildingId,
        plotId: chosenPlotId,
        type: input.structureType,
        name,
        roofColor,
        wallColor,
        createdAt: now,
      };
      nextBuildings.push(targetBuilding);
    }
  }

  const citizen: CitizenRecord = {
    id: `c_${now}_${h % 10000}`,
    username: displayName,
    gender: input.gender,
    buildingId: targetBuilding.id,
    flatNumber,
    jobId: chosenJobId,
    mateId: null,
    skinTone: SKIN_TONES[h % SKIN_TONES.length],
    hairColor: HAIR_COLORS[(h >> 3) % HAIR_COLORS.length],
    createdAt: now,
  };

  return {
    ok: true,
    state: {
      ...state,
      buildings: nextBuildings,
      citizens: [...state.citizens, citizen],
    },
    citizen,
    building: targetBuilding,
  };
}

export function assignJobToCitizen(
  state: CityState,
  citizenId: string,
  jobId: string
): CityState {
  const validJob = getJobById(jobId);
  return {
    ...state,
    citizens: state.citizens.map((c) =>
      c.id === citizenId ? { ...c, jobId: validJob.id } : c
    ),
  };
}

export function pairCitizensAsMates(
  state: CityState,
  citizenAId: string,
  citizenBId: string
): { ok: true; state: CityState } | { ok: false; error: string } {
  if (!citizenAId || !citizenBId) {
    return { ok: false, error: 'Select two citizens to pair as mates.' };
  }
  if (citizenAId === citizenBId) {
    return { ok: false, error: 'A citizen cannot be paired with themselves.' };
  }
  const citA = state.citizens.find((c) => c.id === citizenAId);
  const citB = state.citizens.find((c) => c.id === citizenBId);
  if (!citA || !citB) {
    return { ok: false, error: 'Selected citizens not found.' };
  }

  // Unlink any previous mates of A or B cleanly, and move B to share A's home!
  const sharedBuildingId = citA.buildingId;
  const sharedFlatNumber = citA.flatNumber;

  const updatedCitizens = state.citizens.map((c) => {
    if (c.id === citA.id) {
      return { ...c, mateId: citB.id };
    }
    if (c.id === citB.id) {
      return {
        ...c,
        mateId: citA.id,
        buildingId: sharedBuildingId,
        flatNumber: sharedFlatNumber,
      };
    }
    if (c.mateId === citA.id || c.mateId === citB.id) {
      return { ...c, mateId: null };
    }
    return c;
  });

  return {
    ok: true,
    state: {
      ...state,
      citizens: updatedCitizens,
    },
  };
}

export function unpairCitizen(state: CityState, citizenId: string): CityState {
  const target = state.citizens.find((c) => c.id === citizenId);
  if (!target || !target.mateId) return state;
  const oldMateId = target.mateId;
  return {
    ...state,
    citizens: state.citizens.map((c) =>
      c.id === citizenId || c.id === oldMateId ? { ...c, mateId: null } : c
    ),
  };
}

export function searchJobs(query: string, category?: string): JobDefinition[] {
  const q = query.trim().toLowerCase();
  return JOBS.filter((j) => {
    if (category && category !== 'All' && j.category !== category) return false;
    if (!q) return true;
    return (
      j.title.toLowerCase().includes(q) ||
      j.category.toLowerCase().includes(q) ||
      j.id.toLowerCase().includes(q)
    );
  });
}

export function serializeCityState(state: CityState): string {
  return JSON.stringify(state, null, 2);
}

export function parseCityState(raw: string): { ok: true; state: CityState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid JSON format.' };
    }
    if (!Array.isArray(parsed.buildings) || !Array.isArray(parsed.citizens)) {
      return { ok: false, error: 'JSON is missing buildings or citizens arrays.' };
    }
    const validBuildingIds = new Set<string>();
    const buildings: BuildingRecord[] = [];
    for (const b of parsed.buildings) {
      if (
        b &&
        typeof b.id === 'string' &&
        typeof b.plotId === 'number' &&
        PLOT_MAP[b.plotId] &&
        (b.type === 'cabin' || b.type === 'house' || b.type === 'tower')
      ) {
        validBuildingIds.add(b.id);
        buildings.push({
          id: b.id,
          plotId: b.plotId,
          type: b.type,
          name: typeof b.name === 'string' ? b.name : `Plot #${b.plotId}`,
          roofColor: typeof b.roofColor === 'string' ? b.roofColor : '#dc2626',
          wallColor: typeof b.wallColor === 'string' ? b.wallColor : '#fef3c7',
          createdAt: typeof b.createdAt === 'number' ? b.createdAt : Date.now(),
        });
      }
    }
    const citizens: CitizenRecord[] = [];
    for (const c of parsed.citizens) {
      if (
        c &&
        typeof c.id === 'string' &&
        typeof c.username === 'string' &&
        typeof c.buildingId === 'string' &&
        validBuildingIds.has(c.buildingId)
      ) {
        citizens.push({
          id: c.id,
          username: c.username,
          gender: c.gender === 'Female' ? 'Female' : 'Male',
          buildingId: c.buildingId,
          flatNumber: typeof c.flatNumber === 'number' ? c.flatNumber : 1,
          jobId: getJobById(typeof c.jobId === 'string' ? c.jobId : 'chaiwala').id,
          mateId: typeof c.mateId === 'string' ? c.mateId : null,
          skinTone: typeof c.skinTone === 'string' ? c.skinTone : SKIN_TONES[1],
          hairColor: typeof c.hairColor === 'string' ? c.hairColor : HAIR_COLORS[0],
          createdAt: typeof c.createdAt === 'number' ? c.createdAt : Date.now(),
        });
      }
    }
    return {
      ok: true,
      state: {
        version: 1,
        buildings,
        citizens,
        isNight: Boolean(parsed.isNight),
      },
    };
  } catch {
    return { ok: false, error: 'Could not parse JSON file.' };
  }
}

export function loadCityStateFromStorage(): CityState {
  if (typeof window === 'undefined') return createInitialCityState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialCityState();
    const res = parseCityState(raw);
    if (res.ok && res.state.buildings.length > 0) {
      return res.state;
    }
  } catch {
    // ignore storage errors
  }
  return createInitialCityState();
}

export function saveCityStateToStorage(state: CityState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}
