export const FLOOR = 330;
export const START = 110;
export const MAX_FUEL = 3;
const tutorial = [
  { ground: 390, gap: 105, rise: 0 },
  { ground: 270, gap: 145, rise: 40, puddle: 85, sign: 'RALENTI' },
  { ground: 230, gap: 185, rise: 95, sign: 'PALIER BAS' },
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
    { ground: 260, gap: 125, rise: 35, puddle: 85 },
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

export function createCourse(seed = Math.floor(Math.random() * 0x100000000)) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  const tiles = [];
  let last = -1;

  function append(spec) {
    const start = tiles.at(-1)?.end ?? 0;
    const edge = start + spec.ground;
    const y = FLOOR - spec.rise;
    tiles.push({ start, edge, end: edge + spec.gap, y, sign: spec.sign,
      puddle: spec.puddle === undefined ? null : start + spec.puddle,
      beans: (spec.beans ?? []).map(([dx, height]) => ({ x: edge + dx, y: y - height })),
      beam: spec.beam ? { left: edge + spec.beam[0], right: edge + spec.beam[1],
        bottom: y - spec.beam[2] } : null,
    });
  }

  function extend() {
    const order = challenges.map((_, index) => index);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (order[0] === last) {
      const j = 1 + Math.floor(random() * (order.length - 1));
      [order[0], order[j]] = [order[j], order[0]];
    }
    for (const index of order) challenges[index].forEach(append);
    last = order.at(-1);
  }

  tutorial.forEach(append);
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
    grounded: true, course: createCourse(seed) };
}

export function boost(run) {
  if (run.over || run.fuel === 0 || run.y > FLOOR + 42) return false;
  run.running = true;
  run.grounded = false;
  run.fuel--;
  run.vy = -390;
  run.vx = Math.min(run.vx + 105, 420);
  return true;
}

export function step(run, dt) {
  if (!run.running || run.over) return;
  const target = 185 + Math.min(85, (run.x - START) / 65);
  run.slowed = Math.max(0, run.slowed - dt);
  run.vx += ((run.slowed > 0 ? target * 0.55 : target) - run.vx) * Math.min(1, dt * 2.2);
  const previousY = run.y;
  const previousTile = run.course.tileIndex(run.x);
  run.x += run.vx * dt;
  run.vy += 980 * dt;
  run.y += run.vy * dt;
  const i = run.course.tileIndex(run.x);
  const tile = run.course.terrain(i);
  run.grounded = false;
  if (run.x < tile.edge && previousY <= tile.y && run.y >= tile.y) {
    run.y = tile.y;
    run.vy = 0;
    run.fuel = MAX_FUEL;
    run.grounded = true;
    if (tile.puddle !== null && run.x >= tile.puddle && run.x < tile.puddle + 70) run.slowed = 0.55;
  } else if (previousTile !== i && previousY > tile.y && run.y > tile.y) {
    run.over = true;
  }
  const beam = tile.beam;
  if (beam && run.x + 12 > beam.left && run.x - 12 < beam.right && run.y - 62 < beam.bottom) {
    run.over = true;
    run.crash = 'beam';
  }
  if (run.beanTile !== i) {
    run.beanTile = i;
    run.beanMask = 0;
  }
  if (!run.over) tile.beans.forEach((bean, index) => {
    const bit = 1 << index;
    if ((run.beanMask & bit) || Math.hypot(run.x - bean.x, run.y - 18 - bean.y) >= 34) return;
    run.beanMask |= bit;
    run.fuel = Math.min(MAX_FUEL, run.fuel + 1);
  });
  run.distance = Math.floor((run.x - START) / 10);
  if (run.y > 465) run.over = true;
}
