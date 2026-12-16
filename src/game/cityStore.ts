import { JOBS, getJobById } from '../data/jobs';
import { CITY_PLOTS, PLOT_MAP } from './cityLayout';
import {
  BrainDestination,
  BrainMood,
  BuildingRecord,
  CitizenActionKind,
  CitizenBrainState,
  CitizenRecord,
  CityState,
  CityStats,
  CremationRecord,
  DeathCause,
  Gender,
  JobDefinition,
  NewsBroadcast,
  SocialPost,
  StructureType,
  WeatherMode,
} from './types';

export const STORAGE_KEY = 'live_city_build_state_v4';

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
  'Creative, witty, dreams of going viral on CityGram',
  'Hardworking kisan, deeply proud of Kisanpur farmlands and harvest',
  'Cheerful, social butterfly, loves train rides between Gaon and Shahar',
  'Visionary leader, proud of the city skyline and rural prosperity',
];

const SKIN_TONES = ['#f5d0b5', '#e6b89c', '#d19a72', '#b97c52', '#8d5524'];
const HAIR_COLORS = ['#18181b', '#27272a', '#3f2e21', '#523420', '#1e1b4b'];
const CABIN_ROOFS = ['#9a5b32', '#8c4e27', '#7c431f', '#a16236'];
const HOUSE_ROOFS = ['#dc2626', '#c81e1e', '#b91c1c', '#e11d48'];
const HOUSE_WALLS = ['#fef3c7', '#f8fafc', '#ffedd5', '#e0f2fe', '#fce7f3'];
const TOWER_WALLS = ['#cbd5e1', '#bae6fd', '#e2e8f0', '#ddd6fe', '#fed7aa'];
const TOWER_ACCENTS = ['#0284c7', '#4f46e5', '#0d9488', '#e11d48', '#d97706'];

const RANDOM_FIRST_NAMES_M = [
  'Siddharth', 'Aman', 'Deepak', 'Karan', 'Mohit', 'Rajesh', 'Suraj', 'Manish',
  'Harsh', 'Prakash', 'Gaurav', 'PankajK', 'Vivek', 'Tarun', 'Nikhil', 'Yash',
  'Mahesh', 'Dinesh', 'Ashok', 'Ramesh',
];
const RANDOM_FIRST_NAMES_F = [
  'Kavya', 'Nisha', 'Pooja', 'Swati', 'Divya', 'Sunita', 'Kiran', 'Radha',
  'Sneha', 'Shreya', 'Bhavna', 'Geeta', 'Aarti', 'Komal', 'Roshni', 'Payal',
];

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

export function isAgriculturalJob(jobId: string): boolean {
  const job = getJobById(jobId);
  return (
    job.category === 'Agriculture & Labor' ||
    ['farmer', 'dairy_farmer', 'gardener', 'tractor_driver', 'organic_farmer', 'beekeeper'].includes(jobId)
  );
}

