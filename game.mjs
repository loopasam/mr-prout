import { makeProutSfx } from './sfx.mjs?v=0.2.2';
import { advanceBackdrop, backdropColors, districtAt, newBackdrop } from './district.mjs?v=0.2.2';
import { BONUS_NAMES, CRUMBLE_TIME, DOOM_WIDTH, FLOOR, MAX_FUEL, PUDDLE_WIDTH, boost, newRun, step } from './physics.mjs?v=0.2.2';

import { drawPuppet, kickPuppet, makePuppet, puppetPose } from './puppet.mjs?v=0.2.2';

const WIDTH = 800;
const HEIGHT = 420;
const app = document.querySelector('#app');
const stage = document.querySelector('#stage');
const arena = document.querySelector('#arena');
const canvas = document.querySelector('#game');
const fullscreen = document.querySelector('#fullscreen');
const sound = document.querySelector('#sound');
const sfx = makeProutSfx(window.AudioContext || window.webkitAudioContext);
let muted = false;
try { muted = localStorage.getItem('mr-prout-muted') === 'true'; } catch {}

function reflectSound() {
  sound.setAttribute('aria-pressed', String(!muted));
  sound.title = muted ? 'Activer les bruitages' : 'Couper les bruitages';
}

if (sfx.supported) {
  sound.hidden = false;
  reflectSound();
  sound.addEventListener('click', () => {
    muted = !muted;
    reflectSound();
    try { localStorage.setItem('mr-prout-muted', String(muted)); } catch {}
  });
}
const overlay = document.querySelector('#overlay');
const headline = document.querySelector('#headline');
const hint = document.querySelector('#hint');
const ctx = canvas.getContext('2d');
const button = document.querySelector('#action');
const score = document.querySelector('#score');
const power = document.querySelector('#power');
const bonusColors = { turbo: '#ff985e', ghost: '#a4edfa', shield: '#e8beff' };
const bonusMarks = { turbo: 'T', ghost: 'F', shield: 'S' };
const levelLabel = document.querySelector('#level');
const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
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
let backdrop = newBackdrop();
let puppet = makePuppet();
let best = 0;
try { best = Number(localStorage.getItem('mr-prout-best')) || 0; } catch {}
let particles = [];

function act(withSound = true) {
  if (run.over) {
    run = newRun();
    backdrop = newBackdrop();
    levelLabel.textContent = 'Tuto';
    puppet = makePuppet();
    particles = [];
  }
  const { vx, vy } = run;
  if (!boost(run)) return false;
  if (withSound && !muted) sfx.play();
  drawFuel(run.fuel);
  kickPuppet(puppet, run.vx - vx, run.vy - vy);
  overlay.hidden = true;
  status.textContent = run.lastBoost ? BONUS_NAMES[run.lastBoost] + ' !' : 'Atterris pour recharger tes prouts.';
  const color = bonusColors[run.lastBoost] ?? '#d8ef83';
  for (let i = 0; i < (run.lastBoost ? 16 : 8); i++) {
    particles.push({ x: run.x - 14, y: run.y - 10, vx: -35 - Math.random() * 110,
      vy: 10 + Math.random() * 60, color, life: 0.3 + Math.random() * 0.35 });
  }
  return true;
}

const isPlaySurface = (event) => {
  const control = event.target.closest?.('button, a, input, select, textarea');
  return !control || control === button;
};

