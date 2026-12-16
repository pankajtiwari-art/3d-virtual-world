export type Gender = 'Male' | 'Female';

export type StructureType = 'cabin' | 'house' | 'tower' | 'mansion';

export type SimSpeed = 0 | 1 | 2;

export type WeatherMode = 'clear' | 'rain' | 'leaves';

export type FollowCameraMode = 'iso' | 'close' | 'orbit';

export type WorldRegion = 'city' | 'highway' | 'village' | 'farmland' | 'train';

export type LandmarkId =
  | 'police_station'
  | 'hospital'
  | 'bank'
  | 'media_house'
  | 'mansion'
  | 'cremation_ground'
  | 'city_station'
  | 'village_station'
  | 'village_chaupal'
  | 'kisan_mandi';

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
  | 'avenue'
  | 'city_station'
  | 'village_station'
  | 'village_chaupal'
  | 'kisan_mandi'
  | 'farmlands';

export type CitizenActionKind =
  | 'working'
  | 'farming'
  | 'commuting_train'
  | 'socializing'
  | 'shopping'
  | 'resting'
  | 'patrolling'
  | 'roaming';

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
  actionKind: CitizenActionKind;
  memories: string[];
  chatHistory: CitizenChatEntry[];
  lastThoughtAt: number | null;
}

export interface SocialComment {
  id: string;
  authorId: string;
  authorUsername: string;
  authorJobTitle: string;
  text: string;
  timestamp: number;
}

export interface SocialPost {
  id: string;
  authorId: string;
  authorUsername: string;
  authorDisplayName?: string;
  authorJobTitle: string;
  authorMood: BrainMood;
  locationTag: string;
  text: string;
  likes: number;
  likedByMayor: boolean;
  comments: SocialComment[];
  timestamp: number;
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
  zone: 'Residential' | 'Market' | 'Riverside' | 'Central' | 'Estate' | 'Village';
  region: 'city' | 'village';
}

export interface FarmlandDefinition {
  id: string;
  name: string;
  cropType: 'wheat' | 'paddy' | 'mustard' | 'sugarcane' | 'vegetables' | 'pasture';
  x: number;
  z: number;
  width: number;
  depth: number;
  workX: number;
  workZ: number;
  yieldPerHarvest: number;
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
  // Financial & Work & Health & Life State
  hasBankAccount: boolean;
  accountNumber: string;
  bankBalance: number;
  totalEarned: number;
  shiftsCompleted: number;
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
  category: 'BREAKING' | 'CRIME' | 'BANK' | 'CITY' | 'WEATHER' | 'VIP' | 'AI' | 'VILLAGE';
  timestamp: number;
}

export interface CitizenLiveTelemetry {
  citizenId: string;
  activity: string;
  zone: string;
  region: WorldRegion;
  x: number;
  z: number;
  workProgress: number; // 0..100
  onTrain: boolean;
}

export type TrainPhase =
  | 'moving_to_village'
  | 'boarding_village'
  | 'moving_to_city'
  | 'boarding_city';

export interface TrainTelemetry {
  phase: TrainPhase;
  stationName: string;
  nextStationName: string;
  passengersOnboard: number;
  passengerNames: string[];
  dwellRemaining: number;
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
  socialFeed: SocialPost[];
  cremationLog: CremationRecord[];
  aiBrainEvents: number;
  healsCount: number;
  festivalCount: number;
  totalHarvests: number;
  totalTrainTrips: number;
}

export interface CityStats {
  houses: number;
  cabins: number;
  redRoofHouses: number;
  towers: number;
  mansions: number;
  population: number;
  cityPopulation: number;
  villagePopulation: number;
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
  socialPostsCount: number;
  totalHarvests: number;
  totalTrainTrips: number;
}

export type InspectorSelection =
  | { kind: 'citizen'; id: string }
  | { kind: 'building'; id: string }
  | { kind: 'plot'; plotId: number }
  | { kind: 'landmark'; landmarkId: LandmarkId }
  | null;
