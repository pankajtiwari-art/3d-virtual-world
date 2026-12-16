import { FarmlandDefinition, LandmarkId, PlotDefinition, WorldRegion } from './types';

// Urban City grid road coordinates (Shahar)
export const ROAD_COORDS = [-28, 0, 28] as const;
export const ROAD_WIDTH = 7.2;
export const SIDEWALK_WIDTH = 1.6;
export const LANE_OFFSET = 1.7;

// 3 Scenic Highway Connectors joining Shahar (x=28) <-> Kisanpur Village (x=160)
export const HIGHWAY_Z_COORDS = [-28, 0, 28] as const;
export const HIGHWAY_START_X = 28;
export const HIGHWAY_END_X = 160;
export const HIGHWAY_MID_X = 94;

// Rural Village lane coordinates (Kisanpur Gaon)
export const VILLAGE_X_ROADS = [160, 192] as const;
export const VILLAGE_Z_ROADS = [-28, 0, 28] as const;

// World dimensions (~640x640 terrain — ~50x larger area than original 90x90 block!)
export const WORLD_GROUND_SIZE = 720;
export const WORLD_CENTER_X = 100;
export const WORLD_CENTER_Z = 0;

export interface LandmarkLocation {
  id: LandmarkId;
  name: string;
  subtitle: string;
  region: 'city' | 'village';
  x: number;
  z: number;
  facingAngle: number;
  visitX: number;
  visitZ: number;
}

export const CITY_LANDMARKS: LandmarkLocation[] = [
  {
    id: 'police_station',
    name: 'City Police Station',
    subtitle: 'Constable to Commissioner HQ',
    region: 'city',
    x: -18,
    z: -36.5,
    facingAngle: 0,
    visitX: -18,
    visitZ: -32.2,
  },
  {
    id: 'hospital',
    name: 'City General Hospital',
    subtitle: '24/7 Emergency, Doctors & Nurses',
    region: 'city',
    x: 12,
    z: -36.5,
    facingAngle: 0,
    visitX: 12,
    visitZ: -32.2,
  },
  {
    id: 'bank',
    name: 'Live City Central Bank',
    subtitle: 'Citizen Accounts & Vault Ledger',
    region: 'city',
    x: -36.5,
    z: -10,
    facingAngle: Math.PI / 2,
    visitX: -32.2,
    visitZ: -10,
  },
  {
    id: 'media_house',
    name: 'LCB 24×7 Media House',
    subtitle: 'Live City Broadcast Studio',
    region: 'city',
    x: -36.5,
    z: 14,
    facingAngle: Math.PI / 2,
    visitX: -32.2,
    visitZ: 14,
  },
  {
    id: 'mansion',
    name: 'Tiwari Grand Mansion',
    subtitle: 'VIP Estate of Pankaj Tiwari (@pankaj_tiwari.0)',
    region: 'city',
    x: 11,
    z: 37.5,
    facingAngle: Math.PI,
    visitX: 11,
    visitZ: 32.2,
  },
  {
    id: 'cremation_ground',
    name: 'Shanti Dham Moksha Ghat',
    subtitle: 'Sacred Riverside Cremation Ground & Memorial',
    region: 'city',
    x: 38.5,
    z: 18,
    facingAngle: -Math.PI / 2,
    visitX: 33.2,
    visitZ: 18,
  },
  {
    id: 'city_station',
    name: 'Live City Central Junction',
    subtitle: 'Intercity Express Rail Terminal (Shahar Stop)',
    region: 'city',
    x: 2,
    z: -56.5,
    facingAngle: 0,
    visitX: 2,
    visitZ: -50.8,
  },
  {
    id: 'village_station',
    name: 'Kisanpur Gram Station',
    subtitle: 'Village Rail Halt & Farmers Express Stop',
    region: 'village',
    x: 174,
    z: -56.5,
    facingAngle: 0,
    visitX: 174,
    visitZ: -50.8,
  },
  {
    id: 'village_chaupal',
    name: 'Kisanpur Gram Chaupal',
    subtitle: 'Banyan Tree Panchayat Square & Village Well',
    region: 'village',
    x: 176,
    z: 0,
    facingAngle: 0,
    visitX: 176,
    visitZ: 6.5,
  },
  {
    id: 'kisan_mandi',
    name: 'Kisan Mandi & Dairy Co-op',
    subtitle: 'Grain Harvest Market & Fresh Milk Depot',
    region: 'village',
    x: 176,
    z: 39.5,
    facingAngle: Math.PI,
    visitX: 176,
    visitZ: 33.0,
  },
];

