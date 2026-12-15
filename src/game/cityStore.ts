import { JOBS, getJobById } from '../data/jobs';
import { CITY_PLOTS, PLOT_MAP } from './cityLayout';
import {
  BrainDestination,
  BrainMood,
  BuildingRecord,
  CitizenBrainState,
  CitizenRecord,
  CityState,
  CityStats,
  CremationRecord,
  DeathCause,
  Gender,
  JobDefinition,
  NewsBroadcast,
  StructureType,
  WeatherMode,
} from './types';

export const STORAGE_KEY = 'live_city_build_state_v3';

export const DEATH_CAUSES: DeathCause[] = [
  'Sudden Heart Attack',
  'Hit by Speeding Car',
  'Hit by Auto-Rickshaw',
  'High-Voltage Electric Shock',
  'Choked on Spicy Street Chaat',
  'Underworld Ambush',
  'Fell from Terrace Balcony',
  'Severe Heatstroke',
  'Snake Bite in Central Park',
];

export const ILLNESS_OPTIONS = [
  'Healthy',
  'Mild Viral Fever',
  'High Blood Pressure',
  'Seasonal Flu',
  'Migraine',
  'Mild Asthma',
  'Type-2 Diabetes',
  'Sprained Ankle',
  'Vitamin D Deficiency',
] as const;

const PERSONALITY_TRAITS = [
  'Warm, ambitious, loves chai and city gossip',
  'Disciplined, observant, deeply loyal to duty',
  'Street-smart, restless, always plotting the next big move',
  'Kind-hearted, calm under pressure, helps neighbors first',
  'Creative, witty, dreams of going viral on LCB 24x7',
  'Sharp-minded, cautious with money, watches the bank rates',
  'Cheerful, social butterfly, loves Central Park evenings',
  'Visionary leader, proud of the city skyline and community',
];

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

function makeAccountNumber(seed: number): string {
  const num = 100000 + (seed % 899999);
  return `LCB-${num}`;
}

export function createDefaultBrain(
  seedKey: string,
  job: JobDefinition,
  overrides?: Partial<CitizenBrainState>
): CitizenBrainState {
  const h = hashString(seedKey + job.id);
  const defaultMood: BrainMood = job.isEvil
    ? 'Mischievous'
    : job.category === 'Police & Law Force'
      ? 'Alert'
      : 'Happy';
  return {
    personality: PERSONALITY_TRAITS[h % PERSONALITY_TRAITS.length],
    mood: defaultMood,
    thought: job.isEvil
      ? `Keeping an eye on Live City Central Bank vault...`
      : `Ready for another lively day as ${job.title}!`,
    activity: `Working as ${job.title}`,
    destination: job.category === 'Police & Law Force' ? 'police_station' : 'work',
    memories: [`Started life in Live City as ${job.title}.`],
    chatHistory: [],
    lastThoughtAt: null,
    ...overrides,
  };
}

export function pushNews(
  feed: NewsBroadcast[],
  headline: string,
  category: NewsBroadcast['category'],
  now = Date.now()
): NewsBroadcast[] {
  const entry: NewsBroadcast = {
    id: `n_${now}_${Math.floor(Math.random() * 10000)}`,
    headline,
    category,
    timestamp: now,
  };
  return [entry, ...feed].slice(0, 32);
}

export function formatRupees(amount: number): string {
  return `₹${Math.max(0, Math.round(amount)).toLocaleString('en-IN')}`;
}

