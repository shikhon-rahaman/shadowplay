let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  try {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur: number, delay = 0, type: OscillatorType = 'sine', vol = 0.12) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  start() {
    tone(392, 0.25, 0);
    tone(523, 0.35, 0.12);
  },
  solve() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, i * 0.11, 'triangle'));
  },
  end() {
    [784, 659, 523, 392].forEach((f, i) => tone(f, 0.5, i * 0.18, 'sine'));
  },
  pop() {
    tone(660, 0.12, 0, 'triangle', 0.1);
    tone(880, 0.14, 0.06, 'triangle', 0.08);
  },
};

['pointerdown', 'keydown', 'click'].forEach((ev) =>
  window.addEventListener(ev, () => ac(), { once: true }),
);