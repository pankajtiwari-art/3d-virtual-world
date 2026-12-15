export type Gender = 'Male' | 'Female';

export type StructureType = 'cabin' | 'house' | 'tower';

export type SimSpeed = 0 | 1 | 2;

export type JobCategory =
  | 'Small Business & Street Vendors'
  | 'Emergency & Civic'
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
  | 'crown';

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
  | 'barber-stand';

export interface JobDefinition {
  id: string;
  title: string;
  category: JobCategory;
  outfitColor: string;
  accentColor: string;
  hat: HatStyle;
  prop: PropStyle;
}

export interface PlotDefinition {
  id: number;
  label: string;
  x: number;
  z: number;
  facingAngle: number;
  workX: number;
  workZ: number;
  zone: 'Residential' | 'Market' | 'Riverside' | 'Central';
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

export interface CitizenRecord {
  id: string;
  username: string;
  gender: Gender;
  buildingId: string;
  flatNumber: number; // 1 for cabin/house, 1..N for tower
  jobId: string;
  mateId: string | null;
  skinTone: string;
  hairColor: string;
  createdAt: number;
}

export interface CityState {
  version: number;
  buildings: BuildingRecord[];
  citizens: CitizenRecord[];
  isNight: boolean;
}

export interface CityStats {
  houses: number; // Cabins + Red-Roof Houses
  cabins: number;
  redRoofHouses: number;
  towers: number;
  population: number;
  occupiedPlots: number;
  totalPlots: number;
  pairedCouples: number;
}

export type InspectorSelection =
  | { kind: 'citizen'; id: string }
  | { kind: 'building'; id: string }
  | { kind: 'plot'; plotId: number }
  | null;