export function createInitialCityState(): CityState {
  const now = 1735689600000;
  const buildings: BuildingRecord[] = [
    {
      id: 'b_mansion_vip',
      plotId: 21,
      type: 'mansion',
      name: 'Tiwari Grand Mansion',
      roofColor: '#ca8a04',
      wallColor: '#fffbeb',
      createdAt: now,
    },
    {
      id: 'b_tower_1',
      plotId: 4,
      type: 'tower',
      name: 'Skyline Residency Tower',
      roofColor: '#0284c7',
      wallColor: '#e2e8f0',
      createdAt: now + 1,
    },
    {
      id: 'b_house_1',
      plotId: 3,
      type: 'house',
      name: 'Rohan & Priya Villa',
      roofColor: '#dc2626',
      wallColor: '#fef3c7',
      createdAt: now + 2,
    },
    {
      id: 'b_house_2',
      plotId: 9,
      type: 'house',
      name: 'Meera Kutir',
      roofColor: '#b91c1c',
      wallColor: '#ffedd5',
      createdAt: now + 3,
    },
    {
      id: 'b_cabin_1',
      plotId: 1,
      type: 'cabin',
      name: 'Kabir Timber Cabin',
      roofColor: '#8c4e27',
      wallColor: '#b47b49',
      createdAt: now + 4,
    },
    {
      id: 'b_cabin_2',
      plotId: 8,
      type: 'cabin',
      name: 'Sana Bakery Cottage',
      roofColor: '#9a5b32',
      wallColor: '#c08452',
      createdAt: now + 5,
    },
    {
      id: 'b_house_3',
      plotId: 12,
      type: 'house',
      name: 'Inspector Vikram Quarters',
      roofColor: '#c81e1e',
      wallColor: '#e0f2fe',
      createdAt: now + 6,
    },
  ];

  const citizens: CitizenRecord[] = [
    {
      id: 'c_pankaj_vip',
      username: '@pankaj_tiwari.0',
      displayName: 'Pankaj Tiwari',
      gender: 'Male',
      buildingId: 'b_mansion_vip',
      flatNumber: 1,
      jobId: 'city_founder',
      mateId: null,
      skinTone: SKIN_TONES[2],
      hairColor: HAIR_COLORS[0],
      createdAt: now + 5,
      hasBankAccount: true,
      accountNumber: 'LCB-000001',
      bankBalance: 25000000,
      illness: 'Healthy',
      isDead: false,
      causeOfDeath: null,
      diedAt: null,
      isCremated: false,
      crematedAt: null,
      isVip: true,
      brain: createDefaultBrain('c_pankaj_vip', getJobById('city_founder'), {
        personality: 'Charismatic founder & visionary tycoon who built Live City from scratch',
        mood: 'Excited',
        thought: 'Watching Live City grow from Tiwari Grand Mansion feels incredible!',
        destination: 'mansion',
        memories: ['Inaugurated Tiwari Grand Mansion at VIP Estate #21.'],
      }),
    },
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
      hasBankAccount: true,
      accountNumber: 'LCB-102481',
      bankBalance: 64500,
      illness: 'Healthy',
      isDead: false,
      causeOfDeath: null,
      diedAt: null,
      isCremated: false,
      crematedAt: null,
      brain: createDefaultBrain('c_1', getJobById('chaiwala'), {
        personality: 'Cheerful master chaiwala who knows every secret in the market',
        thought: 'Fresh adrak-elaichi chai is boiling—rush hour customers coming!',
        memories: ['Paired happily with Dr. @Priya at Rohan & Priya Villa.'],
      }),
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
      hasBankAccount: true,
      accountNumber: 'LCB-102482',
      bankBalance: 420000,
      illness: 'Healthy',
      isDead: false,
      causeOfDeath: null,
      diedAt: null,
      isCremated: false,
      crematedAt: null,
      brain: createDefaultBrain('c_2', getJobById('doctor'), {
        personality: 'Compassionate MBBS doctor dedicated to keeping every resident healthy',
        mood: 'Focused',
        thought: 'Checking on Constable Kabir’s viral fever at City General Hospital.',
        destination: 'hospital',
        memories: ['Joined City General Hospital medical board.'],
      }),
    },
    {
      id: 'c_3',
      username: '@Arjun',
      gender: 'Male',
      buildingId: 'b_tower_1',
      flatNumber: 1,
      jobId: 'bank_robber',
      mateId: null,
      skinTone: SKIN_TONES[2],
      hairColor: HAIR_COLORS[1],
      createdAt: now + 12,
      hasBankAccount: false,
      accountNumber: 'LCB-104910',
      bankBalance: 185000,
      illness: 'High Blood Pressure',
      isDead: false,
      causeOfDeath: null,
      diedAt: null,
      isCremated: false,
      crematedAt: null,
      brain: createDefaultBrain('c_3', getJobById('bank_robber'), {
        personality: 'Sly underworld mastermind always dodging Inspector Vikram',
        mood: 'Mischievous',
        thought: 'Inspector Vikram is patrolling near the bank... time to stay low!',
        destination: 'bank',
        memories: ['Scouted Live City Central Bank vault entrance.'],
      }),
    },
    {
      id: 'c_4',
      username: '@Ananya',
      gender: 'Female',
      buildingId: 'b_tower_1',
      flatNumber: 2,
      jobId: 'news_anchor',
      mateId: null,
      skinTone: SKIN_TONES[0],
      hairColor: HAIR_COLORS[2],
      createdAt: now + 13,
      hasBankAccount: true,
      accountNumber: 'LCB-105221',
      bankBalance: 310000,
      illness: 'Healthy',
      isDead: false,
      causeOfDeath: null,
      diedAt: null,
      isCremated: false,
      crematedAt: null,
      brain: createDefaultBrain('c_4', getJobById('news_anchor'), {
        personality: 'Energetic prime-time anchor chasing breaking stories for LCB 24x7',
        mood: 'Excited',
        thought: 'Going live from LCB 24x7 Media House with city headlines!',
        destination: 'media_house',
        memories: ['Anchored the opening broadcast of LCB 24x7 Media House.'],
      }),
    },
    {
      id: 'c_5',
      username: '@Meera',
      gender: 'Female',
      buildingId: 'b_house_2',
      flatNumber: 1,
      jobId: 'nurse',
      mateId: null,
      skinTone: SKIN_TONES[1],
      hairColor: HAIR_COLORS[0],
      createdAt: now + 14,
      hasBankAccount: true,
      accountNumber: 'LCB-106332',
      bankBalance: 128000,
      illness: 'Healthy',
      isDead: false,
      causeOfDeath: null,
      diedAt: null,
      isCremated: false,
      crematedAt: null,
      brain: createDefaultBrain('c_5', getJobById('nurse'), {
        personality: 'Warm, tireless hospital nurse who keeps emergency ambulance stocked',
        mood: 'Grateful',
        thought: 'Ambulance is fueled and ready at Hospital bay.',
        destination: 'hospital',
        memories: ['Prepared the City General Hospital Emergency Ward.'],
      }),
    },
    {
      id: 'c_6',
      username: '@Kabir',
      gender: 'Male',
      buildingId: 'b_cabin_1',
      flatNumber: 1,
      jobId: 'constable',
      mateId: null,
      skinTone: SKIN_TONES[3],
      hairColor: HAIR_COLORS[0],
      createdAt: now + 15,
      hasBankAccount: true,
      accountNumber: 'LCB-107119',
      bankBalance: 89000,
      illness: 'Mild Viral Fever',
      isDead: false,
      causeOfDeath: null,
      diedAt: null,
      isCremated: false,
      crematedAt: null,
      brain: createDefaultBrain('c_6', getJobById('constable'), {
        personality: 'Brave young police constable aiming for promotion to Head Constable',
        mood: 'Alert',
        thought: 'Even with mild fever, I am keeping the traffic intersection safe.',
        destination: 'police_station',
        memories: ['Reported for patrol duty under Inspector @Vikram.'],
      }),
    },
    {
      id: 'c_7',
      username: '@Sana',
      gender: 'Female',
      buildingId: 'b_cabin_2',
      flatNumber: 1,
      jobId: 'bank_manager',
      mateId: null,
      skinTone: SKIN_TONES[1],
      hairColor: HAIR_COLORS[2],
      createdAt: now + 16,
      hasBankAccount: true,
      accountNumber: 'LCB-108445',
      bankBalance: 540000,
      illness: 'Healthy',
      isDead: false,
      causeOfDeath: null,
      diedAt: null,
      isCremated: false,
      crematedAt: null,
      brain: createDefaultBrain('c_7', getJobById('bank_manager'), {
        personality: 'Sharp financial strategist guarding the Live City Central Bank vault',
        mood: 'Focused',
        thought: 'Vault deposits crossed ₹2.68 Crore today—security locks triple-checked!',
        destination: 'bank',
        memories: ['Opened VIP Vault Account LCB-000001 for Pankaj Tiwari.'],
      }),
    },
    {
      id: 'c_8',
      username: '@Vikram',
      gender: 'Male',
      buildingId: 'b_house_3',
      flatNumber: 1,
      jobId: 'inspector_sho',
      mateId: null,
      skinTone: SKIN_TONES[3],
      hairColor: HAIR_COLORS[1],
      createdAt: now + 17,
      hasBankAccount: true,
      accountNumber: 'LCB-109772',
      bankBalance: 275000,
      illness: 'Healthy',
      isDead: false,
      causeOfDeath: null,
      diedAt: null,
      isCremated: false,
      crematedAt: null,
      brain: createDefaultBrain('c_8', getJobById('inspector_sho'), {
        personality: 'No-nonsense Police Station SHO keeping underworld suspects in check',
        mood: 'Alert',
        thought: 'Keeping close surveillance on @Arjun near Central Bank.',
        destination: 'police_station',
        memories: ['Took command of City Police Station HQ.'],
      }),
    },
  ];

  const newsFeed: NewsBroadcast[] = [
    {
      id: 'n_init_1',
      headline: 'VIP UPDATE: Pankaj Tiwari (@pankaj_tiwari.0) inaugurated Tiwari Grand Mansion!',
      category: 'VIP',
      timestamp: now + 50,
    },
    {
      id: 'n_init_2',
      headline: 'AI MINDS ONLINE: Every resident now has an individual Gemini AI Brain!',
      category: 'AI',
      timestamp: now + 45,
    },
    {
      id: 'n_init_3',
      headline: 'CRIME ALERT: Police Inspector @Vikram & Constable @Kabir tracking Bank Robber @Arjun.',
      category: 'CRIME',
      timestamp: now + 40,
    },
    {
      id: 'n_init_4',
      headline: 'SHANTI DHAM: Riverside Moksha Ghat & 24/7 Emergency Ambulance service active.',
      category: 'CITY',
      timestamp: now + 30,
    },
  ];

  return {
    version: 3,
    buildings,
    citizens,
    isNight: false,
    weather: 'clear',
    newsFeed,
    cremationLog: [],
    aiBrainEvents: 0,
    healsCount: 0,
    festivalCount: 0,
  };
}