export function createDefaultBrain(
  seedKey: string,
  job: JobDefinition,
  overrides?: Partial<CitizenBrainState>
): CitizenBrainState {
  const h = hashString(seedKey + job.id);
  const isFarm = isAgriculturalJob(job.id);
  const defaultMood: BrainMood = job.isEvil
    ? 'Mischievous'
    : job.category === 'Police & Law Force'
      ? 'Alert'
      : 'Happy';
  const defaultDest: BrainDestination = isFarm
    ? 'farmlands'
    : job.category === 'Police & Law Force'
      ? 'police_station'
      : 'work';
  const defaultAction: CitizenActionKind = isFarm
    ? 'farming'
    : job.category === 'Police & Law Force'
      ? 'patrolling'
      : 'working';
  return {
    personality: PERSONALITY_TRAITS[h % PERSONALITY_TRAITS.length],
    mood: defaultMood,
    thought: job.isEvil
      ? `Keeping an eye on Live City Central Bank vault...`
      : isFarm
        ? `Morning dew on Kisanpur crops—going to tend the fields!`
        : `Ready for another productive shift as ${job.title}!`,
    activity: isFarm ? `Tending Kisanpur crops` : `Working as ${job.title}`,
    destination: defaultDest,
    actionKind: defaultAction,
    memories: [`Started life in the Live City & Kisanpur world as ${job.title}.`],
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
  return [entry, ...feed].slice(0, 36);
}

export function formatRupees(amount: number): string {
  return `₹${Math.max(0, Math.round(amount)).toLocaleString('en-IN')}`;
}

function makeStarterCitizen(
  spec: {
    id: string;
    username: string;
    displayName?: string;
    gender: Gender;
    buildingId: string;
    flatNumber: number;
    jobId: string;
    mateId?: string | null;
    skinIdx: number;
    hairIdx: number;
    createdAt: number;
    hasBankAccount?: boolean;
    accountNumber: string;
    bankBalance: number;
    illness?: string;
    isVip?: boolean;
    brainOverrides?: Partial<CitizenBrainState>;
  }
): CitizenRecord {
  const job = getJobById(spec.jobId);
  return {
    id: spec.id,
    username: spec.username,
    displayName: spec.displayName,
    gender: spec.gender,
    buildingId: spec.buildingId,
    flatNumber: spec.flatNumber,
    jobId: job.id,
    mateId: spec.mateId ?? null,
    skinTone: SKIN_TONES[spec.skinIdx % SKIN_TONES.length],
    hairColor: HAIR_COLORS[spec.hairIdx % HAIR_COLORS.length],
    createdAt: spec.createdAt,
    hasBankAccount: spec.hasBankAccount ?? true,
    accountNumber: spec.accountNumber,
    bankBalance: spec.bankBalance,
    totalEarned: 0,
    shiftsCompleted: 0,
    illness: spec.illness ?? 'Healthy',
    isDead: false,
    causeOfDeath: null,
    diedAt: null,
    isCremated: false,
    crematedAt: null,
    isVip: spec.isVip,
    brain: createDefaultBrain(spec.id + spec.username, job, spec.brainOverrides),
  };
}

export function createInitialCityState(): CityState {
  const now = 1735689600000;
  const buildings: BuildingRecord[] = [
    // ================= LIVE CITY (SHAHAR) BUILDINGS =================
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
      id: 'b_tower_2',
      plotId: 7,
      type: 'tower',
      name: 'Metro Tech Heights',
      roofColor: '#4f46e5',
      wallColor: '#bae6fd',
      createdAt: now + 2,
    },
    {
      id: 'b_house_1',
      plotId: 3,
      type: 'house',
      name: 'Rohan & Priya Villa',
      roofColor: '#dc2626',
      wallColor: '#fef3c7',
      createdAt: now + 3,
    },
    {
      id: 'b_house_2',
      plotId: 9,
      type: 'house',
      name: 'Meera Kutir',
      roofColor: '#b91c1c',
      wallColor: '#ffedd5',
      createdAt: now + 4,
    },
    {
      id: 'b_cabin_1',
      plotId: 1,
      type: 'cabin',
      name: 'Kabir Timber Cabin',
      roofColor: '#8c4e27',
      wallColor: '#b47b49',
      createdAt: now + 5,
    },
    {
      id: 'b_cabin_2',
      plotId: 8,
      type: 'cabin',
      name: 'Sana Bank Cottage',
      roofColor: '#9a5b32',
      wallColor: '#c08452',
      createdAt: now + 6,
    },
    {
      id: 'b_house_3',
      plotId: 12,
      type: 'house',
      name: 'Inspector Vikram Quarters',
      roofColor: '#c81e1e',
      wallColor: '#e0f2fe',
      createdAt: now + 7,
    },
    {
      id: 'b_house_4',
      plotId: 5,
      type: 'house',
      name: 'Bunty Chaat Bhavan',
      roofColor: '#e11d48',
      wallColor: '#fef3c7',
      createdAt: now + 8,
    },
    // ================= KISANPUR VILLAGE (GAON) HOMES =================
    {
      id: 'b_gaon_1',
      plotId: 22,
      type: 'cabin',
      name: 'Ramu Kisan Farmhouse',
      roofColor: '#9a5b32',
      wallColor: '#d9b99b',
      createdAt: now + 9,
    },
    {
      id: 'b_gaon_2',
      plotId: 23,
      type: 'house',
      name: 'Sarpanch Haveli',
      roofColor: '#b91c1c',
      wallColor: '#fef3c7',
      createdAt: now + 10,
    },
    {
      id: 'b_gaon_3',
      plotId: 24,
      type: 'cabin',
      name: 'Savitri Dairy Kutir',
      roofColor: '#8c4e27',
      wallColor: '#e7cba9',
      createdAt: now + 11,
    },
    {
      id: 'b_gaon_4',
      plotId: 25,
      type: 'cabin',
      name: 'Bhola Sarson Farm Hut',
      roofColor: '#7c431f',
      wallColor: '#d6b48e',
      createdAt: now + 12,
    },
    {
      id: 'b_gaon_5',
      plotId: 26,
      type: 'house',
      name: 'Munna Mandi Niwas',
      roofColor: '#c81e1e',
      wallColor: '#ffedd5',
      createdAt: now + 13,
    },
    {
      id: 'b_gaon_6',
      plotId: 28,
      type: 'cabin',
      name: 'Lakshmi Handloom Ghar',
      roofColor: '#a16236',
      wallColor: '#f5dec2',
      createdAt: now + 14,
    },
  ];

  const citizens: CitizenRecord[] = [
    // ==================== LIVE CITY RESIDENTS (16) ====================
    makeStarterCitizen({
      id: 'c_pankaj_vip',
      username: '@pankaj_tiwari.0',
      displayName: 'Pankaj Tiwari',
      gender: 'Male',
      buildingId: 'b_mansion_vip',
      flatNumber: 1,
      jobId: 'city_founder',
      skinIdx: 2,
      hairIdx: 0,
      createdAt: now + 5,
      accountNumber: 'LCB-000001',
      bankBalance: 25000000,
      isVip: true,
      brainOverrides: {
        personality: 'Charismatic founder & visionary tycoon who built Live City and connected Kisanpur Gaon',
        mood: 'Excited',
        thought: 'Express trains now link Live City with Kisanpur farmlands—what a milestone!',
        destination: 'mansion',
        actionKind: 'working',
        memories: ['Connected Live City & Kisanpur Village with 3 highways and Express Rail.'],
      },
    }),
    makeStarterCitizen({
      id: 'c_1',
      username: '@Rohan',
      gender: 'Male',
      buildingId: 'b_house_1',
      flatNumber: 1,
      jobId: 'chaiwala',
      mateId: 'c_2',
      skinIdx: 2,
      hairIdx: 0,
      createdAt: now + 10,
      accountNumber: 'LCB-102481',
      bankBalance: 64500,
      brainOverrides: {
        personality: 'Cheerful master chaiwala who gets fresh milk straight from Kisanpur Dairy',
        thought: 'Fresh kulhad chai with Savitri Devi’s village milk—customers are lining up!',
        destination: 'work',
        actionKind: 'working',
        memories: ['Paired happily with Dr. @Priya at Rohan & Priya Villa.'],
      },
    }),
    makeStarterCitizen({
      id: 'c_2',
      username: '@Priya',
      gender: 'Female',
      buildingId: 'b_house_1',
      flatNumber: 1,
      jobId: 'doctor',
      mateId: 'c_1',
      skinIdx: 1,
      hairIdx: 0,
      createdAt: now + 11,
      accountNumber: 'LCB-102482',
      bankBalance: 420000,
      brainOverrides: {
        personality: 'Compassionate MBBS doctor who checks patients in both City Hospital and Kisanpur',
        mood: 'Focused',
        thought: 'Checking Constable Kabir’s fever, then planning a village health visit by train.',
        destination: 'hospital',
        actionKind: 'working',
      },
    }),
    makeStarterCitizen({
      id: 'c_3',
      username: '@Arjun',
      gender: 'Male',
      buildingId: 'b_tower_1',
      flatNumber: 1,
      jobId: 'bank_robber',
      skinIdx: 2,
      hairIdx: 1,
      createdAt: now + 12,
      hasBankAccount: false,
      accountNumber: 'LCB-104910',
      bankBalance: 185000,
      illness: 'High Blood Pressure',
      brainOverrides: {
        personality: 'Sly underworld mastermind plotting escapes via the Kisanpur train',
        mood: 'Mischievous',
        thought: 'Inspector Vikram is watching the bank... maybe I should slip onto the village train!',
        destination: 'bank',
        actionKind: 'patrolling',
      },
    }),
    makeStarterCitizen({
      id: 'c_4',
      username: '@Ananya',
      gender: 'Female',
      buildingId: 'b_tower_1',
      flatNumber: 2,
      jobId: 'news_anchor',
      skinIdx: 0,
      hairIdx: 2,
      createdAt: now + 13,
      accountNumber: 'LCB-105221',
      bankBalance: 310000,
      brainOverrides: {
        personality: 'Energetic prime-time anchor reporting live from both Shahar and Gaon',
        mood: 'Excited',
        thought: 'Going live on LCB 24x7 and CityGram about the bumper wheat harvest in Kisanpur!',
        destination: 'media_house',
        actionKind: 'working',
      },
    }),
    makeStarterCitizen({
      id: 'c_5',
      username: '@Meera',
      gender: 'Female',
      buildingId: 'b_house_2',
      flatNumber: 1,
      jobId: 'nurse',
      skinIdx: 1,
      hairIdx: 0,
      createdAt: now + 14,
      accountNumber: 'LCB-106332',
      bankBalance: 128000,
      brainOverrides: {
        personality: 'Warm hospital nurse keeping emergency care and 108 ambulance ready',
        mood: 'Grateful',
        thought: 'Emergency ward is stocked and 108 Ambulance is ready for both city and village.',
        destination: 'hospital',
        actionKind: 'working',
      },
    }),
    makeStarterCitizen({
      id: 'c_6',
      username: '@Kabir',
      gender: 'Male',
      buildingId: 'b_cabin_1',
      flatNumber: 1,
      jobId: 'constable',
      skinIdx: 3,
      hairIdx: 0,
      createdAt: now + 15,
      accountNumber: 'LCB-107119',
      bankBalance: 89000,
      illness: 'Mild Viral Fever',
      brainOverrides: {
        personality: 'Brave young police constable aiming for promotion to Head Constable',
        mood: 'Alert',
        thought: 'Patrolling NH-1 Highway checkpoint to keep Shahar-Gaon travelers safe!',
        destination: 'police_station',
        actionKind: 'patrolling',
      },
    }),
    makeStarterCitizen({
      id: 'c_7',
      username: '@Sana',
      gender: 'Female',
      buildingId: 'b_cabin_2',
      flatNumber: 1,
      jobId: 'bank_manager',
      skinIdx: 1,
      hairIdx: 2,
      createdAt: now + 16,
      accountNumber: 'LCB-108445',
      bankBalance: 540000,
      brainOverrides: {
        personality: 'Sharp financial strategist managing kisan crop loans and city vaults',
        mood: 'Focused',
        thought: 'Approving zero-interest tractor loans for Kisanpur farmers today!',
        destination: 'bank',
        actionKind: 'working',
      },
    }),
    makeStarterCitizen({
      id: 'c_8',
      username: '@Vikram',
      gender: 'Male',
      buildingId: 'b_house_3',
      flatNumber: 1,
      jobId: 'inspector_sho',
      skinIdx: 3,
      hairIdx: 1,
      createdAt: now + 17,
      accountNumber: 'LCB-109772',
      bankBalance: 275000,
      brainOverrides: {
        personality: 'No-nonsense Police Station SHO tracking Bank Robber @Arjun and @Kaalia',
        mood: 'Alert',
        thought: 'Keeping sharp eyes on Central Bank and City Station platform.',
        destination: 'police_station',
        actionKind: 'patrolling',
      },
    }),
    makeStarterCitizen({
      id: 'c_9',
      username: '@AaravDev',
      gender: 'Male',
      buildingId: 'b_tower_2',
      flatNumber: 1,
      jobId: 'software_dev',
      skinIdx: 1,
      hairIdx: 0,
      createdAt: now + 18,
      accountNumber: 'LCB-110201',
      bankBalance: 485000,
      brainOverrides: {
        personality: 'Tech geek who built the CityGram social app and loves evening chai',
        mood: 'Excited',
        thought: 'Pushed a live CityGram update—everyone from Gaon to Shahar is chatting!',
        destination: 'work',
        actionKind: 'working',
      },
    }),
    makeStarterCitizen({
      id: 'c_10',
      username: '@BuntyChaat',
      gender: 'Male',
      buildingId: 'b_house_4',
      flatNumber: 1,
      jobId: 'pani_puri_king',
      skinIdx: 2,
      hairIdx: 1,
      createdAt: now + 19,
      accountNumber: 'LCB-111450',
      bankBalance: 94000,
      brainOverrides: {
        personality: 'Boisterous golgappa king whose spicy chaat is famous across the whole district',
        mood: 'Happy',
        thought: 'Fresh pudina pani is chilled—need fresh potatoes from Kisanpur Mandi!',
        destination: 'work',
        actionKind: 'working',
      },
    }),
    makeStarterCitizen({
      id: 'c_11',
      username: '@ZoyaExpress',
      gender: 'Female',
      buildingId: 'b_tower_2',
      flatNumber: 2,
      jobId: 'delivery_rider',
      skinIdx: 0,
      hairIdx: 3,
      createdAt: now + 20,
      accountNumber: 'LCB-112904',
      bankBalance: 72000,
      brainOverrides: {
        personality: 'Fastest parcel courier crossing between City Central and Kisanpur Station',
        mood: 'Focused',
        thought: 'Catching the Express Train to deliver seeds to @RamuKisan!',
        destination: 'city_station',
        actionKind: 'commuting_train',
      },
    }),
    makeStarterCitizen({
      id: 'c_12',
      username: '@DevendraRail',
      gender: 'Male',
      buildingId: 'b_tower_1',
      flatNumber: 3,
      jobId: 'train_driver',
      skinIdx: 3,
      hairIdx: 0,
      createdAt: now + 21,
      accountNumber: 'LCB-113812',
      bankBalance: 215000,
      brainOverrides: {
        personality: 'Veteran loco pilot proud of on-time stops at City Central and Kisanpur Station',
        mood: 'Focused',
        thought: 'Inspecting the Intercity Express schedule at City Central Junction.',
        destination: 'city_station',
        actionKind: 'working',
      },
    }),
    makeStarterCitizen({
      id: 'c_13',
      username: '@KaaliaDon',
      gender: 'Male',
      buildingId: 'b_tower_1',
      flatNumber: 4,
      jobId: 'gangster',
      skinIdx: 4,
      hairIdx: 1,
      createdAt: now + 22,
      hasBankAccount: false,
      accountNumber: 'LCB-114309',
      bankBalance: 320000,
      brainOverrides: {
        personality: 'Cunning underworld rival who secretly loves Bunty’s pani puri',
        mood: 'Mischievous',
        thought: 'Laying low near the highway bridge while @Vikram patrols downtown.',
        destination: 'avenue',
        actionKind: 'patrolling',
      },
    }),
    makeStarterCitizen({
      id: 'c_14',
      username: '@RiyaFitness',
      gender: 'Female',
      buildingId: 'b_tower_2',
      flatNumber: 3,
      jobId: 'fitness_trainer',
      skinIdx: 1,
      hairIdx: 2,
      createdAt: now + 23,
      accountNumber: 'LCB-115620',
      bankBalance: 162000,
      brainOverrides: {
        personality: 'High-energy wellness coach hosting sunrise yoga at Central Park',
        mood: 'Happy',
        thought: 'Morning jogging club at Central Park Fountain—fresh air beats everything!',
        destination: 'park',
        actionKind: 'working',
      },
    }),
    makeStarterCitizen({
      id: 'c_15',
      username: '@RajuAuto',
      gender: 'Male',
      buildingId: 'b_tower_2',
      flatNumber: 4,
      jobId: 'auto_driver',
      skinIdx: 2,
      hairIdx: 0,
      createdAt: now + 24,
      accountNumber: 'LCB-116105',
      bankBalance: 58000,
      illness: 'Migraine',
      brainOverrides: {
        personality: 'Friendly auto driver who plays retro Kishore Kumar songs on highway rides',
        mood: 'Happy',
        thought: 'Waiting outside City Station to ferry passengers heading to Tiwari Mansion!',
        destination: 'city_station',
        actionKind: 'working',
      },
    }),

    // ==================== KISANPUR VILLAGE & FARMERS (8) ====================
    makeStarterCitizen({
      id: 'c_v1',
      username: '@RamuKisan',
      displayName: 'Ramu Kisan',
      gender: 'Male',
      buildingId: 'b_gaon_1',
      flatNumber: 1,
      jobId: 'farmer',
      mateId: 'c_v3',
      skinIdx: 3,
      hairIdx: 1,
      createdAt: now + 25,
      accountNumber: 'LCB-201001',
      bankBalance: 145000,
      brainOverrides: {
        personality: 'Wise, soil-loving wheat farmer of Kisanpur who greets sunrise in his fields',
        mood: 'Grateful',
        thought: 'Golden wheat stalks in Field #1 are ripe—time for a bumper harvest!',
        destination: 'farmlands',
        actionKind: 'farming',
        memories: ['Sowed Golden Wheat Field #1 in Kisanpur Farmlands.'],
      },
    }),
    makeStarterCitizen({
      id: 'c_v2',
      username: '@SarpanchJi',
      displayName: 'Sarpanch Thakur',
      gender: 'Male',
      buildingId: 'b_gaon_2',
      flatNumber: 1,
      jobId: 'politician',
      skinIdx: 2,
      hairIdx: 4,
      createdAt: now + 26,
      accountNumber: 'LCB-201002',
      bankBalance: 680000,
      brainOverrides: {
        personality: 'Respected village elder hosting panchayat meetings under Kisanpur Banyan Chaupal',
        mood: 'Happy',
        thought: 'Calling everyone to Gram Chaupal to celebrate the new Kisanpur Rail Station!',
        destination: 'village_chaupal',
        actionKind: 'working',
      },
    }),
    makeStarterCitizen({
      id: 'c_v3',
      username: '@SavitriDevi',
      displayName: 'Savitri Devi',
      gender: 'Female',
      buildingId: 'b_gaon_1',
      flatNumber: 1,
      jobId: 'dairy_farmer',
      mateId: 'c_v1',
      skinIdx: 2,
      hairIdx: 0,
      createdAt: now + 27,
      accountNumber: 'LCB-201003',
      bankBalance: 132000,
      brainOverrides: {
        personality: 'Kind dairy farmer supplying pure cow milk to @Rohan’s city tea stall',
        mood: 'Happy',
        thought: 'Fresh milk cans are ready at Kisanpur Dairy Pasture—sending them to Kisan Mandi!',
        destination: 'farmlands',
        actionKind: 'farming',
      },
    }),
    makeStarterCitizen({
      id: 'c_v4',
      username: '@BholaKisan',
      displayName: 'Bhola Kisan',
      gender: 'Male',
      buildingId: 'b_gaon_4',
      flatNumber: 1,
      jobId: 'farmer',
      skinIdx: 4,
      hairIdx: 1,
      createdAt: now + 28,
      accountNumber: 'LCB-201004',
      bankBalance: 98000,
      brainOverrides: {
        personality: 'Jolly mustard and sugarcane farmer who loves posting sunset farm selfies on CityGram',
        mood: 'Excited',
        thought: 'Yellow sarson blossoms look straight out of a movie today!',
        destination: 'farmlands',
        actionKind: 'farming',
      },
    }),
    makeStarterCitizen({
      id: 'c_v5',
      username: '@MunnaMandi',
      displayName: 'Munna Trader',
      gender: 'Male',
      buildingId: 'b_gaon_5',
      flatNumber: 1,
      jobId: 'veg_vendor',
      skinIdx: 2,
      hairIdx: 0,
      createdAt: now + 29,
      accountNumber: 'LCB-201005',
      bankBalance: 175000,
      brainOverrides: {
        personality: 'Smart mandi trader riding the daily train from Kisanpur to Live City market',
        mood: 'Focused',
        thought: 'Heading to Kisanpur Station to catch the train into Live City with fresh veggies!',
        destination: 'village_station',
        actionKind: 'commuting_train',
      },
    }),
    makeStarterCitizen({
      id: 'c_v6',
      username: '@LakshmiWeaver',
      displayName: 'Lakshmi Devi',
      gender: 'Female',
      buildingId: 'b_gaon_6',
      flatNumber: 1,
      jobId: 'tailor',
      skinIdx: 1,
      hairIdx: 0,
      createdAt: now + 30,
      accountNumber: 'LCB-201006',
      bankBalance: 86000,
      illness: 'Vitamin D Deficiency',
      brainOverrides: {
        personality: 'Skilled village handloom artisan crafting traditional sarees for city buyers',
        mood: 'Grateful',
        thought: 'Finishing a handwoven silk order for @Ananya at LCB Media House!',
        destination: 'village_chaupal',
        actionKind: 'working',
      },
    }),
    makeStarterCitizen({
      id: 'c_v7',
      username: '@ChotuTractor',
      displayName: 'Chotu Singh',
      gender: 'Male',
      buildingId: 'b_gaon_3',
      flatNumber: 1,
      jobId: 'truck_driver',
      skinIdx: 3,
      hairIdx: 1,
      createdAt: now + 31,
      accountNumber: 'LCB-201007',
      bankBalance: 112000,
      brainOverrides: {
        personality: 'Energetic tractor & mandi transport driver hauling grain along South Highway',
        mood: 'Excited',
        thought: 'Hauling golden wheat sacks from Kisanpur fields to Kisan Mandi!',
        destination: 'kisan_mandi',
        actionKind: 'working',
      },
    }),
    makeStarterCitizen({
      id: 'c_v8',
      username: '@GopalMali',
      displayName: 'Gopal Mali',
      gender: 'Male',
      buildingId: 'b_gaon_3',
      flatNumber: 2,
      jobId: 'gardener',
      skinIdx: 3,
      hairIdx: 2,
      createdAt: now + 32,
      accountNumber: 'LCB-201008',
      bankBalance: 74000,
      brainOverrides: {
        personality: 'Gentle orchard caretaker growing marigolds and sweet mangoes in Kisanpur',
        mood: 'Happy',
        thought: 'Watering the organic vegetable & marigold beds in Field #5!',
        destination: 'farmlands',
        actionKind: 'farming',
      },
    }),
  ];

  const socialFeed: SocialPost[] = [
    {
      id: 'sp_init_1',
      authorId: 'c_pankaj_vip',
      authorUsername: '@pankaj_tiwari.0',
      authorDisplayName: 'Pankaj Tiwari',
      authorJobTitle: 'City Founder & Tycoon',
      authorMood: 'Excited',
      locationTag: 'Tiwari Grand Mansion, Live City',
      text: 'Welcome to our expanded 50x Open World! Live City & Kisanpur Village are now linked by 3 Express Highways and our stopping Intercity Train! 🚂🌾🏙️',
      likes: 18,
      likedByMayor: false,
      timestamp: now + 60,
      comments: [
        {
          id: 'sc_init_1',
          authorId: 'c_v1',
          authorUsername: '@RamuKisan',
          authorJobTitle: 'Farmer',
          text: 'Bahut badhiya Mayor sahab! Now our fresh wheat reaches Shahar in minutes!',
          timestamp: now + 62,
        },
        {
          id: 'sc_init_2',
          authorId: 'c_4',
          authorUsername: '@Ananya',
          authorJobTitle: 'TV News Anchor',
          text: 'Covering the inaugural Kisanpur Express run LIVE on LCB 24x7!',
          timestamp: now + 65,
        },
      ],
    },
    {
      id: 'sp_init_2',
      authorId: 'c_v4',
      authorUsername: '@BholaKisan',
      authorDisplayName: 'Bhola Kisan',
      authorJobTitle: 'Farmer',
      authorMood: 'Happy',
      locationTag: 'Sarson Mustard Blossom #3, Kisanpur',
      text: 'Morning breeze over our golden mustard and wheat farmlands! Who from Live City is taking the train to visit Kisanpur Gaon today?',
      likes: 11,
      likedByMayor: false,
      timestamp: now + 50,
      comments: [
        {
          id: 'sc_init_3',
          authorId: 'c_1',
          authorUsername: '@Rohan',
          authorJobTitle: 'Tea Stall Owner (Chaiwala)',
          text: 'Sending hot kulhad chai vibes from the city market! Save fresh milk for me @SavitriDevi!',
          timestamp: now + 52,
        },
      ],
    },
    {
      id: 'sp_init_3',
      authorId: 'c_8',
      authorUsername: '@Vikram',
      authorJobTitle: 'Police Inspector (SHO)',
      authorMood: 'Alert',
      locationTag: 'City Police Station',
      text: 'Highway patrol active across NH-1 and Central Bridge Road. @Arjun and @KaaliaDon—do not try anything funny near the bank vault.',
      likes: 9,
      likedByMayor: false,
      timestamp: now + 40,
      comments: [
        {
          id: 'sc_init_4',
          authorId: 'c_3',
          authorUsername: '@Arjun',
          authorJobTitle: 'Bank Robber',
          text: 'Relax Inspector ji, just enjoying the view from Skyline Tower 😎',
          timestamp: now + 42,
        },
      ],
    },
  ];

  const newsFeed: NewsBroadcast[] = [
    {
      id: 'n_init_1',
      headline: 'MEGA EXPANSION: Live City & Kisanpur Village now linked by 3 Highways & Intercity Rail!',
      category: 'VIP',
      timestamp: now + 55,
    },
    {
      id: 'n_init_2',
      headline: 'CITYGRAM LIVE: 24 autonomous Gemini AI citizens are thinking, working & chatting freely!',
      category: 'AI',
      timestamp: now + 50,
    },
    {
      id: 'n_init_3',
      headline: 'KISANPUR HARVEST: Farmers @RamuKisan, @SavitriDevi & @BholaKisan tending 6 lush farmlands.',
      category: 'VILLAGE',
      timestamp: now + 45,
    },
    {
      id: 'n_init_4',
      headline: 'RAIL ALERT: Express Train now stops at City Central Junction & Kisanpur Gram Station for boarding!',
      category: 'CITY',
      timestamp: now + 40,
    },
  ];

  return {
    version: 4,
    buildings,
    citizens,
    isNight: false,
    weather: 'clear',
    newsFeed,
    socialFeed,
    cremationLog: [],
    aiBrainEvents: 0,
    healsCount: 0,
    festivalCount: 0,
    totalHarvests: 0,
    totalTrainTrips: 0,
  };
}

