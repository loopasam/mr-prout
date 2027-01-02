// Short, non-musical sound effects. Upper harmonics keep them audible on phone speakers.
const voices = [
  { length: .43, pitch: 105, fall: 59, shape: t => (1-t)**1.4 * (.7+.3*Math.sin(t*52)), buzz: .36, air: .39 },
  { length: .32, pitch: 169, fall: 92, shape: t => .85*Math.exp(-((t-.14)**2)/.015)+.74*Math.exp(-((t-.61)**2)/.021), buzz: .28, air: .46 },
  { length: .12, pitch: 240, fall: 61, shape: t => (1-t)**4, buzz: .15, air: .26 },
];

function synthesize(context, voice, random) {
  const { sampleRate } = context;
  const frames = Math.floor(sampleRate * voice.length);
  const buffer = context.createBuffer(1, frames, sampleRate);
  const data = buffer.getChannelData(0);
  let phase = 0, noise = 0;
  for (let i = 1; i < frames; i++) {
    const t = i / frames;
    phase += (voice.pitch - voice.fall*t + 18*Math.sin(32*t)) / sampleRate;
    const sample = random()*2-1;
    noise = .74*noise + .26*sample;
    const angle = Math.PI*2*phase;
    const rasp = .36*Math.sin(angle) + .35*Math.sin(2*angle) + .2*Math.sin(3*angle) + .09*Math.sin(5*angle);
    const envelope = voice.shape(t) * Math.min(1, i/(sampleRate*.006), (frames-i)/(sampleRate*.012));
    data[i] = envelope * (voice.buzz*rasp + voice.air*(noise+.22*sample));
  }
  return buffer;
}

export function makeProutSfx(AudioContext, random = Math.random) {
  let context, last = -1;
  const buffer = [];
  const supported = typeof AudioContext === 'function';

  function play() {
    if (!supported) return;
    try {
      context ??= new AudioContext();
      let voice = Math.floor(random() * (voices.length - Number(last >= 0)));
      if (last >= 0 && voice >= last) voice++;
      last = voice;
      const sound = buffer[voice] ??= synthesize(context, voices[voice], random);
      const rate = .94 + random()*.14;
      const start = () => {
        const source = context.createBufferSource();
        source.buffer = sound;
        source.playbackRate.value = rate;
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
