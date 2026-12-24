import type { TreeOrnament, ZoneDefinition } from './types';

export const WORLD_RADIUS = 56;
export const TREE_POS: [number, number, number] = [0, 0, 0];
export const LAKE_CENTER: [number, number] = [28, 18];
export const LAKE_RX = 13.5;
export const LAKE_RZ = 10.5;
export const DANCE_CENTER: [number, number] = [-16, 14];
export const DANCE_RADIUS = 7.2;
export const CAFE_POS: [number, number] = [-18, -10];
export const WORKSHOP_POS: [number, number] = [18, -18];
export const GIFT_KIOSK_POS: [number, number] = [13, 6];
export const PHOTO_BOOTH_POS: [number, number] = [-5, 19];
export const WISHING_WELL_POS: [number, number] = [6, -15];

export const VILLAGE_ZONES: ZoneDefinition[] = [
  {
    id: 'plaza',
    name: 'Central Plaza',
    description: 'The cobblestone heart of the village surrounding the Great Christmas Tree.',
    center: [0, 0, 0],
    radius: 13,
    spawn: [0, 0, 12.2],
    spawnRotationY: Math.PI,
    musicZone: 'festive',
  },
  {
    id: 'tree',
    name: 'Great Christmas Tree',
    description: 'Collaborate with friends to decorate the 18-meter village evergreen.',
    center: [0, 0, 0],
    radius: 6.5,
    spawn: [0, 0, 6.8],
    spawnRotationY: Math.PI,
    musicZone: 'festive',
  },
  {
    id: 'cafe',
    name: 'Hearth & Pine Café',
    description: 'Warm timber café with outdoor lanterns and steaming hot chocolate.',
    center: [-18, 0, -10],
    radius: 8,
    spawn: [-12.2, 0, -7.2],
    spawnRotationY: -Math.PI * 0.65,
    musicZone: 'piano',
  },
  {
    id: 'dance',
    name: 'Music & Dance Pavilion',
    description: 'Lantern-lit octagonal gazebo for synchronized couple & group dances.',
    center: [-16, 0, 14],
    radius: 8.5,
    spawn: [-11.8, 0, 14],
    spawnRotationY: -Math.PI / 2,
    musicZone: 'romantic',
  },
  {
    id: 'gifts',
    name: 'Gift Exchange Square',
    description: 'Wrap and send 3D keepsakes to friends and unwrap your deliveries.',
    center: [13, 0, 6],
    radius: 6.5,
    spawn: [9.2, 0, 6],
    spawnRotationY: Math.PI / 2,
    musicZone: 'festive',
  },
  {
    id: 'lake',
    name: 'Mirror Frozen Lake',
    description: 'Glide across moonlit ice framed by string lights and snow pines.',
    center: [28, 0, 18],
    radius: 13,
    spawn: [19.2, 0, 15.2],
    spawnRotationY: Math.PI * 0.4,
    musicZone: 'peaceful',
  },
  {
    id: 'workshop',
    name: "Santa's Workshop",
    description: 'Red timber toy workshop with sleigh yard and giant clock tower.',
    center: [18, 0, -18],
    radius: 9.5,
    spawn: [13.5, 0, -12.5],
    spawnRotationY: Math.PI * 0.78,
    musicZone: 'festive',
  },
  {
    id: 'photobooth',
    name: 'Christmas Photo Booth',
    description: 'Festive illuminated arch to capture crisp holiday postcards.',
    center: [-5, 0, 19],
    radius: 4.5,
    spawn: [-5, 0, 15.6],
    spawnRotationY: 0,
    musicZone: 'festive',
  },
  {
    id: 'wishing_well',
    name: 'Starlight Wishing Well',
    description: 'Toss a golden coin and whisper a winter wish.',
    center: [6, 0, -15],
    radius: 4.2,
    spawn: [6, 0, -11.8],
    spawnRotationY: Math.PI,
    musicZone: 'peaceful',
  },
  {
    id: 'forest',
    name: 'Snowy Pine Forest',
    description: 'Quiet evergreen trails encircling the glowing village.',
    center: [-30, 0, -26],
    radius: 16,
    spawn: [-24, 0, -22],
    spawnRotationY: 0.7,
    musicZone: 'ambience',
  },
];

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
}

export interface BoxCollider {
  x: number;
  z: number;
  hx: number;
  hz: number;
  rotY?: number;
}