export function getCityStats(state: CityState): CityStats {
  let cabins = 0;
  let redRoofHouses = 0;
  let towers = 0;
  let mansions = 0;
  const buildingRegion = new Map<string, 'city' | 'village'>();
  for (const b of state.buildings) {
    if (b.type === 'cabin') cabins++;
    else if (b.type === 'house') redRoofHouses++;
    else if (b.type === 'tower') towers++;
    else if (b.type === 'mansion') mansions++;
    buildingRegion.set(b.id, PLOT_MAP[b.plotId]?.region ?? 'city');
  }
  const pairedCount = state.citizens.filter((c) => c.mateId !== null && !c.isDead).length;
  const aliveCitizens = state.citizens.filter((c) => !c.isDead);
  const aliveCount = aliveCitizens.length;
  const cityPopulation = aliveCitizens.filter((c) => (buildingRegion.get(c.buildingId) ?? 'city') === 'city').length;
  const villagePopulation = aliveCount - cityPopulation;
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
    cityPopulation,
    villagePopulation,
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
    socialPostsCount: state.socialFeed.length,
    totalHarvests: state.totalHarvests,
    totalTrainTrips: state.totalTrainTrips,
  };
}

export function getFreePlots(state: CityState, region?: 'city' | 'village'): number[] {
  const used = new Set(state.buildings.map((b) => b.plotId));
  return CITY_PLOTS.filter(
    (p) => !used.has(p.id) && p.zone !== 'Estate' && (!region || p.region === region)
  ).map((p) => p.id);
}

