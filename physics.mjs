export const FLOOR = 330;
export const START = 110;
export const MAX_FUEL = 3;
export const PUDDLE_WIDTH = 42;
export const DOOM_WIDTH = 54;
export const BONUS_NAMES = { turbo: 'Turbo', ghost: 'Prout fantôme', shield: 'Slip blindé' };
const bonusTypes = Object.keys(BONUS_NAMES);
const WET_SPEED_FACTOR = 0.55;
const WET_TIME = 1.2;
export const CRUMBLE_TIME = 0.30;
const LANDING_LIP = 10;
const LAST_BOOST_DEPTH = 64;
const tutorial = [
  { ground: 390, gap: 105, rise: 0 },
  { ground: 270, gap: 145, rise: 40, puddle: true, sign: 'RALENTI' },
  { ground: 230, gap: 185, rise: 95, sign: 'PALIER BAS' },
  { ground: 305, gap: 770, rise: 35, beans: [[380, 105]], sign: '4 PROUTS : PRENDS LES HARICOTS' },
  { ground: 310, gap: 200, rise: 35, beam: [12, 64, 111], sign: 'POUTRE : PASSE DESSOUS' },
];
// Each challenge begins at rise 35, including the first one after the tutorial.
// The last gap of each section returns to that common entry height.
const challenges = [
  [
    { ground: 280, gap: 610, rise: 35 },
    { ground: 280, gap: 120, rise: 0 },
  ],
  [
    { ground: 270, gap: 835, rise: 35, beans: [[405, 127]] },
    { ground: 280, gap: 115, rise: 35 },
  ],
  [
    { ground: 260, gap: 125, rise: 35 },
    { ground: 250, gap: 140, rise: 92 },
  ],
  [
    { ground: 260, gap: 125, rise: 35, puddle: true },
    { ground: 265, gap: 135, rise: 12 },
  ],
  [
    { ground: 275, gap: 215, rise: 35, beam: [12, 64, 103] },
    { ground: 270, gap: 115, rise: 35 },
  ],
  [
    { ground: 290, gap: 1100, rise: 35, beans: [[365, 100], [680, 105]] },
    { ground: 280, gap: 115, rise: 35 },
  ],
];

// A combo starts at rise 35. The second platform is the landing target;
// its short exit jump returns to rise 35 for the next section.
const combo = (obstacles, landing) => [
  { ground: 305, rise: 35, ...obstacles },
  { ground: 280, gap: 120, rise: landing },
];
const mixes = [
  challenges,
  [
    combo({ gap: 530 }, 75),
    combo({ gap: 835, beam: [12, 64, 128], beans: [[405, 110]] }, 35),
    combo({ gap: 165, puddle: true }, 83),
  ],
  [
    combo({ gap: 525, beam: [12, 64, 128] }, 65),
    combo({ gap: 805, beam: [12, 64, 128], beans: [[380, 105]] }, 57),
    combo({ gap: 815, puddle: true, beans: [[390, 112]] }, 62),
  ],
  [
    combo({ gap: 785, puddle: true, beam: [12, 64, 128], beans: [[380, 106]] }, 57),
    combo({ gap: 1050, puddle: true, beam: [12, 64, 128], beans: [[355, 100], [650, 105]] }, 56),
    combo({ gap: 1080, puddle: true, beam: [12, 64, 132], beans: [[370, 104], [690, 110]] }, 53),
  ],
];

const specialties = [
  combo({ gap: 385, beams: [[17, 67, 120], [234, 281, 132]] }, 35),
  [
    { ground: 270, gap: 155, rise: 35 },
    { ground: 58, gap: 155, rise: 27, surface: 'step' },
    { ground: 245, gap: 120, rise: 35 },
  ],
  combo({ gap: 755, beams: [[320, 365, 158]], beans: [[350, 110], [465, 37]], choice: true }, 35),
  [
    { ground: 270, gap: 155, rise: 35 },
    { ground: 170, gap: 180, rise: 34, surface: 'crumble' },
    { ground: 245, gap: 115, rise: 35 },
  ],
  [
    { ground: 275, gap: 155, rise: 35 },
    { ground: 90, gap: 150, rise: 35, surface: 'spring', beams: [[66, 112, 129]] },
    { ground: 245, gap: 110, rise: 35 },
  ],
  [
    { ground: 265, gap: 145, rise: 35 },
    { ground: 110, gap: 140, rise: 17 },
    { ground: 105, gap: 140, rise: 0 },
    { ground: 240, gap: 115, rise: 35 },
  ],
];