let consumedPointer = false;
let audioPointer = null;
app.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  consumedPointer = isPlaySurface(event);
  audioPointer = null;
  if (!consumedPointer) return;
  const touch = event.pointerType === 'touch' || event.pointerType === 'pen';
  if (act(!touch) && touch) audioPointer = event.pointerId;
});
app.addEventListener('pointerup', (event) => {
  if (audioPointer !== event.pointerId) return;
  audioPointer = null;
  // Touch/pen pointerup is a browser user-activation event for unlocking audio.
  if (!muted) sfx.play();
});
app.addEventListener('pointercancel', (event) => {
  if (audioPointer === event.pointerId) audioPointer = null;
});
app.addEventListener('click', (event) => {
  if (event.detail > 0 && consumedPointer) {
    consumedPointer = false;
    return;
  }
  if (isPlaySurface(event)) act();
});
window.addEventListener('keydown', (event) => {
  const control = event.target?.closest?.('button, a, input, select, textarea');
  if (control && control !== button) return;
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

function sign(x, y, label, color, stem = 58) {
  ctx.font = 'bold 15px system-ui';
  ctx.textAlign = 'center';
  const width = ctx.measureText(label).width + 16;
  rect(x - 2, y - stem, 4, stem, '#b08a63');
  rect(x - width / 2, y - stem - 24, width, 24, '#221530');
  ctx.fillStyle = color;
  ctx.fillText(label, x, y - stem - 7);
}

function draw() {
  const camera = Math.max(0, run.x - 185);
  const [sky, moon, skyline, windows] = backdropColors(backdrop);
  rect(0, 0, WIDTH, HEIGHT, sky);
  circle(663, 91, 49, moon);
  for (let i = -1; i < 8; i++) {
    const x = i * 144 - (camera * 0.25) % 144;
    rect(x, 218 - (i % 3) * 16, 112, 202, skyline);
    rect(x + 16, 248 - (i % 3) * 16, 12, 16, windows);
  }
  rect(0, FLOOR, 800, 90, '#21152e');
  for (let i = run.course.tileIndex(camera); ; i++) {
    const tile = run.course.terrain(i);
    if (tile.start >= camera + WIDTH) break;
    const x = tile.start - camera;
    const width = tile.edge - tile.start;
    const crumbling = i === run.crumbleTile;
    if (!crumbling || run.crumbleAge < CRUMBLE_TIME) {
      const cap = tile.surface === 'spring' ? '#dc84f6' : tile.surface === 'crumble' ? '#f4a066'
        : tile.surface === 'step' ? '#ffe180' : '#a3c664';
      rect(x, tile.y, width, HEIGHT - tile.y, '#725032');
      rect(x, tile.y, width, 9, cap);
      if (tile.surface === 'spring' || tile.surface === 'crumble') {
        for (let dx = 8; dx < width - 8; dx += 18) {
          rect(x + dx, tile.y + 2, crumbling ? 3 : 6, crumbling ? 18 : 4, '#422342');
        }
      }
    }
    if (tile.puddle !== null) {
      const px = tile.puddle - camera;
      rect(px, tile.y - 3, PUDDLE_WIDTH, 9, '#6cd4ef');
      rect(px + 6, tile.y, 13, 2, '#e0faff');
      rect(px + 23, tile.y + 3, 12, 2, '#e0faff');
    }
    if (tile.doom !== null) {
      const px = tile.doom - camera;
      rect(px, tile.y - 8, DOOM_WIDTH, 11, '#5b2b30');
      rect(px, tile.y - 8, DOOM_WIDTH, 2, '#ff7860');
      for (let stripe = 3; stripe < DOOM_WIDTH - 6; stripe += 12) {
        rect(px + stripe, tile.y - 5, 6, 4, '#ffb270');
      }
      ctx.fillStyle = '#ff7860';
      ctx.font = 'bold 20px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('!', px + DOOM_WIDTH / 2, tile.y - 14);
    }
    if (tile.sign) {
      const x = (tile.puddle === null ? tile.edge - 93 : tile.puddle + PUDDLE_WIDTH / 2) - camera;
      sign(x, tile.y, tile.sign, tile.puddle === null ? '#ffdb7b' : '#9aeaff');
    }
    for (const { left, right, bottom } of tile.beams) {
      const bx = left - camera;
      const width = right - left;
      rect(bx + 5, 0, 3, bottom - 15, '#c9b6dd');
      rect(bx + width - 8, 0, 3, bottom - 15, '#c9b6dd');
      rect(bx, bottom - 18, width, 18, '#52304d');
      for (let stripe = 0; stripe < width; stripe += 12) {
        rect(bx + stripe, bottom - 8, Math.min(6, width - stripe), 8, '#ffcf66');
      }
    }
    const bonus = tile.bonus;
    if (bonus && i >= run.beanTile && i !== run.bonusTile) {
      const bx = bonus.x - camera;
      circle(bx, bonus.y, 24, '#17102a');
      circle(bx, bonus.y, 19, bonusColors[bonus.kind]);
      ctx.fillStyle = '#251530';
      ctx.font = 'bold 20px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(bonusMarks[bonus.kind], bx, bonus.y + 7);
    }
    const trap = tile.ruinedSlip;
    if (trap && i >= run.beanTile && i !== run.trapTile) {
      const x = trap.x - camera, y = trap.y;
      circle(x, y, 25, '#ff6970');
      circle(x, y, 22, '#431d36');
      rect(x - 14, y - 12, 28, 5, '#ffe1ad');
      rect(x - 12, y - 7, 24, 8, '#e74c63');
      rect(x - 6, y + 1, 12, 8, '#e74c63');
      rect(x + 1, y - 2, 6, 5, '#431d36');
      ctx.fillStyle = '#ffe9c5';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('−2', x, y + 19);
    }
    if (i >= run.beanTile) tile.beans.forEach((bean, index) => {
      if (i === run.beanTile && (tile.choice ? run.beanMask : run.beanMask & (1 << index))) return;
      const bx = bean.x - camera;
      const by = bean.y;
      circle(bx, by, 25, '#ffd96e44');
      rect(bx - 13, by - 16, 26, 32, '#e3ba8c');
      rect(bx - 12, by - 11, 24, 21, '#b4374f');
      rect(bx - 12, by + 2, 24, 8, '#6c3240');
      circle(bx - 4, by + 3, 3, '#edaf73');
      circle(bx + 4, by + 5, 3, '#edaf73');
      rect(bx - 15, by - 17, 30, 4, '#fff0c5');
      rect(bx - 15, by + 13, 30, 4, '#fff0c5');
      ctx.fillStyle = '#fff0c5';
      ctx.font = 'bold 6px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('HARICOTS', bx, by - 3);
    });
  }
  if (run.trapFlash > 0 && !run.over) {
    const x = Math.max(90, run.x - camera);
    sign(x, run.y - 83, 'SLIP RUINÉ', '#ff9aa0', 0);
  } else if (run.slowed > 0 && !run.over) {
    sign(run.x - camera, run.y - 78, 'RALENTI', '#9aeaff', 0);
  }
  for (const p of particles) {
    ctx.globalAlpha = Math.min(0.8, p.life * 2);
    circle(p.x - camera, p.y, 11 - p.life * 8, p.color);
  }
  ctx.globalAlpha = 1;
  drawPuppet(ctx, run.x - camera, run.y, puppetPose(puppet, {
    distance: run.x,
    moving: run.running && !run.over,
    airborne: !run.grounded,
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
    const result = run.crash === 'accident' ? 'Slip HS !'
      : run.crash === 'beam' ? 'Bonk !' : 'Plouf !';
    if (run.crash === 'accident') {
      const colors = ['#8d4f32', '#ba7442', '#633830'];
      for (let i = 0; i < 26; i++) {
        particles.push({ x: run.x, y: run.y - 10, vx: (Math.random() - .5) * 230,
          vy: -35 - Math.random() * 125, color: colors[i % colors.length], life: .3 + Math.random() * .55 });
      }
    }
    headline.textContent = run.distance + ' m — ' + result;
    hint.textContent = 'Touche l’écran ou appuie sur Espace';
    overlay.hidden = false;
    status.textContent = run.distance + ' m ! Espace ou le bouton pour rejouer.';
  }
  button.textContent = run.over ? 'Rejouer' : run.running ? 'Prout !' : 'Décoller';
  const level = districtAt(run);
  if (level !== backdrop.level) levelLabel.textContent = level ? 'Niveau ' + level : 'Tuto';
  advanceBackdrop(backdrop, level, dt, motion?.matches);
  score.textContent = run.distance + ' m';
  drawFuel(run.fuel);
  const equipped = [BONUS_NAMES[run.special], run.shield ? BONUS_NAMES.shield : null].filter(Boolean).join(' · ');
  if (power.textContent !== equipped) power.textContent = equipped;
  power.hidden = !equipped;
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