export interface SpawnInput {
  username: string;
  gender: Gender;
  structureType: Exclude<StructureType, 'mansion'>;
  plotId: number | 'auto' | string;
  jobId?: string;
  initialDeposit?: number;
  illness?: string;
  preferRegion?: 'city' | 'village';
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
    return { ok: false, error: `Citizen ${displayName} already lives in the world.` };
  }

  const h = hashString(displayName + now.toString());
  const chosenJobId =
    input.jobId && JOBS.some((j) => j.id === input.jobId)
      ? input.jobId
      : JOBS[h % JOBS.length].id;
  const job = getJobById(chosenJobId);
  const autoRegion: 'city' | 'village' =
    input.preferRegion ?? (isAgriculturalJob(job.id) ? 'village' : 'city');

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
    const regionFreePlots = getFreePlots(state, autoRegion);
    const anyFreePlots = regionFreePlots.length > 0 ? regionFreePlots : getFreePlots(state);
    let chosenPlotId: number | null = null;

    if (input.plotId === 'auto') {
      if (input.structureType === 'tower') {
        const existingTowerWithRoom = state.buildings.find((b) => {
          if (b.type !== 'tower') return false;
          const residents = state.citizens.filter((c) => c.buildingId === b.id).length;
          return residents < 10;
        });
        if (
          existingTowerWithRoom &&
          (anyFreePlots.length === 0 ||
            state.buildings.filter((b) => b.type === 'tower').length >= 3)
        ) {
          targetBuilding = existingTowerWithRoom;
          flatNumber =
            state.citizens.filter((c) => c.buildingId === existingTowerWithRoom.id).length + 1;
        } else if (anyFreePlots.length > 0) {
          chosenPlotId = anyFreePlots[0];
        } else {
          const anyTower = state.buildings.find((b) => b.type === 'tower');
          if (anyTower) {
            targetBuilding = anyTower;
            flatNumber = state.citizens.filter((c) => c.buildingId === anyTower.id).length + 1;
          }
        }
      } else if (anyFreePlots.length > 0) {
        chosenPlotId = anyFreePlots[0];
      } else {
        // Fallback: share existing cabin/house/tower so world population can scale freely!
        const shared = state.buildings.find((b) => b.type === 'tower') ?? state.buildings[state.buildings.length - 1];
        if (shared) {
          targetBuilding = shared;
          flatNumber = state.citizens.filter((c) => c.buildingId === shared.id).length + 1;
        }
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
            'All plots are occupied! Choose High-Rise Tower Flat to move into an existing tower.',
        };
      }
      const buildingId = `b_${now}_${h % 10000}`;
      const baseLabel = cleanName.replace(/^@/, '');
      const isVillage = PLOT_MAP[chosenPlotId]?.region === 'village';
      const name =
        input.structureType === 'cabin'
          ? isVillage
            ? `${baseLabel} Farm Kutir`
            : `${baseLabel}'s Cabin`
          : input.structureType === 'house'
            ? isVillage
              ? `${baseLabel} Gaon Haveli`
              : `${baseLabel}'s House`
            : `${baseLabel} Heights Tower`;

      const roofColor =
        input.structureType === 'cabin'
          ? CABIN_ROOFS[h % CABIN_ROOFS.length]
          : input.structureType === 'house'
            ? HOUSE_ROOFS[h % HOUSE_ROOFS.length]
            : TOWER_ACCENTS[h % TOWER_ACCENTS.length];

      const wallColor =
        input.structureType === 'cabin'
          ? isVillage
            ? '#dfc19d'
            : '#b87d4b'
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
    totalEarned: 0,
    shiftsCompleted: 0,
    illness: input.illness || 'Healthy',
    isDead: false,
    causeOfDeath: null,
    diedAt: null,
    isCremated: false,
    crematedAt: null,
    brain: createDefaultBrain(citizenId + displayName, job),
  };

  const regionTag = PLOT_MAP[targetBuilding.plotId]?.region === 'village' ? 'Kisanpur Village' : 'Live City';
  const headline = job.isEvil
    ? `CRIME WATCH: ${citizen.username} entered ${regionTag} as a ${job.title}!`
    : `NEW RESIDENT: ${citizen.username} (${job.title}) moved into ${targetBuilding.name} (${regionTag})!`;

  return {
    ok: true,
    state: {
      ...state,
      buildings: nextBuildings,
      citizens: [...state.citizens, citizen],
      newsFeed: pushNews(
        state.newsFeed,
        headline,
        job.isEvil ? 'CRIME' : regionTag === 'Kisanpur Village' ? 'VILLAGE' : 'CITY',
        now
      ),
    },
    citizen,
    building: targetBuilding,
  };
}