export const CABIN_LAYOUT: Array<{
  x: number;
  z: number;
  rotY: number;
  scale: number;
  variant: 'warm' | 'alpine' | 'red';
  label: string;
}> = [
  { x: -2.5, z: -26, rotY: 0.08, scale: 1.05, variant: 'warm', label: 'Baker Cottage' },
  { x: -26, z: -22, rotY: 0.92, scale: 0.95, variant: 'alpine', label: 'Pinewood Lodge' },
  { x: 30, z: -10, rotY: -1.18, scale: 1.0, variant: 'warm', label: 'Lantern House' },
  { x: -30, z: 6, rotY: 1.45, scale: 0.92, variant: 'red', label: 'Holly Cabin' },
  { x: 10, z: 27, rotY: -2.85, scale: 1.0, variant: 'alpine', label: 'Lakeside Chalet' },
  { x: -16, z: 30, rotY: 2.75, scale: 0.92, variant: 'warm', label: 'Starlight Inn' },
];

/** Single source of truth for village lampposts (used by both visuals and solid colliders) */
export const LAMP_POSTS: Array<[number, number]> = (() => {
  const arr: Array<[number, number]> = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    arr.push([Math.cos(ang) * 11.4, Math.sin(ang) * 11.4]);
  }
  const extras: Array<[number, number]> = [
    [15.5, 13], [21, 9], [36, 12], [38, 22], [26, 29], [16, 24],
    [-11, -5], [-10, 12], [10, -9], [11, -15], [-4, 15], [2, -11],
  ];
  return [...arr, ...extras];
})();

/** Deterministic pine tree placement (shared by renderer AND solid trunk colliders) */
export interface PineTreePlacement {
  x: number;
  y: number;
  z: number;
  scale: number;
  rot: number;
}

export const PINE_TREES: PineTreePlacement[] = (() => {
  const list: PineTreePlacement[] = [];
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const isClear = (x: number, z: number) => {
    if (Math.hypot(x, z) < 17) return false;
    if (Math.abs(x) < 6 && z > 10 && z < 32) return false;
    const ldx = (x - LAKE_CENTER[0]) / (LAKE_RX + 3.2);
    const ldz = (z - LAKE_CENTER[1]) / (LAKE_RZ + 3.2);
    if (ldx * ldx + ldz * ldz < 1.0) return false;
    if (Math.hypot(x - CAFE_POS[0], z - CAFE_POS[1]) < 10) return false;
    if (Math.hypot(x - DANCE_CENTER[0], z - DANCE_CENTER[1]) < 11) return false;
    if (Math.hypot(x - WORKSHOP_POS[0], z - WORKSHOP_POS[1]) < 11) return false;
    if (Math.hypot(x - PHOTO_BOOTH_POS[0], z - PHOTO_BOOTH_POS[1]) < 6) return false;
    if (Math.hypot(x - 14.5, z - 6.2) < 5.5) return false;
    if (Math.hypot(x - 6, z + 15) < 5) return false;
    for (const c of CABIN_LAYOUT) {
      if (Math.hypot(x - c.x, z - c.z) < 6.8 * c.scale) return false;
    }
    for (const t of list) {
      if (Math.hypot(x - t.x, z - t.z) < 4.1) return false;
    }
    return true;
  };
  let attempts = 0;
  while (list.length < 110 && attempts < 1600) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    const dist = 20 + Math.pow(rand(), 0.72) * 52;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (!isClear(x, z)) continue;
    list.push({
      x,
      y: getTerrainHeight(x, z),
      z,
      scale: 0.78 + rand() * 0.85,
      rot: rand() * Math.PI * 2,
    });
  }
  return list;
})();

/** Exact gazebo column coordinates */
export const GAZEBO_COLUMNS: CircleCollider[] = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
  const r = DANCE_RADIUS - 0.55;
  return {
    x: DANCE_CENTER[0] + Math.cos(a) * r,
    z: DANCE_CENTER[1] + Math.sin(a) * r,
    r: 0.24,
  };
});

export const CAFE_ROT_Y = 0.48;
export const CAFE_TABLES: Array<[number, number]> = [
  [2.4, 2.2],
  [4.6, 0.4],
];

export function localToWorld(
  ox: number,
  oz: number,
  rotY: number,
  lx: number,
  lz: number
): [number, number] {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return [ox + lx * cos + lz * sin, oz - lx * sin + lz * cos];
}