export const LANDMARK_MAP: Record<LandmarkId, LandmarkLocation> = Object.fromEntries(
  CITY_LANDMARKS.map((l) => [l.id, l])
) as Record<LandmarkId, LandmarkLocation>;

export const FARMLANDS: FarmlandDefinition[] = [
  {
    id: 'farm_wheat',
    name: 'Golden Wheat Field #1',
    cropType: 'wheat',
    x: 224,
    z: -48,
    width: 34,
    depth: 26,
    workX: 214,
    workZ: -44,
    yieldPerHarvest: 4800,
  },
  {
    id: 'farm_paddy',
    name: 'Emerald Paddy Terrace #2',
    cropType: 'paddy',
    x: 264,
    z: -48,
    width: 34,
    depth: 26,
    workX: 256,
    workZ: -44,
    yieldPerHarvest: 5400,
  },
  {
    id: 'farm_mustard',
    name: 'Sarson Mustard Blossom #3',
    cropType: 'mustard',
    x: 224,
    z: 0,
    width: 34,
    depth: 26,
    workX: 214,
    workZ: 2,
    yieldPerHarvest: 4500,
  },
  {
    id: 'farm_sugarcane',
    name: 'Tall Sugarcane Plantation #4',
    cropType: 'sugarcane',
    x: 264,
    z: 0,
    width: 34,
    depth: 26,
    workX: 256,
    workZ: 2,
    yieldPerHarvest: 6200,
  },
  {
    id: 'farm_veg',
    name: 'Organic Sabzi & Marigold Farm #5',
    cropType: 'vegetables',
    x: 224,
    z: 48,
    width: 34,
    depth: 26,
    workX: 214,
    workZ: 44,
    yieldPerHarvest: 4200,
  },
  {
    id: 'farm_pasture',
    name: 'Kisanpur Dairy Pasture & Orchard #6',
    cropType: 'pasture',
    x: 264,
    z: 48,
    width: 34,
    depth: 26,
    workX: 254,
    workZ: 44,
    yieldPerHarvest: 5100,
  },
];