export function spawnRandomCitizensBatch(
  state: CityState,
  count = 5,
  preferRegion?: 'city' | 'village',
  now = Date.now()
): { state: CityState; spawnedCount: number } {
  let curr = state;
  let spawned = 0;
  for (let i = 0; i < count; i++) {
    const seed = now + i * 7919 + curr.citizens.length * 131;
    const isFemale = seed % 2 === 1;
    const namePool = isFemale ? RANDOM_FIRST_NAMES_F : RANDOM_FIRST_NAMES_M;
    const baseName = namePool[seed % namePool.length];
    const suffix = (curr.citizens.length + i + 1).toString();
    const username = `@${baseName}${suffix}`;
    const regionChoice: 'city' | 'village' =
      preferRegion ?? (i % 2 === 0 ? 'village' : 'city');
    const candidateJobs =
      regionChoice === 'village'
        ? JOBS.filter((j) => isAgriculturalJob(j.id) || j.category === 'Small Business & Street Vendors')
        : JOBS;
    const job = candidateJobs[seed % candidateJobs.length] ?? JOBS[0];
    const structureType: Exclude<StructureType, 'mansion'> =
      regionChoice === 'village'
        ? seed % 3 === 0
          ? 'house'
          : 'cabin'
        : seed % 3 === 0
          ? 'tower'
          : seed % 2 === 0
            ? 'house'
            : 'cabin';

    const res = spawnCitizenAndStructure(
      curr,
      {
        username,
        gender: isFemale ? 'Female' : 'Male',
        structureType,
        plotId: 'auto',
        jobId: job.id,
        preferRegion: regionChoice,
      },
      now + i
    );
    if (res.ok) {
      curr = res.state;
      spawned++;
    }
  }
  return { state: curr, spawnedCount: spawned };
}