export function getCityStats(state: CityState): CityStats {
  let cabins = 0;
  let redRoofHouses = 0;
  let towers = 0;
  let mansions = 0;
  for (const b of state.buildings) {
    if (b.type === 'cabin') cabins++;
    else if (b.type === 'house') redRoofHouses++;
    else if (b.type === 'tower') towers++;
    else if (b.type === 'mansion') mansions++;
  }
  const pairedCount = state.citizens.filter((c) => c.mateId !== null && !c.isDead).length;
  const aliveCount = state.citizens.filter((c) => !c.isDead).length;
  const deadCount = state.citizens.length - aliveCount;
  const crematedCount = state.citizens.filter((c) => c.isDead && c.isCremated).length;
  const awaitingAmbulanceCount = state.citizens.filter((c) => c.isDead && !c.isCremated).length;
  const accountHolders = state.citizens.filter((c) => c.hasBankAccount);
  const totalBankDeposits = accountHolders.reduce((sum, c) => sum + c.bankBalance, 0);

  return {
    houses: cabins + redRoofHouses + mansions,
    cabins,
    redRoofHouses,
    towers,
    mansions,
    population: aliveCount,
    aliveCount,
    deadCount,
    crematedCount,
    awaitingAmbulanceCount,
    occupiedPlots: state.buildings.length,
    totalPlots: CITY_PLOTS.length,
    pairedCouples: Math.floor(pairedCount / 2),
    totalBankDeposits,
    bankAccountHolders: accountHolders.length,
    aiBrainEvents: state.aiBrainEvents,
  };
}

