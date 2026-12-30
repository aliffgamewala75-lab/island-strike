import { MapId } from './types';

export interface ColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  walkableTop?: boolean;
  isBuilding?: boolean;
}

export interface RampCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  startY: number;
  endY: number;
  axis: 'x' | 'z';
  dir: 1 | -1; // +1 means y rises as coord increases
}

function hash2D(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x: number, z: number): number {
  return (
    smoothNoise(x, z) * 0.55 +
    smoothNoise(x * 2.07 + 13.4, z * 2.07 + 7.2) * 0.3 +
    smoothNoise(x * 4.13 - 3.1, z * 4.13 + 19.7) * 0.15
  );
}

/** Distance to Ironbridge diagonal river centerline */
export function riverDistance(x: number, z: number): number {
  // River winds gently across x - z = 0
  const curve = Math.sin((x + z) * 0.012) * 26;
  return Math.abs(x - z - curve) / Math.SQRT2;
}

export function isBridgeSpot(x: number, z: number): boolean {
  const centers = [
    { x: -62, z: -56 },
    { x: 0, z: 0 },
    { x: 64, z: 62 },
  ];
  for (const c of centers) {
    if (Math.abs(x - c.x) < 22 && Math.abs(z - c.z) < 10) return true;
  }
  return false;
}

export function getGroundHeight(
  mapId: MapId,
  x: number,
  z: number,
  flatArena = false
): number {
  if (flatArena) return 0;

  const r = Math.hypot(x, z);
  const islandRadius = 212;
  const edgeFade = Math.max(0, Math.min(1, (islandRadius - r) / 48));
  const edgeSmooth = edgeFade * edgeFade * (3 - 2 * edgeFade);

  if (mapId === 'solara') {
    const base = (fbm(x * 0.012 + 2.1, z * 0.012 + 5.3) - 0.38) * 14;
    // Central Peak elevation
    const peakDist = Math.hypot(x - 10, z + 8);
    const peak = Math.max(0, 1 - peakDist / 58) ** 2 * 16;
    // Clocktower plateau
    const ctDist = Math.hypot(x + 58, z + 28);
    const ctHill = Math.max(0, 1 - ctDist / 42) ** 2 * 7.5;
    // Flatten major compound pads gently
    const facFlat = Math.max(0, 1 - Math.hypot(x - 88, z - 42) / 34);
    const cityFlat = Math.max(0, 1 - Math.hypot(x + 95, z - 72) / 38);
    const h = (base + peak + ctHill) * (1 - Math.max(facFlat, cityFlat) * 0.72);
    return h * edgeSmooth - (1 - edgeSmooth) * 4.5;
  }

  if (mapId === 'ironbridge') {
    const base = (fbm(x * 0.013 + 7.4, z * 0.013 - 2.1) - 0.42) * 11;
    const rd = riverDistance(x, z);
    let riverCarve = 0;
    if (rd < 24) {
      riverCarve = Math.cos((rd / 24) * Math.PI * 0.5) * 6.5;
    }
    const h = base - riverCarve;
    return h * edgeSmooth - (1 - edgeSmooth) * 4.5;
  }

  if (mapId === 'redstone') {
    // Dunes and sandstone mesas
    const dune = Math.sin(x * 0.045 + Math.cos(z * 0.03) * 1.4) * 2.2;
    const base = (fbm(x * 0.014 - 4.2, z * 0.014 + 3.8) - 0.35) * 12 + dune;
    const mesa = Math.max(0, 1 - Math.hypot(x + 12, z - 8) / 48) ** 1.6 * 6.5;
    const refFlat = Math.max(0, 1 - Math.hypot(x - 84, z + 42) / 38);
    return ((base + mesa) * (1 - refFlat * 0.8)) * edgeSmooth - (1 - edgeSmooth) * 4.0;
  }

  // frostpeak alpine
  const base = (fbm(x * 0.012 + 11.2, z * 0.012 + 4.4) - 0.38) * 15;
  const ridge = Math.max(0, 1 - Math.hypot(x - 14, z + 86) / 62) ** 1.8 * 18;
  const lakeDist = Math.hypot(x - 18, z - 68);
  const lakeCarve = lakeDist < 34 ? Math.cos((lakeDist / 34) * Math.PI * 0.5) * 3.8 : 0;
  return (base + ridge - lakeCarve) * edgeSmooth - (1 - edgeSmooth) * 4.5;
}

export function getWalkableSurfaceY(
  mapId: MapId,
  x: number,
  z: number,
  currentY: number,
  colliders: ColliderBox[],
  ramps: RampCollider[],
  flatArena = false
): number {
  let y = getGroundHeight(mapId, x, z, flatArena);

  // Ironbridge steel bridges override water
  if (mapId === 'ironbridge' && !flatArena && isBridgeSpot(x, z)) {
    y = Math.max(y, 1.8);
  }

  // Check ramps (stairs & viaduct slopes)
  for (const r of ramps) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      const t =
        r.axis === 'x'
          ? (x - r.minX) / Math.max(0.01, r.maxX - r.minX)
          : (z - r.minZ) / Math.max(0.01, r.maxZ - r.minZ);
      const frac = r.dir === 1 ? t : 1 - t;
      const ry = r.startY + (r.endY - r.startY) * frac;
      if (ry <= currentY + 1.35) {
        y = Math.max(y, ry);
      }
    }
  }

  // Check walkable tops (floors, roofs, bridge decks, second stories)
  for (const c of colliders) {
    if (!c.walkableTop) continue;
    if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ) {
      if (c.maxY <= currentY + 0.95) {
        y = Math.max(y, c.maxY);
      }
    }
  }

  return y;
}