export const CITY_PLOTS: PlotDefinition[] = [
  // ================= LIVE CITY (SHAHAR) PLOTS #1 - #21 =================
  // NW Block (Plots 1 - 4)
  { id: 1, label: 'Plot #1', x: -19, z: -19, facingAngle: Math.PI, workX: -19, workZ: -23.5, zone: 'Residential', region: 'city' },
  { id: 2, label: 'Plot #2', x: -9, z: -19, facingAngle: Math.PI, workX: -9, workZ: -23.5, zone: 'Residential', region: 'city' },
  { id: 3, label: 'Plot #3', x: -19, z: -9, facingAngle: 0, workX: -19, workZ: -4.5, zone: 'Market', region: 'city' },
  { id: 4, label: 'Plot #4', x: -9, z: -9, facingAngle: 0, workX: -9, workZ: -4.5, zone: 'Central', region: 'city' },

  // NE Block (Plots 5 - 7; East side has Central Park)
  { id: 5, label: 'Plot #5', x: 9, z: -19, facingAngle: Math.PI, workX: 9, workZ: -23.5, zone: 'Central', region: 'city' },
  { id: 6, label: 'Plot #6', x: 19, z: -19, facingAngle: Math.PI, workX: 19, workZ: -23.5, zone: 'Riverside', region: 'city' },
  { id: 7, label: 'Plot #7', x: 9, z: -9, facingAngle: 0, workX: 9, workZ: -4.5, zone: 'Central', region: 'city' },

  // SW Block (Plots 8 - 11)
  { id: 8, label: 'Plot #8', x: -19, z: 9, facingAngle: Math.PI, workX: -19, workZ: 4.5, zone: 'Market', region: 'city' },
  { id: 9, label: 'Plot #9', x: -9, z: 9, facingAngle: Math.PI, workX: -9, workZ: 4.5, zone: 'Central', region: 'city' },
  { id: 10, label: 'Plot #10', x: -19, z: 19, facingAngle: 0, workX: -19, workZ: 23.5, zone: 'Residential', region: 'city' },
  { id: 11, label: 'Plot #11', x: -9, z: 19, facingAngle: 0, workX: -9, workZ: 23.5, zone: 'Market', region: 'city' },

  // SE Block (Plots 12 - 15)
  { id: 12, label: 'Plot #12', x: 9, z: 9, facingAngle: Math.PI, workX: 9, workZ: 4.5, zone: 'Central', region: 'city' },
  { id: 13, label: 'Plot #13', x: 19, z: 9, facingAngle: Math.PI, workX: 19, workZ: 4.5, zone: 'Riverside', region: 'city' },
  { id: 14, label: 'Plot #14', x: 9, z: 19, facingAngle: 0, workX: 9, workZ: 23.5, zone: 'Central', region: 'city' },
  { id: 15, label: 'Plot #15', x: 19, z: 19, facingAngle: 0, workX: 19, workZ: 23.5, zone: 'Riverside', region: 'city' },

  // Additional Outer City Plots (Plots 16 - 20)
  { id: 16, label: 'Plot #16', x: -7, z: -36.5, facingAngle: 0, workX: -7, workZ: -32.2, zone: 'Market', region: 'city' },
  { id: 17, label: 'Plot #17', x: -18, z: 36.5, facingAngle: Math.PI, workX: -18, workZ: 32.2, zone: 'Residential', region: 'city' },
  { id: 18, label: 'Plot #18', x: -7, z: 36.5, facingAngle: Math.PI, workX: -7, workZ: 32.2, zone: 'Market', region: 'city' },
  { id: 19, label: 'Plot #19', x: -36.5, z: -21, facingAngle: Math.PI / 2, workX: -32.2, workZ: -21, zone: 'Residential', region: 'city' },
  { id: 20, label: 'Plot #20', x: -36.5, z: 24, facingAngle: Math.PI / 2, workX: -32.2, workZ: 24, zone: 'Residential', region: 'city' },
  // Special VIP Mansion Plot #21 (Tiwari Grand Mansion)
  { id: 21, label: 'VIP Estate #21', x: 11, z: 37.5, facingAngle: Math.PI, workX: 11, workZ: 32.2, zone: 'Estate', region: 'city' },

  // ================= KISANPUR GAON (VILLAGE) PLOTS #22 - #33 =================
  { id: 22, label: 'Gaon Plot #22', x: 170, z: -18, facingAngle: Math.PI, workX: 170, workZ: -23.5, zone: 'Village', region: 'village' },
  { id: 23, label: 'Gaon Plot #23', x: 182, z: -18, facingAngle: Math.PI, workX: 182, workZ: -23.5, zone: 'Village', region: 'village' },
  { id: 24, label: 'Gaon Plot #24', x: 170, z: 18, facingAngle: 0, workX: 170, workZ: 23.5, zone: 'Village', region: 'village' },
  { id: 25, label: 'Gaon Plot #25', x: 182, z: 18, facingAngle: 0, workX: 182, workZ: 23.5, zone: 'Village', region: 'village' },
  { id: 26, label: 'Gaon Plot #26', x: 149, z: -18, facingAngle: Math.PI / 2, workX: 155, workZ: -18, zone: 'Village', region: 'village' },
  { id: 27, label: 'Gaon Plot #27', x: 149, z: -9, facingAngle: Math.PI / 2, workX: 155, workZ: -9, zone: 'Village', region: 'village' },
  { id: 28, label: 'Gaon Plot #28', x: 149, z: 10, facingAngle: Math.PI / 2, workX: 155, workZ: 10, zone: 'Village', region: 'village' },
  { id: 29, label: 'Gaon Plot #29', x: 149, z: 19, facingAngle: Math.PI / 2, workX: 155, workZ: 19, zone: 'Village', region: 'village' },
  { id: 30, label: 'Gaon Plot #30', x: 162, z: -38.5, facingAngle: 0, workX: 162, workZ: -32.8, zone: 'Village', region: 'village' },
  { id: 31, label: 'Gaon Plot #31', x: 184, z: -38.5, facingAngle: 0, workX: 184, workZ: -32.8, zone: 'Village', region: 'village' },
  { id: 32, label: 'Gaon Plot #32', x: 162, z: 39.5, facingAngle: Math.PI, workX: 162, workZ: 33.2, zone: 'Village', region: 'village' },
  { id: 33, label: 'Gaon Plot #33', x: 190, z: 39.5, facingAngle: Math.PI, workX: 190, workZ: 33.2, zone: 'Village', region: 'village' },
];