export interface FreeWillDecision {
  citizenId: string;
  thought: string;
  mood: BrainMood;
  activity: string;
  destination: BrainDestination;
  actionKind: CitizenActionKind;
  memory: string;
  socialPost?: string | null;
  replyToPostId?: string | null;
  replyText?: string | null;
  likePostId?: string | null;
  locationTag?: string;
}

export function applyWorldFreeWillBatch(
  state: CityState,
  decisions: FreeWillDecision[],
  now = Date.now()
): CityState {
  if (decisions.length === 0) return state;

  const byId = new Map<string, FreeWillDecision>();
  for (const d of decisions) byId.set(d.citizenId, d);

  let nextSocial = [...state.socialFeed];
  let nextNews = state.newsFeed;
  let brainCount = 0;

  const nextCitizens = state.citizens.map((c) => {
    const d = byId.get(c.id);
    if (!d || c.isDead) return c;
    brainCount++;
    const job = getJobById(c.jobId);

    // Optional new CityGram post from citizen's free will
    if (d.socialPost && d.socialPost.trim().length > 4) {
      const post: SocialPost = {
        id: `sp_${now}_${hashString(c.id + d.socialPost) % 99999}`,
        authorId: c.id,
        authorUsername: c.username,
        authorDisplayName: c.displayName,
        authorJobTitle: job.title,
        authorMood: d.mood,
        locationTag: d.locationTag || 'Live City & Kisanpur',
        text: d.socialPost.trim().slice(0, 260),
        likes: 1 + (hashString(d.socialPost) % 6),
        likedByMayor: false,
        comments: [],
        timestamp: now,
      };
      nextSocial = [post, ...nextSocial].slice(0, 50);
    }

    // Optional AI reply to another citizen's CityGram post
    if (d.replyToPostId && d.replyText && d.replyText.trim().length > 2) {
      nextSocial = nextSocial.map((post) => {
        if (post.id !== d.replyToPostId) return post;
        if (post.comments.some((cm) => cm.authorId === c.id && cm.text === d.replyText)) {
          return post;
        }
        return {
          ...post,
          likes: post.likes + 1,
          comments: [
            ...post.comments,
            {
              id: `sc_${now}_${hashString(c.id + post.id) % 99999}`,
              authorId: c.id,
              authorUsername: c.username,
              authorJobTitle: job.title,
              text: d.replyText!.trim().slice(0, 180),
              timestamp: now,
            },
          ].slice(-12),
        };
      });
    }

    // Optional like
    if (d.likePostId) {
      nextSocial = nextSocial.map((post) =>
        post.id === d.likePostId ? { ...post, likes: post.likes + 1 } : post
      );
    }

    return {
      ...c,
      brain: {
        ...c.brain,
        mood: d.mood,
        thought: d.thought,
        activity: d.activity,
        destination: d.destination,
        actionKind: d.actionKind,
        memories: [d.memory, ...c.brain.memories].slice(0, 8),
        lastThoughtAt: now,
      },
    };
  });

  if (brainCount === 0) return state;

  const first = decisions[0];
  const firstCit = state.citizens.find((c) => c.id === first.citizenId);
  if (firstCit) {
    nextNews = pushNews(
      nextNews,
      `FREE WILL (${firstCit.username}): "${first.thought.slice(0, 88)}"`,
      'AI',
      now
    );
  }

  return {
    ...state,
    aiBrainEvents: state.aiBrainEvents + brainCount,
    citizens: nextCitizens,
    socialFeed: nextSocial,
    newsFeed: nextNews,
  };
}

