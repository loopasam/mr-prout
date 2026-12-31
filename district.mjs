const districts = [
  ['322451', 'ffcf66', '473361', '765c85'],
  ['294253', 'ffdb95', '354d64', '7097a1'],
  ['62324c', 'ffae79', '723d55', 'bb7180'],
  ['263355', 'd6e8ff', '353c71', '7786c6'],
  ['4d2835', 'ffc186', '652e43', 'c47789'],
].map((palette) => palette.map((hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))));

export function districtAt(run) {
  return run.course.terrain(run.course.tileIndex(run.x)).level;
}

export function newBackdrop() {
  return { level: 0, elapsed: 0.8, from: districts[0], colors: districts[0] };
}

export function advanceBackdrop(backdrop, level, dt, reduceMotion) {
  if (level !== backdrop.level) {
    backdrop.level = level;
    backdrop.from = backdrop.colors;
    backdrop.elapsed = 0;
  }
  const target = districts[Math.min(level, districts.length - 1)];
  const duration = 0.8;
  backdrop.elapsed = reduceMotion ? duration : Math.min(duration, backdrop.elapsed + dt);
  if (backdrop.elapsed >= duration) {
    backdrop.colors = target;
    return;
  }
  const time = backdrop.elapsed / duration;
  const weight = time * time * (3 - 2 * time);
  backdrop.colors = backdrop.from.map((color, i) => color.map((start, j) =>
    Math.round(start + (target[i][j] - start) * weight)));
}

export function backdropColors(backdrop) {
  return backdrop.colors.map((rgb) => 'rgb(' + rgb.join(',') + ')');
}