export function worldToLocal(
  ox: number,
  oz: number,
  rotY: number,
  wx: number,
  wz: number
): [number, number] {
  const dx = wx - ox;
  const dz = wz - oz;
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return [dx * cos - dz * sin, dx * sin + dz * cos];
}

export const CAFE_TABLES_WORLD: Array<[number, number]> = CAFE_TABLES.map(([tx, tz]) =>
  localToWorld(CAFE_POS[0], CAFE_POS[1], CAFE_ROT_Y, tx, tz)
);

export const CIRCLE_COLLIDERS: CircleCollider[] = [
  { x: 0, z: 0, r: 3.35 }, // Great tree base fence
  { x: WISHING_WELL_POS[0], z: WISHING_WELL_POS[1], r: 1.42 }, // Wishing well
  // Photo booth candy-striped arch pillars
  { x: PHOTO_BOOTH_POS[0] - 1.7, z: PHOTO_BOOTH_POS[1], r: 0.24 },
  { x: PHOTO_BOOTH_POS[0] + 1.7, z: PHOTO_BOOTH_POS[1], r: 0.24 },
  // Dance Gazebo columns
  ...GAZEBO_COLUMNS,
  // All 20 Victorian lampposts
  ...LAMP_POSTS.map(([x, z]) => ({ x, z, r: 0.26 })),
  // Café outdoor bistro tables
  ...CAFE_TABLES_WORLD.map(([x, z]) => ({ x, z, r: 0.68 })),
  // All 110 Pine forest tree trunks
  ...PINE_TREES.map((t) => ({ x: t.x, z: t.z, r: 0.36 * t.scale })),
];

export const BOX_COLLIDERS: BoxCollider[] = [
  // Cafe building
  { x: -20.5, z: -11.5, hx: 4.5, hz: 3.2, rotY: 0.48 },
  // Santa Workshop
  { x: 19.5, z: -20.5, hx: 5.2, hz: 3.7, rotY: -0.58 },
  // Gift Kiosk
  { x: 14.5, z: 6.2, hx: 2.2, hz: 1.35, rotY: -Math.PI * 0.42 },
  // 4 Plaza wooden benches (solid when walking, sittable with E!)
  ...Array.from({ length: 4 }, (_, i) => {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    return {
      x: Math.cos(ang) * 9.2,
      z: Math.sin(ang) * 9.2,
      hx: 0.94,
      hz: 0.34,
      rotY: -ang + Math.PI / 2,
    };
  }),
  // Hollow enterable cabins (4 perimeter walls + wide 1.86m open doorway + hearth stone!)
  ...CABIN_LAYOUT.flatMap((c) => {
    const s = c.scale;
    const wall = (lx: number, lz: number, hx: number, hz: number): BoxCollider => {
      const [wx, wz] = localToWorld(c.x, c.z, c.rotY, lx * s, lz * s);
      return { x: wx, z: wz, hx: hx * s, hz: hz * s, rotY: c.rotY };
    };
    return [
      wall(0, -2.22, 3.05, 0.16), // back wall
      wall(-2.95, 0, 0.16, 2.3), // left wall
      wall(2.95, 0, 0.16, 2.3), // right wall
      wall(-1.98, 2.22, 1.02, 0.16), // front-left wall (leaves open doorway!)
      wall(1.98, 2.22, 1.02, 0.16), // front-right wall (leaves open doorway!)
      wall(0, -1.62, 1.05, 0.52), // indoor fireplace stone hearth
    ];
  }),
];

export function isOnFrozenLake(x: number, z: number): boolean {
  const dx = (x - LAKE_CENTER[0]) / (LAKE_RX - 0.5);
  const dz = (z - LAKE_CENTER[1]) / (LAKE_RZ - 0.5);
  return dx * dx + dz * dz < 1.0;
}

export function isOnPlaza(x: number, z: number): boolean {
  return Math.hypot(x, z) <= 12.6;
}

export function isOnDanceFloor(x: number, z: number): boolean {
  return Math.hypot(x - DANCE_CENTER[0], z - DANCE_CENTER[1]) <= DANCE_RADIUS;
}