export function createCourse(seed = Math.floor(Math.random() * 0x100000000)) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  const tiles = [];
  let tier = -1;
  let last = -1;
  let order = [];
  let sideOrder = [];
  let useSpecialty = false;

  function append(spec, level = 0) {
    const start = tiles.at(-1)?.end ?? 0;
    const edge = start + spec.ground;
    const y = FLOOR - spec.rise;
    tiles.push({ start, edge, end: edge + spec.gap, y, level, sign: spec.sign,
      puddle: spec.puddle ? start + (spec.ground - PUDDLE_WIDTH) / 2 : null,
      beans: (spec.beans ?? []).map(([dx, height]) => ({ x: edge + dx, y: y - height })),
      beams: (spec.beams ?? (spec.beam ? [spec.beam] : [])).map(([left, right, clearance]) =>
        ({ left: edge + left, right: edge + right, bottom: y - clearance })),
      surface: spec.surface, choice: spec.choice,
      bonus: spec.bonus ? { kind: spec.bonus, x: edge - 94, y: y - 78 } : null,
      ruinedSlip: spec.ruinedSlip ? { x: edge - 163, y: y - 108 } : null,
      doom: spec.doom ? edge - 160 : null,
    });
  }

  function extend() {
    const distance = (tiles.at(-1).end - START) / 10;
    const nextTier = Math.min(mixes.length - 1, Math.floor(distance / 500));
    if (nextTier !== tier) {
      tier = nextTier;
      order = [];
      last = -1;
    }
    const shuffle = (pool) => {
      const bag = pool.map((_, index) => index);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      return bag;
    };
    if (useSpecialty) {
      if (sideOrder.length === 0) sideOrder = shuffle(specialties);
      const specialty = sideOrder.shift();
      specialties[specialty].forEach((spec, i) =>
        append(i === 0 ? { ...spec, bonus: bonusTypes[specialty % bonusTypes.length], ruinedSlip: specialty % 2 === 0, doom: specialty % 2 === 1 } : spec, tier + 1));
    } else {
      const pool = mixes[tier];
      if (order.length === 0) {
        order = shuffle(pool);
        if (order[0] === last) [order[0], order[1]] = [order[1], order[0]];
      }
      const index = order.shift();
      pool[index].forEach(spec => append(spec, tier + 1));
      last = index;
    }
    useSpecialty = !useSpecialty;
  }

  tutorial.forEach(spec => append(spec));
  return {
    terrain(i) {
      while (i >= tiles.length) extend();
      return tiles[i];
    },
    tileIndex(x) {
      while (x >= tiles.at(-1).end) extend();
      let low = 0;
      let high = tiles.length - 1;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (x < tiles[mid].end) high = mid;
        else low = mid + 1;
      }
      return low;
    },
  };
}

export function newRun(seed) {
  return { x: START, y: FLOOR, vx: 185, vy: 0, fuel: MAX_FUEL,
    running: false, over: false, distance: 0, beanTile: -1, beanMask: 0, crash: null, slowed: 0,
    grounded: true, slowFlight: false, special: null, shield: false, ignoredBeam: null,
    bonusTile: -1, trapTile: -1, trapFlash: 0, lastBoost: null, crumbleTile: -1, crumbleAge: 0, course: createCourse(seed) };
}

const cruiseSpeed = (x) => 185 + Math.min(85, (x - START) / 65);

export function boost(run) {
  if (run.over || (run.fuel === 0 && run.special !== 'ghost') || run.y > FLOOR + LAST_BOOST_DEPTH) return false;
  run.running = true;
  if (run.slowed > 0) run.slowFlight = true;
  run.grounded = false;
  run.lastBoost = run.special;
  run.special = null;
  if (run.lastBoost !== 'ghost') run.fuel--;
  run.vy = run.lastBoost === 'turbo' ? -465 : -390;
  if (!run.slowFlight) run.vx = Math.min(run.vx + (run.lastBoost === 'turbo' ? 185 : 105),
    run.lastBoost === 'turbo' ? 500 : 420);
  return true;
}

