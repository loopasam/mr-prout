export const FLOOR = 330;
export const START = 110;
export const MAX_FUEL = 3;
export const SEGMENT = 600;

export function terrain(i) {
  const start = i * SEGMENT;
  const gap = Math.min(208, 104 + i * 6 + ((i * 37) % 49));
  return {
    edge: start + SEGMENT - gap,
    end: start + SEGMENT,
    puddle: i > 0 ? start + 120 + (i * 23) % 124 : null,
    beanX: start + SEGMENT - gap / 2,
    beanY: FLOOR - 102 - (i % 3) * 20,
  };
}

export function groundedAt(x) {
  return x < terrain(Math.floor(x / SEGMENT)).edge;
}

export function newRun() {
  return { x: START, y: FLOOR, vx: 185, vy: 0, fuel: MAX_FUEL,
    running: false, over: false, distance: 0, lastBean: -1, slowed: 0 };
}

export function boost(run) {
  if (run.over || run.fuel === 0 || run.y > FLOOR + 42) return false;
  run.running = true;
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
  run.x += run.vx * dt;
  run.vy += 980 * dt;
  run.y += run.vy * dt;
  const i = Math.floor(run.x / SEGMENT);
  const tile = terrain(i);
  if (previousY <= FLOOR && run.y >= FLOOR && groundedAt(run.x)) {
    run.y = FLOOR;
    run.vy = 0;
    run.fuel = MAX_FUEL;
    if (tile.puddle !== null && run.x >= tile.puddle && run.x < tile.puddle + 70) run.slowed = 0.55;
  }
  if (run.lastBean !== i && Math.hypot(run.x - tile.beanX, run.y - 18 - tile.beanY) < 27) {
    run.lastBean = i;
    run.fuel = Math.min(MAX_FUEL, run.fuel + 1);
  }
  run.distance = Math.floor((run.x - START) / 10);
  if (run.y > 465) run.over = true;
}