export function recordCitizenWorkIncome(
  state: CityState,
  citizenId: string,
  amount: number,
  workSummary: string,
  isHarvest = false,
  now = Date.now()
): CityState {
  const target = state.citizens.find((c) => c.id === citizenId);
  if (!target || target.isDead || amount <= 0) return state;

  const cleanAmt = Math.round(amount);
  const nextCitizens = state.citizens.map((c) =>
    c.id === citizenId
      ? {
          ...c,
          bankBalance: c.bankBalance + cleanAmt,
          totalEarned: c.totalEarned + cleanAmt,
          shiftsCompleted: c.shiftsCompleted + 1,
          brain: {
            ...c.brain,
            memories: [
              `Earned ${formatRupees(cleanAmt)} from ${workSummary}.`,
              ...c.brain.memories,
            ].slice(0, 8),
          },
        }
      : c
  );

  return {
    ...state,
    totalHarvests: isHarvest ? state.totalHarvests + 1 : state.totalHarvests,
    citizens: nextCitizens,
    newsFeed: isHarvest
      ? pushNews(
          state.newsFeed,
          `KISAN HARVEST: ${target.username} harvested ${workSummary} and earned ${formatRupees(cleanAmt)}!`,
          'VILLAGE',
          now
        )
      : state.newsFeed,
  };
}

export function recordTrainTripCompleted(
  state: CityState,
  citizenId: string,
  stationName: string,
  now = Date.now()
): CityState {
  const target = state.citizens.find((c) => c.id === citizenId);
  if (!target || target.isDead) return state;
  return {
    ...state,
    totalTrainTrips: state.totalTrainTrips + 1,
    citizens: state.citizens.map((c) =>
      c.id === citizenId
        ? {
            ...c,
            brain: {
              ...c.brain,
              memories: [`Rode the Express Train to ${stationName}.`, ...c.brain.memories].slice(0, 8),
            },
          }
        : c
    ),
    newsFeed: pushNews(
      state.newsFeed,
      `RAIL EXPRESS: ${target.username} arrived at ${stationName} by Intercity Train.`,
      'CITY',
      now
    ),
  };
}

export function createMayorSocialPost(
  state: CityState,
  text: string,
  now = Date.now()
): CityState {
  const clean = text.trim().slice(0, 260);
  if (!clean) return state;
  const mayor = state.citizens.find((c) => c.isVip) ?? state.citizens[0];
  const post: SocialPost = {
    id: `sp_mayor_${now}_${hashString(clean) % 9999}`,
    authorId: mayor?.id ?? 'c_pankaj_vip',
    authorUsername: mayor?.username ?? '@pankaj_tiwari.0',
    authorDisplayName: mayor?.displayName ?? 'Pankaj Tiwari',
    authorJobTitle: 'City Founder & Mayor',
    authorMood: 'Excited',
    locationTag: 'Tiwari Grand Mansion (Official Broadcast)',
    text: clean,
    likes: 1,
    likedByMayor: true,
    comments: [],
    timestamp: now,
  };
  return {
    ...state,
    socialFeed: [post, ...state.socialFeed].slice(0, 50),
    newsFeed: pushNews(state.newsFeed, `CITYGRAM VIP: ${post.authorUsername} posted: "${clean.slice(0, 72)}"`, 'VIP', now),
  };
}

