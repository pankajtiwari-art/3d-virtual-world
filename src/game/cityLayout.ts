import { LandmarkId, PlotDefinition } from './types';

export const ROAD_COORDS = [-28, 0, 28] as const;
export const ROAD_WIDTH = 7.2;
export const SIDEWALK_WIDTH = 1.6;
export const LANE_OFFSET = 1.7;

export interface LandmarkLocation {
  id: LandmarkId;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  facingAngle: number;
  visitX: number;
  visitZ: number;
}

/**
 * 5 Iconic Civic & VIP Landmarks strategically integrated around the city blocks:
 * - City Police Station (NW outer civic edge)
 * - City Hospital (NE civic plaza beside park)
 * - City Bank (SW commercial hub)
 * - Live Media House (SE broadcast center)
 * - Tiwari Mansion (Grand Estate at the far South-End VIP plot for @pankaj_tiwari.0!)
 */
export const CITY_LANDMARKS: LandmarkLocation[] = [
  {
    id: 'police_station',
    name: 'City Police Station',
    subtitle: 'Constable to Commissioner HQ',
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
    x: 38.5,
    z: 20,
    facingAngle: -Math.PI / 2,
    visitX: 33.2,
    visitZ: 20,
  },
];

export const LANDMARK_MAP: Record<LandmarkId, LandmarkLocation> = Object.fromEntries(
  CITY_LANDMARKS.map((l) => [l.id, l])
) as Record<LandmarkId, LandmarkLocation>;

export const CITY_PLOTS: PlotDefinition[] = [
  // NW Block (Plots 1 - 4)
  { id: 1, label: 'Plot #1', x: -19, z: -19, facingAngle: Math.PI, workX: -19, workZ: -23.5, zone: 'Residential' },
  { id: 2, label: 'Plot #2', x: -9, z: -19, facingAngle: Math.PI, workX: -9, workZ: -23.5, zone: 'Residential' },
  { id: 3, label: 'Plot #3', x: -19, z: -9, facingAngle: 0, workX: -19, workZ: -4.5, zone: 'Market' },
  { id: 4, label: 'Plot #4', x: -9, z: -9, facingAngle: 0, workX: -9, workZ: -4.5, zone: 'Central' },

  // NE Block (Plots 5 - 7; East side has Central Park)
  { id: 5, label: 'Plot #5', x: 9, z: -19, facingAngle: Math.PI, workX: 9, workZ: -23.5, zone: 'Central' },
  { id: 6, label: 'Plot #6', x: 19, z: -19, facingAngle: Math.PI, workX: 19, workZ: -23.5, zone: 'Riverside' },
  { id: 7, label: 'Plot #7', x: 9, z: -9, facingAngle: 0, workX: 9, workZ: -4.5, zone: 'Central' },

  // SW Block (Plots 8 - 11)
  { id: 8, label: 'Plot #8', x: -19, z: 9, facingAngle: Math.PI, workX: -19, workZ: 4.5, zone: 'Market' },
  { id: 9, label: 'Plot #9', x: -9, z: 9, facingAngle: Math.PI, workX: -9, workZ: 4.5, zone: 'Central' },
  { id: 10, label: 'Plot #10', x: -19, z: 19, facingAngle: 0, workX: -19, workZ: 23.5, zone: 'Residential' },
  { id: 11, label: 'Plot #11', x: -9, z: 19, facingAngle: 0, workX: -9, workZ: 23.5, zone: 'Market' },

  // SE Block (Plots 12 - 15)
  { id: 12, label: 'Plot #12', x: 9, z: 9, facingAngle: Math.PI, workX: 9, workZ: 4.5, zone: 'Central' },
  { id: 13, label: 'Plot #13', x: 19, z: 9, facingAngle: Math.PI, workX: 19, workZ: 4.5, zone: 'Riverside' },
  { id: 14, label: 'Plot #14', x: 9, z: 19, facingAngle: 0, workX: 9, workZ: 23.5, zone: 'Central' },
  { id: 15, label: 'Plot #15', x: 19, z: 19, facingAngle: 0, workX: 19, workZ: 23.5, zone: 'Riverside' },

  // Additional Outer Plots (Plots 16 - 20; civic landmarks occupy remaining outer pads)
  { id: 16, label: 'Plot #16', x: -7, z: -36.5, facingAngle: 0, workX: -7, workZ: -32.2, zone: 'Market' },
  { id: 17, label: 'Plot #17', x: -18, z: 36.5, facingAngle: Math.PI, workX: -18, workZ: 32.2, zone: 'Residential' },
  { id: 18, label: 'Plot #18', x: -7, z: 36.5, facingAngle: Math.PI, workX: -7, workZ: 32.2, zone: 'Market' },
  { id: 19, label: 'Plot #19', x: -36.5, z: -21, facingAngle: Math.PI / 2, workX: -32.2, workZ: -21, zone: 'Residential' },
  { id: 20, label: 'Plot #20', x: -36.5, z: 24, facingAngle: Math.PI / 2, workX: -32.2, workZ: 24, zone: 'Residential' },
  // Special VIP Mansion Plot #21 (occupied by Tiwari Grand Mansion!)
  { id: 21, label: 'VIP Estate #21', x: 11, z: 37.5, facingAngle: Math.PI, workX: 11, workZ: 32.2, zone: 'Estate' },
];

