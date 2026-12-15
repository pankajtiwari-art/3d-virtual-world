import { PlotDefinition } from './types';

/**
 * Isometric City Coordinate System:
 * - World spans roughly X: [-70, 70], Z: [-70, 70]
 * - Main Road Grid (asphalt width 7.2, lane offset ±1.75):
 *   - Vertical Avenues at X = -28, X = 0, X = 28
 *   - Horizontal Boulevards at Z = -28, Z = 0, Z = 28
 * - 4 City Quadrants between roads:
 *   - NW: X in [-24, -4], Z in [-24, -4] (Residential & Market Plots)
 *   - NE: X in [4, 24], Z in [-24, -4] (Central Park + Riverside Plots)
 *   - SW: X in [-24, -4], Z in [4, 24] (Market & Commercial Plots)
 *   - SE: X in [4, 24], Z in [4, 24] (High-Rise & Waterfront Plots)
 * - Outer Ring Blocks outside ±28 roads hold additional plots, trees, river channel, and
 *   an elevated perimeter Railway Loop at radius ~46 (rounded square path).
 */

export const ROAD_COORDS = [-28, 0, 28] as const;
export const ROAD_WIDTH = 7.2;
export const SIDEWALK_WIDTH = 1.6;
export const LANE_OFFSET = 1.7;

export const CITY_PLOTS: PlotDefinition[] = [
  // NW Block (Plots 1 - 6)
  { id: 1, label: 'Plot #1', x: -19, z: -19, facingAngle: Math.PI, workX: -19, workZ: -23.5, zone: 'Residential' },
  { id: 2, label: 'Plot #2', x: -9, z: -19, facingAngle: Math.PI, workX: -9, workZ: -23.5, zone: 'Residential' },
  { id: 3, label: 'Plot #3', x: -19, z: -9, facingAngle: 0, workX: -19, workZ: -4.5, zone: 'Market' },
  { id: 4, label: 'Plot #4', x: -9, z: -9, facingAngle: 0, workX: -9, workZ: -4.5, zone: 'Central' },

  // NE Block (Plots 5 - 8; center-east has Central Park)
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

  // Outer North Strip (Plots 16 - 18)
  { id: 16, label: 'Plot #16', x: -18, z: -36.5, facingAngle: 0, workX: -18, workZ: -32.2, zone: 'Residential' },
  { id: 17, label: 'Plot #17', x: -7, z: -36.5, facingAngle: 0, workX: -7, workZ: -32.2, zone: 'Market' },
  { id: 18, label: 'Plot #18', x: 12, z: -36.5, facingAngle: 0, workX: 12, workZ: -32.2, zone: 'Riverside' },

  // Outer South Strip (Plots 19 - 21)
  { id: 19, label: 'Plot #19', x: -18, z: 36.5, facingAngle: Math.PI, workX: -18, workZ: 32.2, zone: 'Residential' },
  { id: 20, label: 'Plot #20', x: -7, z: 36.5, facingAngle: Math.PI, workX: -7, workZ: 32.2, zone: 'Market' },
  { id: 21, label: 'Plot #21', x: 12, z: 36.5, facingAngle: Math.PI, workX: 12, workZ: 32.2, zone: 'Riverside' },

  // Outer West Strip (Plots 22 - 24)
  { id: 22, label: 'Plot #22', x: -36.5, z: -16, facingAngle: Math.PI / 2, workX: -32.2, workZ: -16, zone: 'Residential' },
  { id: 23, label: 'Plot #23', x: -36.5, z: 10, facingAngle: Math.PI / 2, workX: -32.2, workZ: 10, zone: 'Market' },
  { id: 24, label: 'Plot #24', x: -36.5, z: 20, facingAngle: Math.PI / 2, workX: -32.2, workZ: 20, zone: 'Residential' },
];

export const PLOT_MAP: Record<number, PlotDefinition> = Object.fromEntries(
  CITY_PLOTS.map((p) => [p.id, p])
);

/**
 * Perimeter elevated railway loop waypoints (clockwise rounded square at ±44.5)
 */
export function getRailwayPointAt(t: number): { x: number; z: number; angle: number } {
  // Normalized t in [0, 1)
  const wrapped = ((t % 1) + 1) % 1;
  const R = 45.5;
  const cornerR = 8;
  const straight = (R - cornerR) * 2;
  const arcLen = (Math.PI / 2) * cornerR;
  const totalLen = 4 * straight + 4 * arcLen;
  let d = wrapped * totalLen;

  const evalSeg = (): { x: number; z: number; dx: number; dz: number } => {
    // 1. North straight: (-R+cornerR, -R) -> (R-cornerR, -R)
    if (d < straight) {
      return { x: -R + cornerR + d, z: -R, dx: 1, dz: 0 };
    }
    d -= straight;
    // 2. NE corner arc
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
    // 3. East straight
    if (d < straight) {
      return { x: R, z: -R + cornerR + d, dx: 0, dz: 1 };
    }
    d -= straight;
    // 4. SE corner arc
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
    // 5. South straight
    if (d < straight) {
      return { x: R - cornerR - d, z: R, dx: -1, dz: 0 };
    }
    d -= straight;
    // 6. SW corner arc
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
    // 7. West straight
    if (d < straight) {
      return { x: -R, z: R - cornerR - d, dx: 0, dz: -1 };
    }
    d -= straight;
    // 8. NW corner arc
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

/**
 * Sidewalk waypoint network for citizens walking around city blocks safely.
 */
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
];