/** Deterministic smooth snow terrain height */
export function getTerrainHeight(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);

  // Flatten central plaza smoothly
  const plazaBlend = Math.min(1, Math.max(0, (distFromCenter - 12.8) / 5.5));

  // Smoothly depress lake bed to level ice surface
  const ldx = (x - LAKE_CENTER[0]) / (LAKE_RX + 2.5);
  const ldz = (z - LAKE_CENTER[1]) / (LAKE_RZ + 2.5);
  const lakeDist = Math.sqrt(ldx * ldx + ldz * ldz);
  const lakeBlend = Math.min(1, Math.max(0, (lakeDist - 0.85) / 0.35));

  // Gentle organic snow rolls
  const wave =
    Math.sin(x * 0.085) * Math.cos(z * 0.075) * 0.48 +
    Math.sin((x + z) * 0.14) * 0.18 +
    Math.cos((x - z) * 0.11) * 0.15;

  // Outer perimeter rim lifts gently toward mountains
  const rimStart = 42;
  const rim =
    distFromCenter > rimStart
      ? Math.pow((distFromCenter - rimStart) / 22, 1.9) * 3.8
      : 0;

  // Dance pavilion flat pad
  const danceDist = Math.hypot(x - DANCE_CENTER[0], z - DANCE_CENTER[1]);
  const danceBlend = Math.min(1, Math.max(0, (danceDist - 8.2) / 3.0));

  // Cafe flat pad
  const cafeDist = Math.hypot(x - CAFE_POS[0], z - CAFE_POS[1]);
  const cafeBlend = Math.min(1, Math.max(0, (cafeDist - 7.5) / 3.5));

  // Workshop flat pad
  const wsDist = Math.hypot(x - WORKSHOP_POS[0], z - WORKSHOP_POS[1]);
  const wsBlend = Math.min(1, Math.max(0, (wsDist - 8.5) / 3.5));

  const flatMask = plazaBlend * danceBlend * cafeBlend * wsBlend;
  const baseH = (wave + rim) * flatMask;

  // Blend cleanly down to ice level (-0.12)
  const h = -0.12 * (1 - lakeBlend) + baseH * lakeBlend;
  return h;
}

/** Precomputed ornament slot positions spiraling around the giant 18m hero tree */
export interface OrnamentSlot {
  index: number;
  position: [number, number, number];
  rotationY: number;
  tier: number;
}