export const PLOT_MAP: Record<number, PlotDefinition> = Object.fromEntries(
  CITY_PLOTS.map((p) => [p.id, p])
);

export function getRegionAt(x: number, _z: number): WorldRegion {
  if (x >= 202) return 'farmland';
  if (x >= 142) return 'village';
  if (x >= 52) return 'highway';
  return 'city';
}

export function getZoneNameAt(x: number, z: number): string {
  for (const lm of CITY_LANDMARKS) {
    if (Math.hypot(x - lm.x, z - lm.z) < 12.5) {
      return `near ${lm.name}`;
    }
  }
  for (const farm of FARMLANDS) {
    if (
      Math.abs(x - farm.x) <= farm.width * 0.55 &&
      Math.abs(z - farm.z) <= farm.depth * 0.55
    ) {
      return `at ${farm.name}`;
    }
  }
  if (x >= 202) return 'in Kisanpur Farmlands';
  if (x >= 142) return 'in Kisanpur Village (Gaon)';
  if (x >= 52) {
    if (Math.abs(z + 28) < 8) return 'on NH-1 Express Highway';
    if (Math.abs(z) < 8) return 'on Gram-Shahar Bridge Road';
    if (Math.abs(z - 28) < 8) return 'on South Kisan Mandi Highway';
    return 'in Green Countryside Corridor';
  }
  if (Math.hypot(x - 18.5, z + 9.2) < 7.5) return 'at Central Park Fountain';
  if (x > 29) return 'along Riverside Promenade';
  if (x < 0 && z < 0) return 'in Live City NW Quarter';
  if (x >= 0 && z < 0) return 'in Live City NE Quarter';
  if (x < 0 && z >= 0) return 'in Live City SW Market';
  return 'in Live City SE Plaza';
}

// ================= GRAND INTERCITY RAILWAY LOOP =================
// Connects Live City Central Junction (x=2, z=-48) <-> Kisanpur Gram Station (x=174, z=-48)
// Rectangular rounded loop: X in [-46.5, 200], Z in [-48, 52]
const RAIL_MIN_X = -46.5;
const RAIL_MAX_X = 200.0;
const RAIL_MIN_Z = -48.0;
const RAIL_MAX_Z = 52.0;
const RAIL_CORNER_R = 10.0;

const RAIL_TOP_LEN = RAIL_MAX_X - RAIL_MIN_X - 2 * RAIL_CORNER_R; // 226.5
const RAIL_SIDE_LEN = RAIL_MAX_Z - RAIL_MIN_Z - 2 * RAIL_CORNER_R; // 80.0
const RAIL_ARC_LEN = (Math.PI / 2) * RAIL_CORNER_R;
export const RAIL_TOTAL_LEN = 2 * RAIL_TOP_LEN + 2 * RAIL_SIDE_LEN + 4 * RAIL_ARC_LEN;

// Exact normalized track t-positions where train stops directly in front of each station platform!
export const CITY_STATION_T = (2 - (RAIL_MIN_X + RAIL_CORNER_R)) / RAIL_TOTAL_LEN;
export const VILLAGE_STATION_T = (174 - (RAIL_MIN_X + RAIL_CORNER_R)) / RAIL_TOTAL_LEN;