export function getFreePlots(state: CityState): number[] {
  const used = new Set(state.buildings.map((b) => b.plotId));
  return CITY_PLOTS.filter((p) => !used.has(p.id) && p.zone !== 'Estate').map((p) => p.id);
}

export interface SpawnInput {
  username: string;
  gender: Gender;
  structureType: Exclude<StructureType, 'mansion'>;
  plotId: number | 'auto' | string;
  jobId?: string;
  initialDeposit?: number;
  illness?: string;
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
  if (cleanName.length > 26) {
    return { ok: false, error: 'Username must be 26 characters or fewer.' };
  }

  const displayName = cleanName.startsWith('@') ? cleanName : `@${cleanName}`;
  const duplicate = state.citizens.some(
    (c) => c.username.toLowerCase() === displayName.toLowerCase()
  );
  if (duplicate) {
    return { ok: false, error: `Citizen ${displayName} already lives in the city.` };
  }

  const h = hashString(displayName + now.toString());
  const chosenJobId =
    input.jobId && JOBS.some((j) => j.id === input.jobId)
      ? input.jobId
      : JOBS[h % JOBS.length].id;
  const job = getJobById(chosenJobId);

  let targetBuilding: BuildingRecord | null = null;
  const nextBuildings = [...state.buildings];
  let flatNumber = 1;