export const TREE_ORNAMENT_SLOTS: OrnamentSlot[] = (() => {
  const slots: OrnamentSlot[] = [];
  const total = 64;
  for (let i = 0; i < total; i++) {
    const t = i / (total - 1); // 0 = lower boughs, 1 = upper
    const y = 2.5 + t * 11.4;
    const radius = 4.65 * (1 - t * 0.78) + 0.12 * Math.sin(i * 2.1);
    const angle = i * 2.399963229728653; // Golden angle spiral for natural spacing
    slots.push({
      index: i,
      position: [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
      rotationY: -angle + Math.PI / 2,
      tier: Math.floor(t * 6),
    });
  }
  return slots;
})();

/** Computes a branch slot for ANY non-negative index so players can hang unlimited gifts & ornaments! */
export function computeTreeSlot(slotIndex: number): OrnamentSlot {
  if (slotIndex >= 0 && slotIndex < TREE_ORNAMENT_SLOTS.length) {
    return TREE_ORNAMENT_SLOTS[slotIndex];
  }
  const extra = Math.max(0, slotIndex - TREE_ORNAMENT_SLOTS.length);
  const ring = Math.floor(extra / 32) + 1;
  const posInRing = extra % 32;
  const t = (posInRing + 0.5) / 32;
  const y = 2.2 + t * 11.8;
  // Slightly step outward/stagger each extra layer so gifts hang cleanly side by side without overlapping
  const radius = 4.78 * (1 - t * 0.78) + 0.24 * (ring % 3) + 0.1 * Math.sin(extra * 1.9);
  const angle = extra * 2.399963229728653 + ring * 0.68;
  return {
    index: slotIndex,
    position: [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
    rotationY: -angle + Math.PI / 2,
    tier: Math.floor(t * 6),
  };
}

/** Surface height including elevated decks (plaza, dance gazebo, wooden lake pier, cabin interiors!) */
export function getSurfaceHeight(x: number, z: number): number {
  let y = getTerrainHeight(x, z);
  // Dance pavilion raised octagonal wooden deck
  if (Math.hypot(x - DANCE_CENTER[0], z - DANCE_CENTER[1]) < DANCE_RADIUS) {
    y = Math.max(y, getTerrainHeight(DANCE_CENTER[0], DANCE_CENTER[1]) + 0.33);
  }
  // Wooden pier jutting onto the frozen lake
  const px = x - (LAKE_CENTER[0] - LAKE_RX + 1.8);
  const pz = z - (LAKE_CENTER[1] - 2.5);
  if (Math.abs(px) < 2.25 && Math.abs(pz) < 1.1) {
    y = Math.max(y, 0.36);
  }
  // Central cobblestone plaza slightly raised
  if (Math.hypot(x, z) < 12.5) {
    y = Math.max(y, 0.095);
  }
  // Enterable cabin wooden floors + entry porch step
  for (const c of CABIN_LAYOUT) {
    const s = c.scale;
    const [lx, lz] = worldToLocal(c.x, c.z, c.rotY, x, z);
    const baseY = getTerrainHeight(c.x, c.z);
    if (Math.abs(lx) < 2.95 * s && Math.abs(lz) < 2.28 * s) {
      y = Math.max(y, baseY + 0.71 * s);
    } else if (Math.abs(lx) < 1.05 * s && lz >= 2.25 * s && lz < 3.05 * s) {
      y = Math.max(y, baseY + 0.38 * s);
    }
  }
  return y;
}

/** Multi-pass smooth wall-sliding collision solver for players AND dynamic rigid bodies */
export function resolveCollisions(
  x: number,
  z: number,
  radius = 0.45,
  passes = 2,
  lockedCabinIndices?: number[]
): [number, number] {
  let rx = x;
  let rz = z;

  const extraBoxes: BoxCollider[] = [];
  if (lockedCabinIndices && lockedCabinIndices.length > 0) {
    for (const idx of lockedCabinIndices) {
      const c = CABIN_LAYOUT[idx];
      if (!c) continue;
      const s = c.scale;
      const [wx, wz] = localToWorld(c.x, c.z, c.rotY, 0, 2.22 * s);
      extraBoxes.push({ x: wx, z: wz, hx: 1.05 * s, hz: 0.2 * s, rotY: c.rotY });
    }
  }
  const boxes = extraBoxes.length ? [...BOX_COLLIDERS, ...extraBoxes] : BOX_COLLIDERS;

  for (let pass = 0; pass < passes; pass++) {
    // Keep inside village boundary
    const d = Math.hypot(rx, rz);
    const maxR = WORLD_RADIUS - 3.5;
    if (d > maxR) {
      rx = (rx / d) * maxR;
      rz = (rz / d) * maxR;
    }

    // Circle colliders (tree, well, lamps, gazebo columns, pine trunks, café tables)
    for (const c of CIRCLE_COLLIDERS) {
      const dx = rx - c.x;
      const dz = rz - c.z;
      const dist = Math.hypot(dx, dz);
      const minD = c.r + radius;
      if (dist < minD) {
        if (dist < 0.0001) {
          rz = c.z + minD;
        } else {
          rx = c.x + (dx / dist) * minD;
          rz = c.z + (dz / dist) * minD;
        }
      }
    }

    // Oriented box colliders (buildings, benches, gift kiosk, locked doors)
    for (const b of boxes) {
      const [lx, lz] = worldToLocal(b.x, b.z, b.rotY || 0, rx, rz);

      const ex = b.hx + radius;
      const ez = b.hz + radius;
      if (Math.abs(lx) < ex && Math.abs(lz) < ez) {
        const penX = ex - Math.abs(lx);
        const penZ = ez - Math.abs(lz);
        let nlx = lx;
        let nlz = lz;
        if (penX < penZ) {
          nlx = lx >= 0 ? ex : -ex;
        } else {
          nlz = lz >= 0 ? ez : -ez;
        }
        [rx, rz] = localToWorld(b.x, b.z, b.rotY || 0, nlx, nlz);
      }
    }
  }

  return [rx, rz];
}

export function getZoneAtPosition(x: number, z: number): ZoneDefinition {
  // Check more specific zones first
  let best = VILLAGE_ZONES[0];
  let bestScore = Infinity;
  for (const zDef of VILLAGE_ZONES) {
    if (zDef.id === 'plaza') continue;
    const d = Math.hypot(x - zDef.center[0], z - zDef.center[2]);
    if (d <= zDef.radius && d < bestScore) {
      bestScore = d;
      best = zDef;
    }
  }
  return best;
}

/* ==================== SITTABLE BENCHES & CHAIRS ==================== */
export interface BenchLayout {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export const PLAZA_BENCHES: BenchLayout[] = Array.from({ length: 4 }, (_, i) => {
  const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
  return {
    id: `plaza-bench-${i + 1}`,
    x: Math.cos(ang) * 9.2,
    y: 0.08,
    z: Math.sin(ang) * 9.2,
    rotY: -ang + Math.PI / 2,
  };
});

export interface SeatSpot {
  id: string;
  label: string;
  sublabel: string;
  position: [number, number, number]; // World foot/root snap position so thighs sit right on cushion
  seatY: number; // Height of cushion top
  facingY: number; // Avatar rotationY when seated
}

export const SEAT_SPOTS: SeatSpot[] = (() => {
  const spots: SeatSpot[] = [];

  // 2 seat spots per plaza wooden bench (8 total)
  for (const b of PLAZA_BENCHES) {
    [-0.46, 0.46].forEach((lx, si) => {
      const [wx, wz] = localToWorld(b.x, b.z, b.rotY, lx, 0.08);
      spots.push({
        id: `${b.id}-seat-${si}`,
        label: 'Sit on Plaza Bench',
        sublabel: 'Central Plaza',
        position: [wx, b.y, wz],
        seatY: b.y + 0.52,
        facingY: b.rotY,
      });
    });
  }

  // 2 chairs per outdoor Hearth & Pine Café bistro table (4 total)
  const cafeY = getTerrainHeight(CAFE_POS[0], CAFE_POS[1]);
  CAFE_TABLES.forEach(([tx, tz], ti) => {
    [-0.95, 0.95].forEach((cx, ci) => {
      const [wx, wz] = localToWorld(CAFE_POS[0], CAFE_POS[1], CAFE_ROT_Y, tx + cx, tz);
      // Left chair faces +X toward table; right chair faces -X toward table
      const facingY = CAFE_ROT_Y + (cx < 0 ? Math.PI / 2 : -Math.PI / 2);
      spots.push({
        id: `cafe-chair-${ti}-${ci}`,
        label: 'Sit at Café Table',
        sublabel: 'Hearth & Pine Café',
        position: [wx, cafeY, wz],
        seatY: cafeY + 0.5,
        facingY,
      });
    });
  });

  // 2 cozy fireside armchairs inside each of the 6 enterable cabins (12 more seats!)
  CABIN_LAYOUT.forEach((c, ci) => {
    const s = c.scale;
    const floorY = getTerrainHeight(c.x, c.z) + 0.71 * s;
    const localSeats: Array<[number, number, number]> = [
      [-1.35, -0.35, Math.PI * 0.76],
      [1.35, -0.35, -Math.PI * 0.76],
    ];
    localSeats.forEach(([lx, lz, localYaw], si) => {
      const [wx, wz] = localToWorld(c.x, c.z, c.rotY, lx * s, lz * s);
      spots.push({
        id: `cabin-${ci}-chair-${si}`,
        label: 'Sit by the Fireplace',
        sublabel: c.label,
        position: [wx, floorY, wz],
        seatY: floorY + 0.5,
        facingY: c.rotY + localYaw,
      });
    });
  });

  return spots;
})();

/** Returns the cabin a point (player or seat) is currently inside, if any */
export function getCabinAtPosition(x: number, z: number): {
  index: number;
  x: number;
  z: number;
  rotY: number;
  scale: number;
  floorY: number;
  label: string;
} | null {
  for (let i = 0; i < CABIN_LAYOUT.length; i++) {
    const c = CABIN_LAYOUT[i];
    const s = c.scale;
    const [lx, lz] = worldToLocal(c.x, c.z, c.rotY, x, z);
    if (Math.abs(lx) < 2.88 * s && Math.abs(lz) < 2.2 * s) {
      return {
        index: i,
        x: c.x,
        z: c.z,
        rotY: c.rotY,
        scale: s,
        floorY: getTerrainHeight(c.x, c.z) + 0.71 * s,
        label: c.label,
      };
    }
  }
  return null;
}

/** Clamps a desired camera world point strictly INSIDE a cabin's walls & under its ceiling */
export function clampCameraInsideCabin(
  camX: number,
  camY: number,
  camZ: number,
  cabin: { x: number; z: number; rotY: number; scale: number; floorY: number }
): [number, number, number] {
  const s = cabin.scale;
  let [lx, lz] = worldToLocal(cabin.x, cabin.z, cabin.rotY, camX, camZ);

  // Keep comfortably inside walls (never outside siding or inside stone chimney breast)
  lx = Math.max(-2.55 * s, Math.min(2.55 * s, lx));
  lz = Math.max(-1.05 * s, Math.min(1.92 * s, lz));

  const [wx, wz] = localToWorld(cabin.x, cabin.z, cabin.rotY, lx, lz);
  const wy = Math.max(cabin.floorY + 0.9, Math.min(cabin.floorY + 2.4 * s, camY));
  return [wx, wy, wz];
}

/** If outdoors, gently push the camera outside any cabin box so it never peeks inside walls */
export function clampCameraOutsideWalls(
  camX: number,
  camZ: number,
  playerX: number,
  playerZ: number
): [number, number] {
  let rx = camX;
  let rz = camZ;
  for (const c of CABIN_LAYOUT) {
    const s = c.scale;
    let [lx, lz] = worldToLocal(c.x, c.z, c.rotY, rx, rz);
    const hx = 3.18 * s;
    const hz = 2.48 * s;
    if (Math.abs(lx) < hx && Math.abs(lz) < hz) {
      const [plx, plz] = worldToLocal(c.x, c.z, c.rotY, playerX, playerZ);
      if (Math.abs(plx) < 2.9 * s && Math.abs(plz) < 2.22 * s) continue;
      const penX = hx - Math.abs(lx);
      const penZ = hz - Math.abs(lz);
      if (penX < penZ) lx = lx >= 0 ? hx : -hx;
      else lz = lz >= 0 ? hz : -hz;
      [rx, rz] = localToWorld(c.x, c.z, c.rotY, lx, lz);
    }
  }
  return [rx, rz];
}

/** Shared starter showcase ornaments & hanging gifts (used by both server rooms & instant offline load) */
export function buildStarterOrnaments(): TreeOrnament[] {
  const specs: Array<{ slot: number; type: TreeOrnament['type']; color: string; message: string }> = [
    { slot: 1, type: 'gold_ball', color: '#e9b949', message: 'Warm wishes from the village hearth.' },
    { slot: 4, type: 'hanging_gift', color: '#c61f30', message: 'A little wrapped surprise on the evergreen!' },
    { slot: 7, type: 'red_ball', color: '#c8202c', message: 'Peace & joy this winter season.' },
    { slot: 10, type: 'stocking', color: '#b81d2a', message: 'Stuffed with holiday cheer.' },
    { slot: 13, type: 'silver_ball', color: '#d7e2ec', message: 'Sparkling snow under the aurora.' },
    { slot: 16, type: 'bell', color: '#e0ae48', message: 'Ring in the magic of Christmas.' },
    { slot: 19, type: 'mini_wreath', color: '#1f6b3e', message: 'Evergreen warmth for all.' },
    { slot: 22, type: 'snowflake', color: '#b9ecff', message: 'Every snowflake tells a story.' },
    { slot: 26, type: 'hanging_globe', color: '#9be0ff', message: 'A tiny winter world inside the tree.' },
    { slot: 29, type: 'candy_cane', color: '#d92828', message: 'Sweet holiday cheer.' },
    { slot: 32, type: 'ribbon', color: '#b81d2d', message: 'Tied together with warmth.' },
    { slot: 36, type: 'lights', color: '#ffe099', message: 'A lantern for every traveler.' },
    { slot: 40, type: 'star', color: '#ffd466', message: 'Follow the northern star.' },
    { slot: 44, type: 'personalized', color: '#f0be59', message: 'Welcome to Christmas Together!' },
    { slot: 48, type: 'hanging_gift', color: '#1f5e3b', message: 'Hang your own gift on any open branch!' },
    { slot: 52, type: 'gold_ball', color: '#e9b949', message: 'Gather beneath the evergreen.' },
  ];

  return specs.map((sp, i) => {
    const slot = TREE_ORNAMENT_SLOTS[sp.slot];
    return {
      id: `village-ornament-${i + 1}`,
      slotIndex: slot.index,
      type: sp.type,
      color: sp.color,
      position: slot.position,
      rotationY: slot.rotationY,
      scale: 1.0,
      createdBy: 'Christmas Village',
      creatorId: 'system-village',
      message: sp.message,
      createdAt: '2026-12-24T00:00:00.000Z',
    };
  });
}