export function getRailwayPointAt(t: number): { x: number; z: number; angle: number } {
  const wrapped = ((t % 1) + 1) % 1;
  let d = wrapped * RAIL_TOTAL_LEN;

  const evalSeg = (): { x: number; z: number; dx: number; dz: number } => {
    // 1. North straight (West -> East, passing City Station & Village Station!)
    if (d < RAIL_TOP_LEN) {
      return { x: RAIL_MIN_X + RAIL_CORNER_R + d, z: RAIL_MIN_Z, dx: 1, dz: 0 };
    }
    d -= RAIL_TOP_LEN;
    // 2. NE corner
    if (d < RAIL_ARC_LEN) {
      const a = -Math.PI / 2 + d / RAIL_CORNER_R;
      return {
        x: RAIL_MAX_X - RAIL_CORNER_R + Math.cos(a) * RAIL_CORNER_R,
        z: RAIL_MIN_Z + RAIL_CORNER_R + Math.sin(a) * RAIL_CORNER_R,
        dx: -Math.sin(a),
        dz: Math.cos(a),
      };
    }
    d -= RAIL_ARC_LEN;
    // 3. East straight (North -> South along Kisanpur Farmland border)
    if (d < RAIL_SIDE_LEN) {
      return { x: RAIL_MAX_X, z: RAIL_MIN_Z + RAIL_CORNER_R + d, dx: 0, dz: 1 };
    }
    d -= RAIL_SIDE_LEN;
    // 4. SE corner
    if (d < RAIL_ARC_LEN) {
      const a = d / RAIL_CORNER_R;
      return {
        x: RAIL_MAX_X - RAIL_CORNER_R + Math.cos(a) * RAIL_CORNER_R,
        z: RAIL_MAX_Z - RAIL_CORNER_R + Math.sin(a) * RAIL_CORNER_R,
        dx: -Math.sin(a),
        dz: Math.cos(a),
      };
    }
    d -= RAIL_ARC_LEN;
    // 5. South straight (East -> West returning across countryside)
    if (d < RAIL_TOP_LEN) {
      return { x: RAIL_MAX_X - RAIL_CORNER_R - d, z: RAIL_MAX_Z, dx: -1, dz: 0 };
    }
    d -= RAIL_TOP_LEN;
    // 6. SW corner
    if (d < RAIL_ARC_LEN) {
      const a = Math.PI / 2 + d / RAIL_CORNER_R;
      return {
        x: RAIL_MIN_X + RAIL_CORNER_R + Math.cos(a) * RAIL_CORNER_R,
        z: RAIL_MAX_Z - RAIL_CORNER_R + Math.sin(a) * RAIL_CORNER_R,
        dx: -Math.sin(a),
        dz: Math.cos(a),
      };
    }
    d -= RAIL_ARC_LEN;
    // 7. West straight (South -> North along City West edge)
    if (d < RAIL_SIDE_LEN) {
      return { x: RAIL_MIN_X, z: RAIL_MAX_Z - RAIL_CORNER_R - d, dx: 0, dz: -1 };
    }
    d -= RAIL_SIDE_LEN;
    // 8. NW corner
    const a = Math.PI + d / RAIL_CORNER_R;
    return {
      x: RAIL_MIN_X + RAIL_CORNER_R + Math.cos(a) * RAIL_CORNER_R,
      z: RAIL_MIN_Z + RAIL_CORNER_R + Math.sin(a) * RAIL_CORNER_R,
      dx: -Math.sin(a),
      dz: Math.cos(a),
    };
  };

  const p = evalSeg();
  return { x: p.x, z: p.z, angle: Math.atan2(p.dx, p.dz) };
}

export interface SidewalkNode {
  x: number;
  z: number;
}

export const SIDEWALK_RING_POINTS: SidewalkNode[] = [
  { x: -23.5, z: -23.5 },
  { x: -4.5, z: -23.5 },
  { x: 4.5, z: -23.5 },
  { x: 23.5, z: -23.5 },
  { x: 23.5, z: -4.5 },
  { x: 23.5, z: 4.5 },
  { x: 23.5, z: 23.5 },
  { x: 4.5, z: 23.5 },
  { x: -4.5, z: 23.5 },
  { x: -23.5, z: 23.5 },
  { x: -23.5, z: 4.5 },
  { x: -23.5, z: -4.5 },
  { x: -4.5, z: -4.5 },
  { x: 4.5, z: -4.5 },
  { x: 4.5, z: 4.5 },
  { x: -4.5, z: 4.5 },
  // Civic visits
  { x: -18, z: -32.2 },
  { x: 12, z: -32.2 },
  { x: -32.2, z: -10 },
  { x: -32.2, z: 14 },
  { x: 11, z: 32.2 },
  { x: 2, z: -50.8 },
];

export const VILLAGE_WALK_POINTS: SidewalkNode[] = [
  { x: 164, z: -23.5 },
  { x: 186, z: -23.5 },
  { x: 176, z: 6.5 },
  { x: 164, z: 23.5 },
  { x: 186, z: 23.5 },
  { x: 176, z: 33.0 },
  { x: 174, z: -50.8 },
  { x: 214, z: -44 },
  { x: 214, z: 2 },
  { x: 214, z: 44 },
  { x: 254, z: -44 },
  { x: 254, z: 2 },
  { x: 254, z: 44 },
];
