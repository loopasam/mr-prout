// A short, non-musical raspberry: irregular pulses and filtered noise.
export function makeProutSfx(AudioContext, random = Math.random) {
  let context, buffer;
  const supported = typeof AudioContext === 'function';

  function play() {
    if (!supported) return;
    try {
      context ??= new AudioContext();
      if (!buffer) {
        const frames = Math.floor(context.sampleRate * 0.28);
        buffer = context.createBuffer(1, frames, context.sampleRate);
        const data = buffer.getChannelData(0);
        let phase = 0, noise = 0;
        for (let i = 0; i < frames; i++) {
          const t = i / frames;
          phase += (78 - 48 * t + 12 * Math.sin(t * 37)) / context.sampleRate;
          noise = 0.8 * noise + 0.2 * (random() * 2 - 1);
          const buzz = 2 * (phase % 1) - 1;
          const envelope = Math.min(1, t * 50) * (1 - t) ** 1.65;
          data[i] = envelope * (0.29 * buzz + 0.42 * noise) * (0.72 + 0.28 * Math.sin(t * 64));
        }
      }
      const start = () => {
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = 0.88 + random() * 0.27;
        source.connect(context.destination);
        source.start();
      };
      if (context.state === 'suspended' || context.state === 'interrupted') {
        context.resume().then(start).catch(() => {});
      } else {
        start();
      }
    } catch {
      // The game remains playable if audio is unavailable.
    }
  }

  return { supported, play };
}
