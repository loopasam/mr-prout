import { FLOOR, MAX_FUEL, SEGMENT, boost, newRun, step, terrain } from './physics.mjs';

import { drawPuppet, kickPuppet, makePuppet, puppetPose } from './puppet.mjs';

const WIDTH = 800;
const HEIGHT = 420;
const app = document.querySelector('#app');
const stage = document.querySelector('#stage');
const arena = document.querySelector('#arena');
const canvas = document.querySelector('#game');
const fullscreen = document.querySelector('#fullscreen');
const overlay = document.querySelector('#overlay');
const headline = document.querySelector('#headline');
const hint = document.querySelector('#hint');
const ctx = canvas.getContext('2d');
const button = document.querySelector('#action');
const score = document.querySelector('#score');
const fuel = document.querySelector('#fuel');
const fuelCount = document.querySelector('#fuel-count');
const fuelSlots = fuel.querySelectorAll('.fuel-slot');
let displayedFuel;

function drawFuel(remaining) {
  if (remaining === displayedFuel) return;
  displayedFuel = remaining;
  fuel.setAttribute('aria-valuenow', String(remaining));
  fuelCount.textContent = remaining + '/' + MAX_FUEL;
  fuelSlots.forEach((slot, index) => slot.classList.toggle('is-filled', index < remaining));
}

const record = document.querySelector('#best');
const status = document.querySelector('#status');
let run = newRun();
let puppet = makePuppet();
let best = 0;
try { best = Number(localStorage.getItem('mr-prout-best')) || 0; } catch {}
let particles = [];

function act() {
  if (run.over) {
    run = newRun();
    puppet = makePuppet();
    particles = [];
  }
  const { vx, vy } = run;
  if (!boost(run)) return;
  kickPuppet(puppet, run.vx - vx, run.vy - vy);
  overlay.hidden = true;
  status.textContent = 'Atterris pour recharger tes prouts.';
  for (let i = 0; i < 8; i++) {
    particles.push({ x: run.x - 14, y: run.y - 10, vx: -35 - Math.random() * 110,
      vy: 10 + Math.random() * 60, life: 0.3 + Math.random() * 0.35 });
  }
}

button.addEventListener('click', act);
window.addEventListener('keydown', (event) => {
  if (event.target === fullscreen) return;
  if (event.code !== 'Space' || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  if (!event.repeat) act();
});

function resize() {
  const scale = Math.min(stage.clientWidth / WIDTH, stage.clientHeight / HEIGHT);
  if (scale <= 0) return;
  const width = WIDTH * scale;
  const height = HEIGHT * scale;
  arena.style.width = width + 'px';
  arena.style.height = height + 'px';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.max(1, Math.round(width * dpr));
  const pixelHeight = Math.max(1, Math.round(height * dpr));
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  ctx.setTransform(pixelWidth / WIDTH, 0, 0, pixelHeight / HEIGHT, 0, 0);
  draw();
}

if (document.fullscreenEnabled && app.requestFullscreen) {
  fullscreen.hidden = false;
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement === app) await document.exitFullscreen();
      else await app.requestFullscreen();
    } catch {
      status.textContent = 'Plein écran indisponible : vous pouvez continuer à jouer ici.';
    }
  });
  document.addEventListener('fullscreenchange', () => {
    fullscreen.setAttribute('aria-pressed', String(document.fullscreenElement === app));
    resize();
  });
}

function circle(x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function rect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function draw() {
  const camera = Math.max(0, run.x - 185);
  rect(0, 0, 800, 420, '#322451');
  circle(663, 91, 49, '#ffcf66');
  for (let i = -1; i < 8; i++) {
    const x = i * 144 - (camera * 0.25) % 144;
    rect(x, 218 - (i % 3) * 16, 112, 202, '#473361');
    rect(x + 16, 248 - (i % 3) * 16, 12, 16, '#765c85');
  }
  rect(0, FLOOR, 800, 90, '#21152e');
  for (let i = Math.floor(camera / SEGMENT); i * SEGMENT < camera + 800; i++) {
    const tile = terrain(i);
    const x = i * SEGMENT - camera;
    const width = tile.edge - i * SEGMENT;
    rect(x, FLOOR, width, 90, '#725032');
    rect(x, FLOOR, width, 9, '#a3c664');
    if (tile.puddle !== null) rect(tile.puddle - camera, FLOOR - 3, 70, 8, '#6cd4ef');
    if (run.lastBean !== i) {
      const bx = tile.beanX - camera;
      circle(bx, tile.beanY, 13, '#ffd96e');
      circle(bx + 3, tile.beanY - 2, 6, '#a34056');
      circle(bx - 3, tile.beanY + 3, 5, '#a34056');
    }
  }
  for (const p of particles) {
    ctx.globalAlpha = Math.min(0.8, p.life * 2);
    circle(p.x - camera, p.y, 11 - p.life * 8, '#d8ef83');
  }
  ctx.globalAlpha = 1;
  drawPuppet(ctx, run.x - camera, run.y, puppetPose(puppet, {
    distance: run.x,
    moving: run.running && !run.over,
    airborne: run.y !== FLOOR || run.vy !== 0,
    vy: run.vy,
  }));
}

let previous;
let accumulator = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - (previous ?? now)) / 1000);
  previous = now;
  accumulator += dt;
  puppet.age += dt;
  const wasOver = run.over;
  while (accumulator >= 1 / 120) {
    step(run, 1 / 120);
    accumulator -= 1 / 120;
  }
  for (const p of particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  particles = particles.filter((p) => p.life > 0);
  if (!wasOver && run.over) {
    if (run.distance > best) {
      best = run.distance;
      try { localStorage.setItem('mr-prout-best', String(best)); } catch {}
    }
    headline.textContent = run.distance + ' m — Plouf !';
    hint.textContent = 'Espace ou bouton Rejouer';
    overlay.hidden = false;
    status.textContent = run.distance + ' m ! Espace ou le bouton pour rejouer.';
  }
  button.textContent = run.over ? 'Rejouer' : run.running ? 'Prout !' : 'Décoller';
  score.textContent = run.distance + ' m';
  drawFuel(run.fuel);
  record.textContent = 'Record : ' + best + ' m';
  draw();
  requestAnimationFrame(frame);
}
resize();
if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
window.addEventListener('resize', resize);
if (window.matchMedia) {
  const watchDpr = () => {
    const query = window.matchMedia('(resolution: ' + window.devicePixelRatio + 'dppx)');
    query.addEventListener?.('change', () => {
      resize();
      watchDpr();
    }, { once: true });
  };
  watchDpr();
}
requestAnimationFrame(frame);