export function step(run, dt) {
  if (!run.running || run.over) return;
  run.trapFlash = Math.max(0, run.trapFlash - dt);
  if (run.crumbleTile !== -1) run.crumbleAge += dt;
  const target = cruiseSpeed(run.x);
  const wasGrounded = run.grounded;
  if (wasGrounded) run.slowed = Math.max(0, run.slowed - dt);
  if (!run.slowFlight) {
    const desired = run.slowed > 0 ? target * WET_SPEED_FACTOR : target;
    run.vx += (desired - run.vx) * Math.min(1, dt * 2.2);
  }
  const previousY = run.y;
  const previousTile = run.course.tileIndex(run.x);
  run.x += run.vx * dt;
  run.vy += 980 * dt;
  run.y += run.vy * dt;
  let i = run.course.tileIndex(run.x);
  let tile = run.course.terrain(i);
  run.grounded = false;
  const enteredPlatform = previousTile !== i;
  const grazedLip = enteredPlatform && run.y <= tile.y + LANDING_LIP;
  const solid = i !== run.crumbleTile || run.crumbleAge < CRUMBLE_TIME;
  if (solid && run.x < tile.edge && run.y >= tile.y && (previousY <= tile.y || grazedLip)) {
    run.y = tile.y;
    run.vy = 0;
    run.fuel = MAX_FUEL;
    run.grounded = true;
    if (run.slowFlight) run.slowed = 0;
    run.slowFlight = false;
    if (tile.surface === 'crumble' && run.crumbleTile !== i) {
      run.crumbleTile = i;
      run.crumbleAge = 0;
    }
    if (tile.surface === 'spring') {
      run.vy = -330;
      run.grounded = false;
    }
    if (tile.puddle !== null && run.x >= tile.puddle && run.x < tile.puddle + PUDDLE_WIDTH) {
      run.slowed = WET_TIME;
      run.vx = Math.min(run.vx, target * WET_SPEED_FACTOR);
    }
  } else if (solid && enteredPlatform && run.y > tile.y) {
    // Stay on the gap side of the wall; another boost can lift us over the lip.
    run.x = tile.start - 0.01;
    run.vx = 0;
    i = previousTile;
    tile = run.course.terrain(i);
  }
  if (wasGrounded && !run.grounded && run.slowed > 0) run.slowFlight = true;
  const hit = tile.beams.find(beam => beam !== run.ignoredBeam &&
    run.x + 12 > beam.left && run.x - 12 < beam.right && run.y - 62 < beam.bottom);
  if (hit && run.shield) {
    run.shield = false;
    run.ignoredBeam = hit;
  } else if (hit) {
    run.over = true;
    run.crash = 'beam';
  }
  if (!run.over && tile.doom !== null &&
      run.x + 8 > tile.doom && run.x - 8 < tile.doom + DOOM_WIDTH && run.y >= tile.y - 9) {
    run.over = true;
    run.crash = 'accident';
  }
  const bonus = tile.bonus;
  if (!run.over && bonus && run.bonusTile !== i &&
      Math.hypot(run.x - bonus.x, run.y - 25 - bonus.y) < 29) {
    run.bonusTile = i;
    if (bonus.kind === 'shield') run.shield = true;
    else if (!run.special) run.special = bonus.kind;
  }
  const trap = tile.ruinedSlip;
  if (!run.over && trap && run.trapTile !== i &&
      Math.hypot(run.x - trap.x, run.y - 25 - trap.y) < 26) {
    run.trapTile = i;
    run.trapFlash = 1.35;
    run.fuel = Math.max(0, run.fuel - 2);
  }
  if (run.beanTile !== i) {
    run.beanTile = i;
    run.beanMask = 0;
  }
  if (!run.over) tile.beans.forEach((bean, index) => {
    const bit = 1 << index;
    if ((tile.choice && run.beanMask) || (run.beanMask & bit) || Math.hypot(run.x - bean.x, run.y - 18 - bean.y) >= 34) return;
    run.beanMask |= bit;
    run.fuel = Math.min(MAX_FUEL, run.fuel + 1);
  });
  run.distance = Math.floor((run.x - START) / 10);
  if (run.y > 465) run.over = true;
}