  if (typeof input.plotId === 'string' && input.plotId.startsWith('tower:')) {
    const existingId = input.plotId.slice('tower:'.length);
    const found = state.buildings.find((b) => b.id === existingId && b.type === 'tower');
    if (!found) {
      return { ok: false, error: 'Selected High-Rise Tower was not found.' };
    }
    targetBuilding = found;
    flatNumber = state.citizens.filter((c) => c.buildingId === found.id).length + 1;
  } else {
    const freePlots = getFreePlots(state);
    let chosenPlotId: number | null = null;

    if (input.plotId === 'auto') {
      if (input.structureType === 'tower') {
        const existingTowerWithRoom = state.buildings.find((b) => {
          if (b.type !== 'tower') return false;
          const residents = state.citizens.filter((c) => c.buildingId === b.id).length;
          return residents < 6;
        });
        if (
          existingTowerWithRoom &&
          (freePlots.length === 0 ||
            state.buildings.filter((b) => b.type === 'tower').length >= 3)
        ) {
          targetBuilding = existingTowerWithRoom;
          flatNumber =
            state.citizens.filter((c) => c.buildingId === existingTowerWithRoom.id).length + 1;
        } else if (freePlots.length > 0) {
          chosenPlotId = freePlots[0];
        } else {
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
          flatNumber =
            state.citizens.filter((c) => c.buildingId === existingOnPlot.id).length + 1;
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
          error:
            'All city plots are occupied! Choose High-Rise Tower Flat to move into an existing tower.',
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

  const defaultDeposit =
    typeof input.initialDeposit === 'number' && !Number.isNaN(input.initialDeposit)
      ? Math.max(0, input.initialDeposit)
      : 15000 + (h % 90) * 1000;

  const citizenId = `c_${now}_${h % 10000}`;
  const citizen: CitizenRecord = {
    id: citizenId,
    username: displayName,
    gender: input.gender,
    buildingId: targetBuilding.id,
    flatNumber,
    jobId: chosenJobId,
    mateId: null,
    skinTone: SKIN_TONES[h % SKIN_TONES.length],
    hairColor: HAIR_COLORS[(h >> 3) % HAIR_COLORS.length],
    createdAt: now,
    hasBankAccount: !job.isEvil,
    accountNumber: makeAccountNumber(h),
    bankBalance: defaultDeposit,
    illness: input.illness || 'Healthy',
    isDead: false,
    causeOfDeath: null,
    diedAt: null,
    isCremated: false,
    crematedAt: null,
    brain: createDefaultBrain(citizenId + displayName, job),
  };

  const headline = job.isEvil
    ? `CRIME WATCH: ${citizen.username} entered the city as a ${job.title}!`
    : `NEW RESIDENT: ${citizen.username} (${job.title}) moved into ${targetBuilding.name}!`;

  return {
    ok: true,
    state: {
      ...state,
      buildings: nextBuildings,
      citizens: [...state.citizens, citizen],
      newsFeed: pushNews(state.newsFeed, headline, job.isEvil ? 'CRIME' : 'CITY', now),
    },
    citizen,
    building: targetBuilding,
  };
}

export function assignJobToCitizen(
  state: CityState,
  citizenId: string,
  jobId: string,
  now = Date.now()
): CityState {
  const validJob = getJobById(jobId);
  const target = state.citizens.find((c) => c.id === citizenId);
  if (!target) return state;

  const headline = validJob.isEvil
    ? `UNDERWORLD ALERT: ${target.username} joined the underworld as ${validJob.title}!`
    : `CAREER NEWS: ${target.username} is now working as ${validJob.title}.`;

  return {
    ...state,
    citizens: state.citizens.map((c) =>
      c.id === citizenId
        ? {
            ...c,
            jobId: validJob.id,
            brain: {
              ...c.brain,
              memories: [`Switched career to ${validJob.title}.`, ...c.brain.memories].slice(0, 6),
            },
          }
        : c
    ),
    newsFeed: pushNews(state.newsFeed, headline, validJob.isEvil ? 'CRIME' : 'CITY', now),
  };
}

export function killCitizen(
  state: CityState,
  citizenId: string,
  chosenCause?: DeathCause,
  now = Date.now()
): { state: CityState; cause: DeathCause; citizenName: string } | null {
  const target = state.citizens.find((c) => c.id === citizenId);
  if (!target || target.isDead) return null;

  const cause =
    chosenCause ?? DEATH_CAUSES[hashString(target.id + now.toString()) % DEATH_CAUSES.length];
  const label = target.displayName ? `${target.displayName} (${target.username})` : target.username;
  const headline = `BREAKING TRAGEDY: ${label} passed away due to ${cause}! Emergency Ambulance dispatched.`;

  return {
    cause,
    citizenName: label,
    state: {
      ...state,
      citizens: state.citizens.map((c) =>
        c.id === citizenId
          ? {
              ...c,
              isDead: true,
              causeOfDeath: cause,
              diedAt: now,
              isCremated: false,
              crematedAt: null,
            }
          : c
      ),
      newsFeed: pushNews(state.newsFeed, headline, 'BREAKING', now),
    },
  };
}

export function markCitizenCremated(
  state: CityState,
  citizenId: string,
  now = Date.now()
): CityState {
  const target = state.citizens.find((c) => c.id === citizenId);
  if (!target || !target.isDead || target.isCremated) return state;

  const label = target.displayName ? `${target.displayName} (${target.username})` : target.username;
  const cause: DeathCause = target.causeOfDeath ?? 'Sudden Heart Attack';
  const record: CremationRecord = {
    id: `crm_${now}_${hashString(citizenId) % 9999}`,
    citizenId: target.id,
    username: target.username,
    displayName: target.displayName,
    causeOfDeath: cause,
    crematedAt: now,
  };
  const headline = `SHANTI DHAM: Ambulance brought ${label} to Moksha Ghat — sacred cremation completed.`;

  return {
    ...state,
    citizens: state.citizens.map((c) =>
      c.id === citizenId ? { ...c, isCremated: true, crematedAt: now } : c
    ),
    cremationLog: [record, ...state.cremationLog].slice(0, 40),
    newsFeed: pushNews(state.newsFeed, headline, 'CITY', now),
  };
}

export function reviveCitizen(
  state: CityState,
  citizenId: string,
  now = Date.now()
): CityState {
  const target = state.citizens.find((c) => c.id === citizenId);
  if (!target || !target.isDead) return state;

  const headline = target.isCremated
    ? `DIVINE RETURN: ${target.username} returned to Live City in full health!`
    : `MIRACLE AT HOSPITAL: Doctors revived ${target.username} at City General Hospital!`;

  return {
    ...state,
    healsCount: state.healsCount + 1,
    citizens: state.citizens.map((c) =>
      c.id === citizenId
        ? {
            ...c,
            isDead: false,
            causeOfDeath: null,
            diedAt: null,
            isCremated: false,
            crematedAt: null,
            illness: 'Healthy',
            brain: {
              ...c.brain,
              mood: 'Grateful',
              thought: 'Grateful for a second chance at life in Live City!',
              memories: ['Revived at City General Hospital.', ...c.brain.memories].slice(0, 6),
            },
          }
        : c
    ),
    newsFeed: pushNews(state.newsFeed, headline, 'CITY', now),
  };
}

export function applyCitizenBrainThought(
  state: CityState,
  citizenId: string,
  decision: {
    thought: string;
    mood: BrainMood;
    activity: string;
    destination: BrainDestination;
    memory: string;
  },
  now = Date.now()
): CityState {
  const target = state.citizens.find((c) => c.id === citizenId);
  if (!target || target.isDead) return state;

  const headline = `AI BRAIN (${target.username}): "${decision.thought.slice(0, 96)}"`;

  return {
    ...state,
    aiBrainEvents: state.aiBrainEvents + 1,
    citizens: state.citizens.map((c) =>
      c.id === citizenId
        ? {
            ...c,
            brain: {
              ...c.brain,
              mood: decision.mood,
              thought: decision.thought,
              activity: decision.activity,
              destination: decision.destination,
              memories: [decision.memory, ...c.brain.memories].slice(0, 6),
              lastThoughtAt: now,
            },
          }
        : c
    ),
    newsFeed: pushNews(state.newsFeed, headline, 'AI', now),
  };
}

export function applyCitizenBrainChat(
  state: CityState,
  citizenId: string,
  userMessage: string,
  result: {
    reply: string;
    mood: BrainMood;
    activity: string;
    destination: BrainDestination;
    memory: string;
  },
  now = Date.now()
): CityState {
  const target = state.citizens.find((c) => c.id === citizenId);
  if (!target || target.isDead) return state;

  return {
    ...state,
    aiBrainEvents: state.aiBrainEvents + 1,
    citizens: state.citizens.map((c) =>
      c.id === citizenId
        ? {
            ...c,
            brain: {
              ...c.brain,
              mood: result.mood,
              thought: result.reply,
              activity: result.activity,
              destination: result.destination,
              memories: [result.memory, ...c.brain.memories].slice(0, 6),
              chatHistory: [
                ...c.brain.chatHistory,
                { role: 'mayor' as const, text: userMessage, timestamp: now },
                { role: 'citizen' as const, text: result.reply, timestamp: now + 1 },
              ].slice(-12),
              lastThoughtAt: now,
            },
          }
        : c
    ),
  };
}

export function openBankAccount(
  state: CityState,
  citizenId: string,
  initialBonus = 10000,
  now = Date.now()
): CityState {
  const target = state.citizens.find((c) => c.id === citizenId);
  if (!target || target.hasBankAccount) return state;
  const headline = `CITY BANK: ${target.username} opened Bank Account #${target.accountNumber}!`;
  return {
    ...state,
    citizens: state.citizens.map((c) =>
      c.id === citizenId
        ? { ...c, hasBankAccount: true, bankBalance: Math.max(c.bankBalance, initialBonus) }
        : c
    ),
    newsFeed: pushNews(state.newsFeed, headline, 'BANK', now),
  };
}

export function updateBankBalance(
  state: CityState,
  citizenId: string,
  delta: number,
  now = Date.now()
): CityState {
  const target = state.citizens.find((c) => c.id === citizenId);
  if (!target) return state;
  const nextBal = Math.max(0, target.bankBalance + delta);
  const action = delta >= 0 ? `deposited ${formatRupees(delta)}` : `withdrew ${formatRupees(-delta)}`;
  const headline = `BANK LEDGER: ${target.username} ${action} (Bal: ${formatRupees(nextBal)}).`;
  return {
    ...state,
    citizens: state.citizens.map((c) =>
      c.id === citizenId
        ? { ...c, hasBankAccount: true, bankBalance: nextBal }
        : c
    ),
    newsFeed: pushNews(state.newsFeed, headline, 'BANK', now),
  };
}

export function distributeCityBonus(
  state: CityState,
  amountPerCitizen = 50000,
  now = Date.now()
): CityState {
  let recipients = 0;
  const citizens = state.citizens.map((c) => {
    if (!c.isDead && c.hasBankAccount) {
      recipients++;
      return {
        ...c,
        bankBalance: c.bankBalance + amountPerCitizen,
        brain: {
          ...c.brain,
          mood: 'Grateful' as BrainMood,
          memories: [`Received ${formatRupees(amountPerCitizen)} Mayor bonus!`, ...c.brain.memories].slice(0, 6),
        },
      };
    }
    return c;
  });
  if (recipients === 0) return state;
  return {
    ...state,
    citizens,
    newsFeed: pushNews(
      state.newsFeed,
      `MAYOR STIMULUS: Credited ${formatRupees(amountPerCitizen)} bonus to ${recipients} account holders!`,
      'BANK',
      now
    ),
  };
}

export function runMassHealthCamp(state: CityState, now = Date.now()): CityState {
  let healed = 0;
  const citizens = state.citizens.map((c) => {
    if (!c.isDead && c.illness !== 'Healthy') {
      healed++;
      return {
        ...c,
        illness: 'Healthy',
        brain: {
          ...c.brain,
          mood: 'Happy' as BrainMood,
          memories: ['Healed at Mayor’s Free Medical Camp.', ...c.brain.memories].slice(0, 6),
        },
      };
    }
    return c;
  });
  if (healed === 0) return state;
  return {
    ...state,
    healsCount: state.healsCount + healed,
    citizens,
    newsFeed: pushNews(
      state.newsFeed,
      `SWASTH NAGAR CAMP: Hospital doctors healed ${healed} sick citizen${healed > 1 ? 's' : ''}!`,
      'CITY',
      now
    ),
  };
}

export function celebrateCityFestival(state: CityState, now = Date.now()): CityState {
  return {
    ...state,
    festivalCount: state.festivalCount + 1,
    citizens: state.citizens.map((c) =>
      c.isDead
        ? c
        : {
            ...c,
            brain: {
              ...c.brain,
              mood: 'Excited' as BrainMood,
              thought: 'What a grand City Utsav celebration across Live City!',
            },
          }
    ),
    newsFeed: pushNews(
      state.newsFeed,
      'GRAND CITY UTSAV: Mayor launched a city-wide festival with confetti & music!',
      'VIP',
      now
    ),
  };
}

export function setCitizenIllness(
  state: CityState,
  citizenId: string,
  illness: string,
  now = Date.now()
): CityState {
  const target = state.citizens.find((c) => c.id === citizenId);
  if (!target) return state;
  const recovered = target.illness !== 'Healthy' && illness === 'Healthy';
  const headline =
    illness === 'Healthy'
      ? `HOSPITAL: ${target.username} recovered and was discharged in healthy condition!`
      : `HEALTH BULLETIN: ${target.username} diagnosed with ${illness}.`;

  return {
    ...state,
    healsCount: recovered ? state.healsCount + 1 : state.healsCount,
    citizens: state.citizens.map((c) =>
      c.id === citizenId ? { ...c, illness } : c
    ),
    newsFeed: pushNews(state.newsFeed, headline, 'CITY', now),
  };
}

export function setCityWeather(
  state: CityState,
  weather: WeatherMode,
  now = Date.now()
): CityState {
  if (state.weather === weather) return state;
  const label =
    weather === 'rain'
      ? 'Gentle monsoon rain showers have begun across Live City!'
      : weather === 'leaves'
        ? 'Golden autumn leaves are drifting across the avenues!'
        : 'Clear skies have returned across Live City.';
  return {
    ...state,
    weather,
    newsFeed: pushNews(state.newsFeed, `WEATHER DESK: ${label}`, 'WEATHER', now),
  };
}

export function pairCitizensAsMates(
  state: CityState,
  citizenAId: string,
  citizenBId: string,
  now = Date.now()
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

  const sharedBuildingId = citA.buildingId;
  const sharedFlatNumber = citA.flatNumber;

  const updatedCitizens = state.citizens.map((c) => {
    if (c.id === citA.id) return { ...c, mateId: citB.id };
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
      newsFeed: pushNews(
        state.newsFeed,
        `CITY ROMANCE: ${citA.username} & ${citB.username} are now paired mates!`,
        'CITY',
        now
      ),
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

export type CitizenHealthFilter =
  | 'all'
  | 'healthy'
  | 'sick'
  | 'deceased'
  | 'cremated'
  | 'vip'
  | 'no_bank';

export function filterCitizens(
  citizens: CitizenRecord[],
  opts: {
    query?: string;
    jobCategory?: string;
    healthStatus?: CitizenHealthFilter;
  }
): CitizenRecord[] {
  const q = (opts.query ?? '').trim().toLowerCase();
  const cat = opts.jobCategory ?? 'All';
  const status = opts.healthStatus ?? 'all';

  return citizens.filter((c) => {
    const job = getJobById(c.jobId);
    if (cat !== 'All' && job.category !== cat) return false;

    if (status === 'healthy' && (c.isDead || c.illness !== 'Healthy')) return false;
    if (status === 'sick' && (c.isDead || c.illness === 'Healthy')) return false;
    if (status === 'deceased' && !c.isDead) return false;
    if (status === 'cremated' && !(c.isDead && c.isCremated)) return false;
    if (status === 'vip' && !c.isVip) return false;
    if (status === 'no_bank' && c.hasBankAccount) return false;

    if (!q) return true;
    return (
      c.username.toLowerCase().includes(q) ||
      (c.displayName?.toLowerCase().includes(q) ?? false) ||
      job.title.toLowerCase().includes(q) ||
      job.category.toLowerCase().includes(q) ||
      c.illness.toLowerCase().includes(q) ||
      c.brain.mood.toLowerCase().includes(q) ||
      c.brain.thought.toLowerCase().includes(q)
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
        (b.type === 'cabin' || b.type === 'house' || b.type === 'tower' || b.type === 'mansion')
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
        const h = hashString(c.id + c.username);
        const job = getJobById(typeof c.jobId === 'string' ? c.jobId : 'chaiwala');
        const defaultBrain = createDefaultBrain(c.id + c.username, job);
        const rawBrain = c.brain && typeof c.brain === 'object' ? c.brain : {};
        citizens.push({
          id: c.id,
          username: c.username,
          displayName: typeof c.displayName === 'string' ? c.displayName : undefined,
          gender: c.gender === 'Female' ? 'Female' : 'Male',
          buildingId: c.buildingId,
          flatNumber: typeof c.flatNumber === 'number' ? c.flatNumber : 1,
          jobId: job.id,
          mateId: typeof c.mateId === 'string' ? c.mateId : null,
          skinTone: typeof c.skinTone === 'string' ? c.skinTone : SKIN_TONES[1],
          hairColor: typeof c.hairColor === 'string' ? c.hairColor : HAIR_COLORS[0],
          createdAt: typeof c.createdAt === 'number' ? c.createdAt : Date.now(),
          hasBankAccount: typeof c.hasBankAccount === 'boolean' ? c.hasBankAccount : true,
          accountNumber: typeof c.accountNumber === 'string' ? c.accountNumber : makeAccountNumber(h),
          bankBalance: typeof c.bankBalance === 'number' ? Math.max(0, c.bankBalance) : 25000,
          illness: typeof c.illness === 'string' ? c.illness : 'Healthy',
          isDead: Boolean(c.isDead),
          causeOfDeath: typeof c.causeOfDeath === 'string' ? (c.causeOfDeath as DeathCause) : null,
          diedAt: typeof c.diedAt === 'number' ? c.diedAt : null,
          isCremated: Boolean(c.isCremated),
          crematedAt: typeof c.crematedAt === 'number' ? c.crematedAt : null,
          isVip: Boolean(c.isVip),
          brain: {
            personality: typeof rawBrain.personality === 'string' ? rawBrain.personality : defaultBrain.personality,
            mood: typeof rawBrain.mood === 'string' ? rawBrain.mood : defaultBrain.mood,
            thought: typeof rawBrain.thought === 'string' ? rawBrain.thought : defaultBrain.thought,
            activity: typeof rawBrain.activity === 'string' ? rawBrain.activity : defaultBrain.activity,
            destination: typeof rawBrain.destination === 'string' ? rawBrain.destination : defaultBrain.destination,
            memories: Array.isArray(rawBrain.memories) ? rawBrain.memories.slice(0, 6) : defaultBrain.memories,
            chatHistory: Array.isArray(rawBrain.chatHistory) ? rawBrain.chatHistory.slice(-12) : [],
            lastThoughtAt: typeof rawBrain.lastThoughtAt === 'number' ? rawBrain.lastThoughtAt : null,
          },
        });
      }
    }
    const weather: WeatherMode =
      parsed.weather === 'rain' || parsed.weather === 'leaves' ? parsed.weather : 'clear';
    const newsFeed: NewsBroadcast[] = Array.isArray(parsed.newsFeed)
      ? parsed.newsFeed.filter(
          (n: unknown): n is NewsBroadcast =>
            Boolean(n && typeof (n as NewsBroadcast).headline === 'string')
        )
      : createInitialCityState().newsFeed;
    const cremationLog: CremationRecord[] = Array.isArray(parsed.cremationLog)
      ? parsed.cremationLog.filter(
          (r: unknown): r is CremationRecord =>
            Boolean(r && typeof (r as CremationRecord).username === 'string')
        )
      : [];

    return {
      ok: true,
      state: {
        version: 3,
        buildings,
        citizens,
        isNight: Boolean(parsed.isNight),
        weather,
        newsFeed,
        cremationLog,
        aiBrainEvents: typeof parsed.aiBrainEvents === 'number' ? parsed.aiBrainEvents : 0,
        healsCount: typeof parsed.healsCount === 'number' ? parsed.healsCount : 0,
        festivalCount: typeof parsed.festivalCount === 'number' ? parsed.festivalCount : 0,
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
