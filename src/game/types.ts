export type Gender = 'Male' | 'Female';

export type StructureType = 'cabin' | 'house' | 'tower' | 'mansion';

export type SimSpeed = 0 | 1 | 2;

export type WeatherMode = 'clear' | 'rain' | 'leaves';

export type LandmarkId =
  | 'police_station'
  | 'hospital'
  | 'bank'
  | 'media_house'
  | 'mansion'
  | 'cremation_ground';

export type BrainMood =
  | 'Happy'
  | 'Focused'
  | 'Stressed'
  | 'Excited'
  | 'Mischievous'
  | 'Grateful'
  | 'Tired'
  | 'Alert';

export type BrainDestination =
  | 'home'
  | 'work'
  | 'park'
  | 'bank'
  | 'hospital'
  | 'police_station'
  | 'media_house'
  | 'mansion'
  | 'cremation_ground'
  | 'avenue';

export interface CitizenChatEntry {
  role: 'mayor' | 'citizen';
  text: string;
  timestamp: number;
}

export interface CitizenBrainState {
  personality: string;
  mood: BrainMood;
  thought: string;
  activity: string;
  destination: BrainDestination;
  memories: string[];
  chatHistory: CitizenChatEntry[];
  lastThoughtAt: number | null;
}

export type JobCategory =
  | 'Small Business & Street Vendors'
  | 'Emergency & Civic'
  | 'Police & Law Force'
  | 'Underworld & Evil Roles'
  | 'Agriculture & Labor'
  | 'Transport & Commercial'
  | 'Food & Hospitality'
  | 'Tech, Media & Arts';

export type HatStyle =
  | 'none'
  | 'cap'
  | 'police'
  | 'farmer'
  | 'chef'
  | 'hardhat'
  | 'turban'
  | 'doctor'
  | 'beanie'
  | 'crown'
  | 'bandana';

export type PropStyle =
  | 'tea-stall'
  | 'iron-cart'
  | 'kirana-stall'
  | 'veg-cart'
  | 'food-cart'
  | 'flower-stall'
  | 'police-booth'
  | 'clinic-tent'
  | 'farm-patch'
  | 'workshop-bench'
  | 'kiosk-desk'
  | 'music-busker'
  | 'bakery-stand'
  | 'barber-stand'
  | 'loot-stash';

export interface JobDefinition {
  id: string;
  title: string;
  category: JobCategory;
  outfitColor: string;
  accentColor: string;
  hat: HatStyle;
  prop: PropStyle;
  isEvil?: boolean;
}

export interface PlotDefinition {
  id: number;
  label: string;
  x: number;
  z: number;
  facingAngle: number;
  workX: number;
  workZ: number;
  zone: 'Residential' | 'Market' | 'Riverside' | 'Central' | 'Estate';
}

export interface BuildingRecord {
  id: string;
  plotId: number;
  type: StructureType;
  name: string;
  roofColor: string;
  wallColor: string;
  createdAt: number;
}

export type DeathCause =
  | 'Sudden Heart Attack'
  | 'Hit by Speeding Car'
  | 'Hit by Auto-Rickshaw'
  | 'High-Voltage Electric Shock'
  | 'Choked on Spicy Street Chaat'
  | 'Underworld Ambush'
  | 'Fell from Terrace Balcony'
  | 'Severe Heatstroke'
  | 'Snake Bite in Central Park';

export interface CitizenRecord {
  id: string;
  username: string;
  displayName?: string;
  gender: Gender;
  buildingId: string;
  flatNumber: number;
  jobId: string;
  mateId: string | null;
  skinTone: string;
  hairColor: string;
  createdAt: number;
  // Financial & Health & Life State
  hasBankAccount: boolean;
  accountNumber: string;
  bankBalance: number;
  illness: string; // 'Healthy' or specific illness/bimari
  isDead: boolean;
  causeOfDeath: DeathCause | null;
  diedAt: number | null;
  isCremated: boolean;
  crematedAt: number | null;
  isVip?: boolean;
  // Individual Gemini AI Brain
  brain: CitizenBrainState;
}

export interface CremationRecord {
  id: string;
  citizenId: string;
  username: string;
  displayName?: string;
  causeOfDeath: DeathCause;
  crematedAt: number;
}

export interface NewsBroadcast {
  id: string;
  headline: string;
  category: 'BREAKING' | 'CRIME' | 'BANK' | 'CITY' | 'WEATHER' | 'VIP' | 'AI';
  timestamp: number;
}

export interface CitizenLiveTelemetry {
  citizenId: string;
  activity: string;
  zone: string;
  x: number;
  z: number;
}

export type AmbulancePhase =
  | 'idle'
  | 'en_route'
  | 'loading'
  | 'to_cremation'
  | 'cremating'
  | 'returning';

export interface AmbulanceTelemetry {
  phase: AmbulancePhase;
  citizenId: string | null;
  citizenName: string | null;
}

export interface CityState {
  version: number;
  buildings: BuildingRecord[];
  citizens: CitizenRecord[];
  isNight: boolean;
  weather: WeatherMode;
  newsFeed: NewsBroadcast[];
  cremationLog: CremationRecord[];
  aiBrainEvents: number;
  healsCount: number;
  festivalCount: number;
}

export interface CityStats {
  houses: number;
  cabins: number;
  redRoofHouses: number;
  towers: number;
  mansions: number;
  population: number;
  aliveCount: number;
  deadCount: number;
  crematedCount: number;
  awaitingAmbulanceCount: number;
  occupiedPlots: number;
  totalPlots: number;
  pairedCouples: number;
  totalBankDeposits: number;
  bankAccountHolders: number;
  aiBrainEvents: number;
}

export type InspectorSelection =
  | { kind: 'citizen'; id: string }
  | { kind: 'building'; id: string }
  | { kind: 'plot'; plotId: number }
  | { kind: 'landmark'; landmarkId: LandmarkId }
  | null;