export const PLOT_MAP: Record<number, PlotDefinition> = Object.fromEntries(
  CITY_PLOTS.map((p) => [p.id, p])
);

export function getZoneNameAt(x: number, z: number): string {
  for (const lm of CITY_LANDMARKS) {
    if (Math.hypot(x - lm.x, z - lm.z) < 10.5) {
      return `near ${lm.name}`;
    }
  }
  if (Math.hypot(x - 18.5, z + 9.2) < 7.5) return 'at Central Park Fountain';
  if (x > 29) return 'along Riverside Promenade';
  if (x < 0 && z < 0) return 'in North-West Quarter';
  if (x >= 0 && z < 0) return 'in North-East Quarter';
  if (x < 0 && z >= 0) return 'in South-West Market';
  return 'in South-East Plaza';
}

export function getRailwayPointAt(t: number): { x: number; z: number; angle: number } {
  const wrapped = ((t % 1) + 1) % 1;
  const R = 46.5;
  const cornerR = 8;
  const straight = (R - cornerR) * 2;
  const arcLen = (Math.PI / 2) * cornerR;
  const totalLen = 4 * straight + 4 * arcLen;
  let d = wrapped * totalLen;

  const evalSeg = (): { x: number; z: number; dx: number; dz: number } => {
    if (d < straight) {
      return { x: -R + cornerR + d, z: -R, dx: 1, dz: 0 };
    }
    d -= straight;
    if (d < arcLen) {
      const a = -Math.PI / 2 + d / cornerR;
      return {
        x: R - cornerR + Math.cos(a) * cornerR,
        z: -R + cornerR + Math.sin(a) * cornerR,
        dx: -Math.sin(a),
        dz: Math.cos(a),
      };
    }
    d -= arcLen;
    if (d < straight) {
      return { x: R, z: -R + cornerR + d, dx: 0, dz: 1 };
    }
    d -= straight;
    if (d < arcLen) {
      const a = d / cornerR;
      return {
        x: R - cornerR + Math.cos(a) * cornerR,
        z: R - cornerR + Math.sin(a) * cornerR,
        dx: -Math.sin(a),
        dz: Math.cos(a),
      };
    }
    d -= arcLen;
    if (d < straight) {
      return { x: R - cornerR - d, z: R, dx: -1, dz: 0 };
    }
    d -= straight;
    if (d < arcLen) {
      const a = Math.PI / 2 + d / cornerR;
      return {
        x: -R + cornerR + Math.cos(a) * cornerR,
        z: R - cornerR + Math.sin(a) * cornerR,
        dx: -Math.sin(a),
        dz: Math.cos(a),
      };
    }
    d -= arcLen;
    if (d < straight) {
      return { x: -R, z: R - cornerR - d, dx: 0, dz: -1 };
    }
    d -= straight;
    const a = Math.PI + d / cornerR;
    return {
      x: -R + cornerR + Math.cos(a) * cornerR,
      z: -R + cornerR + Math.sin(a) * cornerR,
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
];