export function toggleLikeSocialPost(state: CityState, postId: string): CityState {
  return {
    ...state,
    socialFeed: state.socialFeed.map((p) => {
      if (p.id !== postId) return p;
      const nextLiked = !p.likedByMayor;
      return {
        ...p,
        likedByMayor: nextLiked,
        likes: Math.max(0, p.likes + (nextLiked ? 1 : -1)),
      };
    }),
  };
}

export function addMayorCommentToPost(
  state: CityState,
  postId: string,
  text: string,
  now = Date.now()
): CityState {
  const clean = text.trim().slice(0, 180);
  if (!clean) return state;
  const mayor = state.citizens.find((c) => c.isVip);
  return {
    ...state,
    socialFeed: state.socialFeed.map((p) =>
      p.id === postId
        ? {
            ...p,
            comments: [
              ...p.comments,
              {
                id: `sc_mayor_${now}_${hashString(clean) % 9999}`,
                authorId: mayor?.id ?? 'c_pankaj_vip',
                authorUsername: mayor?.username ?? '@pankaj_tiwari.0',
                authorJobTitle: 'City Founder & Mayor',
                text: clean,
                timestamp: now,
              },
            ].slice(-12),
          }
        : p
    ),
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
              destination: isAgriculturalJob(validJob.id) ? 'farmlands' : 'work',
              actionKind: isAgriculturalJob(validJob.id) ? 'farming' : 'working',
              memories: [`Switched career to ${validJob.title}.`, ...c.brain.memories].slice(0, 8),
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
              memories: ['Revived at City General Hospital.', ...c.brain.memories].slice(0, 8),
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
    actionKind?: CitizenActionKind;
    memory: string;
    socialPost?: string | null;
    locationTag?: string;
  },
  now = Date.now()
): CityState {
  return applyWorldFreeWillBatch(
    state,
    [
      {
        citizenId,
        thought: decision.thought,
        mood: decision.mood,
        activity: decision.activity,
        destination: decision.destination,
        actionKind: decision.actionKind ?? 'working',
        memory: decision.memory,
        socialPost: decision.socialPost,
        locationTag: decision.locationTag,
      },
    ],
    now
  );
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
              memories: [result.memory, ...c.brain.memories].slice(0, 8),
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
          memories: [`Received ${formatRupees(amountPerCitizen)} Mayor bonus!`, ...c.brain.memories].slice(0, 8),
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
          memories: ['Healed at Mayor’s Free Medical Camp.', ...c.brain.memories].slice(0, 8),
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
              thought: 'What a grand City & Kisanpur Utsav celebration!',
            },
          }
    ),
    newsFeed: pushNews(
      state.newsFeed,
      'GRAND WORLD UTSAV: Mayor launched a festival across Live City & Kisanpur Village!',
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
      ? 'Gentle monsoon rain showers are nourishing Kisanpur crops and Live City!'
      : weather === 'leaves'
        ? 'Golden autumn leaves are drifting across Shahar avenues and Gaon farms!'
        : 'Clear skies have returned across Live City & Kisanpur.';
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
  | 'no_bank'
  | 'village'
  | 'city';

export function filterCitizens(
  citizens: CitizenRecord[],
  opts: {
    query?: string;
    jobCategory?: string;
    healthStatus?: CitizenHealthFilter;
    buildings?: BuildingRecord[];
  }
): CitizenRecord[] {
  const q = (opts.query ?? '').trim().toLowerCase();
  const cat = opts.jobCategory ?? 'All';
  const status = opts.healthStatus ?? 'all';
  const bMap = new Map<string, BuildingRecord>();
  for (const b of opts.buildings ?? []) bMap.set(b.id, b);

  return citizens.filter((c) => {
    const job = getJobById(c.jobId);
    if (cat !== 'All' && job.category !== cat) return false;

    const b = bMap.get(c.buildingId);
    const region = b ? PLOT_MAP[b.plotId]?.region ?? 'city' : 'city';

    if (status === 'healthy' && (c.isDead || c.illness !== 'Healthy')) return false;
    if (status === 'sick' && (c.isDead || c.illness === 'Healthy')) return false;
    if (status === 'deceased' && !c.isDead) return false;
    if (status === 'cremated' && !(c.isDead && c.isCremated)) return false;
    if (status === 'vip' && !c.isVip) return false;
    if (status === 'no_bank' && c.hasBankAccount) return false;
    if (status === 'village' && region !== 'village') return false;
    if (status === 'city' && region !== 'city') return false;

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
          totalEarned: typeof c.totalEarned === 'number' ? Math.max(0, c.totalEarned) : 0,
          shiftsCompleted: typeof c.shiftsCompleted === 'number' ? Math.max(0, c.shiftsCompleted) : 0,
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
            actionKind: typeof rawBrain.actionKind === 'string' ? rawBrain.actionKind : defaultBrain.actionKind,
            memories: Array.isArray(rawBrain.memories) ? rawBrain.memories.slice(0, 8) : defaultBrain.memories,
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
    const socialFeed: SocialPost[] = Array.isArray(parsed.socialFeed)
      ? parsed.socialFeed.filter(
          (p: unknown): p is SocialPost =>
            Boolean(p && typeof (p as SocialPost).text === 'string')
        )
      : createInitialCityState().socialFeed;
    const cremationLog: CremationRecord[] = Array.isArray(parsed.cremationLog)
      ? parsed.cremationLog.filter(
          (r: unknown): r is CremationRecord =>
            Boolean(r && typeof (r as CremationRecord).username === 'string')
        )
      : [];

    return {
      ok: true,
      state: {
        version: 4,
        buildings,
        citizens,
        isNight: Boolean(parsed.isNight),
        weather,
        newsFeed,
        socialFeed,
        cremationLog,
        aiBrainEvents: typeof parsed.aiBrainEvents === 'number' ? parsed.aiBrainEvents : 0,
        healsCount: typeof parsed.healsCount === 'number' ? parsed.healsCount : 0,
        festivalCount: typeof parsed.festivalCount === 'number' ? parsed.festivalCount : 0,
        totalHarvests: typeof parsed.totalHarvests === 'number' ? parsed.totalHarvests : 0,
        totalTrainTrips: typeof parsed.totalTrainTrips === 'number' ? parsed.totalTrainTrips : 0,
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
