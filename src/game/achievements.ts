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
  { minXp: 400, title: 'Town Councillor' },
  { minXp: 850, title: 'City Mayor' },
  { minXp: 1400, title: 'Metro Governor' },
  { minXp: 2100, title: 'World Architect Emperor' },
];

export function evaluateAchievements(state: CityState): MayorMilestoneSummary {
  const stats = getCityStats(state);
  const policeCount = state.citizens.filter(
    (c) => !c.isDead && getJobById(c.jobId).category === 'Police & Law Force'
  ).length;
  const evilCount = state.citizens.filter(
    (c) => !c.isDead && Boolean(getJobById(c.jobId).isEvil)
  ).length;
  const medCount = state.citizens.filter(
    (c) =>
      !c.isDead &&
      ['doctor', 'chief_surgeon', 'cardiologist', 'nurse', 'head_nurse', 'ambulance_driver', 'paramedic'].includes(
        c.jobId
      )
  ).length;
  const distinctJobs = new Set(state.citizens.map((c) => c.jobId)).size;
  const totalBuildings = state.buildings.length;

  const defs: Array<Omit<AchievementItem, 'unlocked'>> = [
    {
      id: 'pop_24',
      title: 'Twin-World Founders',
      description: 'Have 24 living citizens across Live City & Kisanpur Village.',
      category: 'Population',
      xp: 90,
      current: stats.aliveCount,
      target: 24,
    },
    {
      id: 'pop_35',
      title: 'Thriving District',
      description: 'Grow your living population to 35 residents.',
      category: 'Population',
      xp: 150,
      current: stats.aliveCount,
      target: 35,
    },
    {
      id: 'pop_50',
      title: 'Living Megapolis',
      description: 'Reach 50 living citizens roaming City, Highways & Village.',
      category: 'Population',
      xp: 240,
      current: stats.aliveCount,
      target: 50,
    },
    {
      id: 'village_8',
      title: 'Kisanpur Pride',
      description: 'Host 8+ farmers & rural artisans in Kisanpur Village.',
      category: 'Population',
      xp: 110,
      current: stats.villagePopulation,
      target: 8,
    },
    {
      id: 'jobs_18',
      title: 'Skill India Hub',
      description: 'Have citizens working across 18 different professions.',
      category: 'Population',
      xp: 110,
      current: distinctJobs,
      target: 18,
    },
    {
      id: 'bld_15',
      title: 'Twin-Region Skyline',
      description: 'Construct 15 structures across Shahar and Gaon.',
      category: 'Buildings',
      xp: 100,
      current: totalBuildings,
      target: 15,
    },
    {
      id: 'bld_22',
      title: 'Grand Urbanizer',
      description: 'Fill 22 plots with Cabins, Houses, Towers, and Mansion.',
      category: 'Buildings',
      xp: 160,
      current: totalBuildings,
      target: 22,
    },
    {
      id: 'towers_3',
      title: 'High-Rise Architect',
      description: 'Build at least 3 High-Rise Towers for shared flats.',
      category: 'Buildings',
      xp: 130,
      current: stats.towers,
      target: 3,
    },
    {
      id: 'vip_mansion',
      title: 'Royal Estate Host',
      description: 'Maintain Tiwari Grand Mansion for @pankaj_tiwari.0.',
      category: 'Buildings',
      xp: 70,
      current: stats.mansions,
      target: 1,
    },
    {
      id: 'harvest_3',
      title: 'Green Revolution',
      description: 'Complete 3 real crop harvests across Kisanpur Farmlands.',
      category: 'Economy',
      xp: 130,
      current: state.totalHarvests,
      target: 3,
    },
    {
      id: 'bank_accounts_20',
      title: 'Financial Inclusion',
      description: 'Open City Bank accounts for at least 20 citizens.',
      category: 'Economy',
      xp: 100,
      current: stats.bankAccountHolders,
      target: 20,
    },
    {
      id: 'vault_3cr',
      title: 'Crorepati Vault',
      description: 'Grow Live City Central Bank total deposits to ₹3 Crore.',
      category: 'Economy',
      xp: 150,
      current: stats.totalBankDeposits,
      target: 30000000,
    },
    {
      id: 'train_trips_3',
      title: 'Indian Railways Express',
      description: 'Complete 3 Intercity Train passenger trips between Shahar & Gaon.',
      category: 'Civic',
      xp: 130,
      current: state.totalTrainTrips,
      target: 3,
    },
    {
      id: 'couples_2',
      title: 'City of Love',
      description: 'Pair at least 2 happy couples sharing homes.',
      category: 'Civic',
      xp: 90,
      current: stats.pairedCouples,
      target: 2,
    },
    {
      id: 'police_3',
      title: 'Iron Law & Order',
      description: 'Deploy 3 active Police officers protecting City & Highways.',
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
      description: 'Track active Underworld suspects across the world.',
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
      xp: 120,
      current: state.cremationLog.length,
      target: 1,
    },
    {
      id: 'citygram_6',
      title: 'Viral on CityGram',
      description: 'Reach 6 posts on the live in-world CityGram social feed.',
      category: 'AI & World',
      xp: 120,
      current: state.socialFeed.length,
      target: 6,
    },
    {
      id: 'ai_first_thought',
      title: 'Free Will Awakened',
      description: 'Record your first autonomous Gemini AI citizen decision.',
      category: 'AI & World',
      xp: 100,
      current: state.aiBrainEvents,
      target: 1,
    },
    {
      id: 'ai_15_minds',
      title: 'Sentient Virtual World',
      description: 'Record 15 autonomous Gemini AI free-will thoughts & chats.',
      category: 'AI & World',
      xp: 180,
      current: state.aiBrainEvents,
      target: 15,
    },
    {
      id: 'festival_host',
      title: 'Grand Utsav Mayor',
      description: 'Host a World Festival celebration across City & Village.',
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
