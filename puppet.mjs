// The rig follows the physics body's foot anchor; none of these angles affect collisions.
const INK = '#251630';
const SKIN = '#f6b485';
const SHIRT = '#38847d';
const RED = '#d94e58';
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function makePuppet() {
  return { age: 0, kick: 0 };
}

export function kickPuppet(puppet, deltaX, deltaY) {
  puppet.age = 0;
  puppet.kick = clamp(Math.hypot(deltaX, deltaY) / 430, 0, 1.7);
}

export function puppetPose(puppet, { distance, moving, airborne, vy }) {
  const { age, kick } = puppet;
  const recoil = (lag, speed) => {
    const t = Math.max(0, age - lag);
    return kick * Math.exp(-7 * t) * Math.sin(speed * t);
  };
  const body = recoil(0, 18);
  const head = recoil(0.025, 20);
  const arms = recoil(0.035, 17);
  const legs = recoil(0.05, 19);
  const stride = moving && !airborne ? Math.sin(distance / 16) : 0;
  const flight = airborne ? clamp(vy / 420, -1, 1) : 0;
  return {
    bob: -Math.abs(stride) * 1.8 + body * 2,
    torso: -0.07 + flight * 0.13 - body * 0.38,
    head: flight * 0.07 - head * 0.5,
    jaw: 2 + Math.max(0, head) * 8 + Math.max(0, -flight) * 3,
    farArm: 0.1 + stride * 0.58 + arms * 1.2,
    nearArm: -0.24 - stride * 0.58 - arms * 1.1,
    farElbow: -0.36 - arms * 0.4,
    nearElbow: -0.52 - arms * 0.5,
    farLeg: 0.08 - stride * 0.55 + flight * 0.2 + legs * 0.8,
    nearLeg: -0.16 + stride * 0.55 - flight * 0.13 - legs * 0.55,
    farKnee: 0.1 + Math.max(0, -stride) * 0.36 + Math.max(0, legs) * 0.85,
    nearKnee: 0.1 + Math.max(0, stride) * 0.36 + Math.max(0, legs) * 0.65,
  };
}

export function drawPuppet(ctx, x, y, pose) {
  function oval(x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function joint(x, y, angle, draw) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    draw();
    ctx.restore();
  }

  function arm(x, angle, elbow, sleeve) {
    joint(x, -14, angle, () => {
      oval(0, 4, 4.5, 8, sleeve);
      joint(0, 9, elbow, () => {
        oval(0, 4, 3, 6, SKIN);
        oval(0, 9, 4, 4, SKIN);
      });
    });
  }

  function leg(x, angle, knee, pants) {
    joint(x, 1, angle, () => {
      oval(0, 4, 4.5, 7, pants);
      joint(0, 8, knee, () => {
        oval(0, 4, 3.6, 6, pants);
        oval(2, 8, 6.5, 3, INK);
      });
    });
  }

  joint(x, y - 20 + pose.bob, pose.torso, () => {
    leg(5, pose.farLeg, pose.farKnee, '#544d71');
    arm(11, pose.farArm, pose.farElbow, '#265b60');
    oval(0, -8, 14, 14, SHIRT);
    box(-10, -2, 20, 4, '#fff6dd');
    oval(11, 0, 4, 4, RED);
    leg(-5, pose.nearLeg, pose.nearKnee, '#71618a');
    joint(1, -22, pose.head, () => {
      oval(0, -8 + pose.jaw, 17, 9, SKIN);
      oval(5, -8 + pose.jaw * 0.85, 5, 1 + pose.jaw * 0.35, INK);
      oval(0, -16, 19, 12, SKIN);
      oval(17, -13, 5, 4, SKIN);
      oval(4, -17, 1.8, 2, INK);
      oval(12, -17, 1.8, 2, INK);
      box(-17, -28, 37, 5, RED);
      box(-14, -35, 28, 7, '#a82e47');
      oval(0, -36, 4.5, 4.5, '#ffcf66');
    });
    arm(-10, pose.nearArm, pose.nearElbow, '#53a39a');
  });
}
