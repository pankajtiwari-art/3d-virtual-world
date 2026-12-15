import { getJobById } from '../data/jobs';
import { getCityStats } from './cityStore';
import { CityState } from './types';

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  category: 'Population' | 'Buildings' | 'Economy' | 'Civic' | 'AI & World';
  xp: number;
  current: number;
  target: number;
  unlocked: boolean;
}

export interface MayorMilestoneSummary {
  achievements: AchievementItem[];
  unlockedCount: number;
  totalCount: number;
  totalXp: number;
  mayorRank: string;
  nextRankName: string | null;
  nextRankXp: number | null;
  rankProgressPct: number;
}

const MAYOR_RANKS: Array<{ minXp: number; title: string }> = [
  { minXp: 0, title: 'Village Sarpanch' },
  { minXp: 250, title: 'Town Councillor' },
  { minXp: 550, title: 'City Mayor' },
  { minXp: 900, title: 'Metro Governor' },
  { minXp: 1350, title: 'Smart City Emperor' },
];

export function evaluateAchievements(state: CityState): MayorMilestoneSummary {
  const stats = getCityStats(state);
  const policeCount = state.citizens.filter(
    (c) => !c.isDead && getJobById(c.jobId).category === 'Police & Law Force'
  ).length;
  const evilCount = state.citizens.filter(
    (c) => !c.isDead && Boolean(getJobById(c.jobId).isEvil)
  ).length;
  const medCount = state.citizens.filter((c) =>
    !c.isDead &&
    ['doctor', 'chief_surgeon', 'cardiologist', 'nurse', 'head_nurse', 'ambulance_driver', 'paramedic'].includes(
      c.jobId
    )
  ).length;
  const distinctJobs = new Set(state.citizens.map((c) => c.jobId)).size;
  const totalBuildings = state.buildings.length;

  const defs: Array<Omit<AchievementItem, 'unlocked'>> = [
    {
      id: 'pop_10',
      title: 'Growing Mohalla',
      description: 'Reach 10 living citizens in Live City.',
      category: 'Population',
      xp: 80,
      current: stats.aliveCount,
      target: 10,
    },
    {
      id: 'pop_15',
      title: 'Bustling Township',
      description: 'Grow your living population to 15 citizens.',
      category: 'Population',
      xp: 120,
      current: stats.aliveCount,
      target: 15,
    },
    {
      id: 'pop_25',
      title: 'Metro Megacity',
      description: 'Reach 25 living citizens strolling across the city.',
      category: 'Population',
      xp: 200,
      current: stats.aliveCount,
      target: 25,
    },
    {
      id: 'jobs_10',
      title: 'Skill India Hub',
      description: 'Have citizens working across 10 different professions.',
      category: 'Population',
      xp: 90,
      current: distinctJobs,
      target: 10,
    },
    {
      id: 'bld_8',
      title: 'Skyline Starter',
      description: 'Construct 8 total structures across city plots.',
      category: 'Buildings',
      xp: 80,
      current: totalBuildings,
      target: 8,
    },
    {
      id: 'bld_12',
      title: 'Urban Developer',
      description: 'Fill 12 plots with Cabins, Houses, Towers, and Mansion.',
      category: 'Buildings',
      xp: 130,
      current: totalBuildings,
      target: 12,
    },
    {
      id: 'towers_2',
      title: 'High-Rise Architect',
      description: 'Build at least 2 High-Rise Towers for shared flats.',
      category: 'Buildings',
      xp: 110,
      current: stats.towers,
      target: 2,
    },
    {
      id: 'cabins_2',
      title: 'Cozy Timber Row',
      description: 'Have at least 2 Wooden Cabins built from Likes.',
      category: 'Buildings',
      xp: 75,
      current: stats.cabins,
      target: 2,
    },
    {
      id: 'vip_mansion',
      title: 'Royal Estate Host',
      description: 'Maintain Tiwari Grand Mansion for @pankaj_tiwari.0.',
      category: 'Buildings',
      xp: 60,
      current: stats.mansions,
      target: 1,
    },
    {
      id: 'bank_accounts_9',
      title: 'Financial Inclusion',
      description: 'Open City Bank accounts for at least 9 citizens.',
      category: 'Economy',
      xp: 90,
      current: stats.bankAccountHolders,
      target: 9,
    },
    {
      id: 'vault_3cr',
      title: 'Crorepati Vault',
      description: 'Grow Live City Central Bank total deposits to ₹3 Crore.',
      category: 'Economy',
      xp: 140,
      current: stats.totalBankDeposits,
      target: 30000000,
    },
    {
      id: 'couples_2',
      title: 'City of Love',
      description: 'Pair at least 2 happy couples sharing homes.',
      category: 'Civic',
      xp: 85,
      current: stats.pairedCouples,
      target: 2,
    },
    {
      id: 'police_3',
      title: 'Iron Law & Order',
      description: 'Deploy 3 active Police officers from Constable to Commissioner.',
      category: 'Civic',
      xp: 95,
      current: policeCount,
      target: 3,
    },
    {
      id: 'hospital_3',
      title: 'Lifesaver Ward',
      description: 'Staff City General Hospital with 3 medical professionals.',
      category: 'Civic',
      xp: 95,
      current: medCount,
      target: 3,
    },
    {
      id: 'heals_2',
      title: 'Swasth Nagar',
      description: 'Heal or revive at least 2 citizens via City Hospital.',
      category: 'Civic',
      xp: 100,
      current: state.healsCount,
      target: 2,
    },
    {
      id: 'underworld_watch',
      title: 'Underworld Watch',
      description: 'Track at least 1 active Underworld suspect in the city.',
      category: 'Civic',
      xp: 60,
      current: evilCount,
      target: 1,
    },
    {
      id: 'moksha_dignity',
      title: 'Shanti Dham Dignity',
      description: 'Complete an Ambulance pickup & sacred cremation at Shanti Dham.',
      category: 'Civic',
      xp: 110,
      current: state.cremationLog.length,
      target: 1,
    },
    {
      id: 'ai_first_thought',
      title: 'Awakened Minds',
      description: 'Trigger a citizen’s individual Gemini AI Brain thought or chat.',
      category: 'AI & World',
      xp: 100,
      current: state.aiBrainEvents,
      target: 1,
    },
    {
      id: 'ai_5_minds',
      title: 'Sentient Metropolis',
      description: 'Record 5 Gemini AI Brain thoughts or Mayor conversations.',
      category: 'AI & World',
      xp: 160,
      current: state.aiBrainEvents,
      target: 5,
    },
    {
      id: 'festival_host',
      title: 'Grand Utsav Mayor',
      description: 'Host a City Festival celebration for all residents.',
      category: 'AI & World',
      xp: 90,
      current: state.festivalCount,
      target: 1,
    },
  ];

  const achievements: AchievementItem[] = defs.map((d) => ({
    ...d,
    unlocked: d.current >= d.target,
  }));

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const totalXp = achievements.reduce((sum, a) => sum + (a.unlocked ? a.xp : 0), 0);

  let currentRankIdx = 0;
  for (let i = 0; i < MAYOR_RANKS.length; i++) {
    if (totalXp >= MAYOR_RANKS[i].minXp) currentRankIdx = i;
  }
  const currentRank = MAYOR_RANKS[currentRankIdx];
  const nextRank = MAYOR_RANKS[currentRankIdx + 1] ?? null;

  const rankProgressPct = nextRank
    ? Math.min(
        100,
        Math.round(((totalXp - currentRank.minXp) / (nextRank.minXp - currentRank.minXp)) * 100)
      )
    : 100;

  return {
    achievements,
    unlockedCount,
    totalCount: achievements.length,
    totalXp,
    mayorRank: currentRank.title,
    nextRankName: nextRank ? nextRank.title : null,
    nextRankXp: nextRank ? nextRank.minXp : null,
    rankProgressPct,
  };
}
