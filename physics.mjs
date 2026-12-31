export const FLOOR = 330;
export const START = 110;
export const MAX_FUEL = 3;
const route = [
  { ground: 390, gap: 105, rise: 0 },
  { ground: 270, gap: 145, rise: 40, puddle: 85 },
  { ground: 230, gap: 185, rise: 95, sign: 'PALIER BAS' },
  { ground: 280, gap: 610, rise: 35, sign: '3 PROUTS' },
  { ground: 270, gap: 835, rise: 35, sign: 'HARICOTS OBLIGATOIRES', bean: 405 },
  { ground: 280, gap: 155, rise: 35, sign: 'ENCORE UN TROU' },
];
const offsets = [0];
for (const tile of route) offsets.push(offsets.at(-1) + tile.ground + tile.gap);
const loopWidth = offsets.at(-1);

export function terrain(i) {
  const slot = i % route.length;
  const spec = route[slot];
  const start = Math.floor(i / route.length) * loopWidth + offsets[slot];
  const edge = start + spec.ground;
  const y = FLOOR - spec.rise;
  return { start, edge, end: edge + spec.gap, y, sign: spec.sign,
    puddle: spec.puddle === undefined ? null : start + spec.puddle,
    beanX: spec.bean === undefined ? null : edge + spec.bean,
    beanY: y - 127,
  };
}

export function tileIndex(x) {
  const lap = Math.floor(x / loopWidth);
  const offset = x - lap * loopWidth;
  return lap * route.length + offsets.findIndex((edge) => offset < edge) - 1;
}

export function newRun() {
  return { x: START, y: FLOOR, vx: 185, vy: 0, fuel: MAX_FUEL,
    running: false, over: false, distance: 0, lastBean: -1, slowed: 0, grounded: true };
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
  const previousTile = tileIndex(run.x);
  run.x += run.vx * dt;
  run.vy += 980 * dt;
  run.y += run.vy * dt;
  const i = tileIndex(run.x);
  const tile = terrain(i);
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
  if (tile.beanX !== null && run.lastBean !== i &&
      Math.hypot(run.x - tile.beanX, run.y - 18 - tile.beanY) < 34) {
    run.lastBean = i;
    run.fuel = Math.min(MAX_FUEL, run.fuel + 1);
  }
  run.distance = Math.floor((run.x - START) / 10);
  if (run.y > 465) run.over = true;
}
