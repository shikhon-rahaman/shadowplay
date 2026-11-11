import { Mesh, PlaneGeometry, MeshBasicMaterial, CanvasTexture } from '@iwsdk/core';
import { sfx } from './sound.js';

type Pose = 'none' | 'bird' | 'rabbit' | 'wolf';
type Anchor = { x: number; y: number } | null;

const W = 1024;
const H = 640;
const INK = '#1a1410';
const PAPER = '#f1e6d0';
const ACCENT = '#c9553b';
const SOLVE_MS = 2600;
const NEXT_MS = 3600;
const GROUND = 520;
const MAX_ANIMALS = 10;
const SPAWN_GAP_MS = 1400;

type Ctx = CanvasRenderingContext2D;

function bird(c: Ctx, x: number, y: number, s: number, flap: number) {
  c.fillStyle = INK;
  c.beginPath();
  c.ellipse(x, y, 34 * s, 16 * s, 0, 0, Math.PI * 2);
  c.fill();
  const lift = Math.sin(flap) * 30 * s;
  c.beginPath();
  c.moveTo(x - 10 * s, y);
  c.lineTo(x - 40 * s, y - 40 * s + lift);
  c.lineTo(x + 10 * s, y - 4 * s);
  c.fill();
  c.beginPath();
  c.moveTo(x + 28 * s, y - 4 * s);
  c.lineTo(x + 52 * s, y);
  c.lineTo(x + 28 * s, y + 6 * s);
  c.fill();
}

function rabbitSil(c: Ctx, x: number, y: number, s: number, flip: number) {
  c.save();
  c.translate(x, y);
  c.scale(flip * s, s);
  c.fillStyle = INK;
  c.beginPath();
  c.ellipse(0, -34, 40, 28, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(38, -52, 20, 0, Math.PI * 2);
  c.fill();
  c.fillRect(30, -100, 9, 46);
  c.fillRect(46, -104, 9, 50);
  c.beginPath();
  c.arc(-40, -38, 10, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function wolfSil(c: Ctx, x: number, y: number, s: number, flip: number, t: number) {
  c.save();
  c.translate(x, y);
  c.scale(flip * s, s);
  c.fillStyle = INK;
  c.beginPath();
  c.ellipse(0, -62, 64, 28, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(66, -84, 24, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(84, -90);
  c.lineTo(122, -78);
  c.lineTo(84, -70);
  c.fill();
  c.beginPath();
  c.moveTo(56, -102);
  c.lineTo(62, -134);
  c.lineTo(76, -104);
  c.fill();
  c.beginPath();
  c.moveTo(70, -104);
  c.lineTo(84, -132);
  c.lineTo(90, -100);
  c.fill();
  c.beginPath();
  c.moveTo(-58, -70);
  c.lineTo(-110, -100);
  c.lineTo(-62, -50);
  c.fill();
  const sw = Math.sin(t / 120) * 10;
  c.fillRect(-40 + sw, -40, 12, 40);
  c.fillRect(-18 - sw, -40, 12, 40);
  c.fillRect(22 + sw, -40, 12, 40);
  c.fillRect(44 - sw, -40, 12, 40);
  c.restore();
}

function level1(c: Ctx, p: number, t: number) {
  c.fillStyle = '#d9cdb4';
  c.fillRect(640, 90, 280, 260);
  c.fillStyle = PAPER;
  c.beginPath();
  c.arc(780, 190, 44, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = INK;
  c.fillRect(120, 440, 560, 70);
  c.fillStyle = ACCENT;
  c.fillRect(150, 400, 400, 50);
  c.fillStyle = INK;
  c.beginPath();
  c.arc(250, 380, 58, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = PAPER;
  c.fillStyle = PAPER;
  c.lineWidth = 6;
  if (p < 0.25) {
    c.beginPath();
    c.arc(230, 378, 12, 0, Math.PI);
    c.stroke();
    c.beginPath();
    c.arc(272, 378, 12, 0, Math.PI);
    c.stroke();
    c.fillStyle = INK;
    c.font = 'bold 40px sans-serif';
    c.fillText('z', 330, 330 - Math.sin(t / 400) * 8);
    c.fillText('Z', 360, 290 - Math.sin(t / 400) * 8);
  } else {
    c.beginPath();
    c.arc(230, 376, 11, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(272, 376, 11, 0, Math.PI * 2);
    c.fill();
  }
  if (p > 0) bird(c, -80 + p * 1100, 230 - Math.sin(p * 5) * 50, 1.6, t / 70);
}

function level2(c: Ctx, p: number, t: number) {
  c.fillStyle = INK;
  c.fillRect(0, 470, W, 20);
  for (let x = 60; x < W; x += 180) c.fillRect(x, 400, 28, 130);
  const x = 700 + p * 520;
  const y = 380 - p * 260;
  c.beginPath();
  c.ellipse(x, y, 46, 30, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(x + 44, y - 20, 20, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(x + 60, y - 24);
  c.lineTo(x + 92, y - 16);
  c.lineTo(x + 60, y - 10);
  c.fill();
  if (p > 0) {
    c.beginPath();
    c.moveTo(x - 10, y - 10);
    c.lineTo(x - 50, y - 60 + Math.sin(t / 60) * 30);
    c.lineTo(x + 20, y - 14);
    c.fill();
  } else {
    c.fillStyle = PAPER;
    c.beginPath();
    c.arc(x + 48, y - 24, 4, 0, Math.PI * 2);
    c.fill();
  }
}

function level3(c: Ctx, p: number, t: number) {
  c.fillStyle = INK;
  c.beginPath();
  c.ellipse(512, 640, 700, 150, 0, Math.PI, 0);
  c.fill();
  c.fillStyle = PAPER;
  c.beginPath();
  c.ellipse(780, 520, 70, 22, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = INK;
  c.beginPath();
  c.ellipse(780, 524, 60, 16, 0, 0, Math.PI * 2);
  c.fill();
  if (p < 0.92) {
    const s = p > 0.8 ? 1 - (p - 0.8) * 5 : 1;
    const x = 260 + p * 520;
    const y = 470 - Math.sin(Math.min(p, 1) * Math.PI * 3) * 70 * (p > 0 ? 1 : 0);
    c.fillStyle = ACCENT;
    c.beginPath();
    c.ellipse(x, y, 52 * s, 38 * s, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(x + 50 * s, y - 20 * s, 24 * s, 0, Math.PI * 2);
    c.fill();
    c.fillRect(x + 36 * s, y - 80 * s, 10 * s, 50 * s);
    c.fillRect(x + 56 * s, y - 84 * s, 10 * s, 54 * s);
    c.fillStyle = PAPER;
    c.beginPath();
    c.arc(x + 58 * s, y - 24 * s, 4 * s, 0, Math.PI * 2);
    c.fill();
  }
}

const LEVELS: {
  target: Pose;
  hint: string;
  draw: (c: Ctx, p: number, t: number) => void;
}[] = [
  { target: 'bird', hint: 'Wake the child: make a BIRD (open hand, fingers straight)', draw: level1 },
  { target: 'wolf', hint: 'Scare the crow: make a WOLF (three fingers up, pinky down)', draw: level2 },
  { target: 'rabbit', hint: 'Help the rabbit home: make a RABBIT (two fingers up)', draw: level3 },
];

type State = 'title' | 'play' | 'solved' | 'end' | 'theater';
type Kind = 'bird' | 'rabbit' | 'wolf';

interface Animal {
  k: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseY: number;
  phase: number;
  hop: number;
  dir: number;
}

function nearest(list: Animal[], a: Animal): Animal | null {
  let best: Animal | null = null;
  let bd = Infinity;
  for (const o of list) {
    const d = Math.abs(o.x - a.x);
    if (d < bd) {
      bd = d;
      best = o;
    }
  }
  return best;
}

export class Game {
  private canvas: HTMLCanvasElement;
  private tex: CanvasTexture;
  private index = 0;
  private state: State = 'title';
  private since = 0;
  private lastPinch = false;
  private lastT = 0;
  private keyStart = false;
  private keyTheater = false;
  private keyReset = false;
  private animals: Animal[] = [];
  private lastSpawn = -99999;

  constructor(scene: any, wallZ: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W;
    this.canvas.height = H;
    this.tex = new CanvasTexture(this.canvas);
    const m = new Mesh(
      new PlaneGeometry(3.6, 2.25),
      new MeshBasicMaterial({ map: this.tex }),
    );
    m.position.set(0, 1.4, wallZ + 0.002);
    scene.add(m);
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (k === ' ') this.keyStart = true;
      if (k === 't') this.keyTheater = true;
      if (k === 'r') this.keyReset = true;
      if (k === 'n') this.advance(performance.now());
    });
  }

  private advance(now: number) {
    if (this.state === 'title' || this.state === 'theater') return;
    this.index++;
    if (this.index >= LEVELS.length) {
      this.state = 'end';
      sfx.end();
    } else {
      this.state = 'play';
    }
    this.since = now;
  }

  private spawn(k: Kind, anchor: Anchor) {
    let ax = 150 + Math.random() * 724;
    let ay = 160 + Math.random() * 140;
    if (anchor) {
      ax = (anchor.x / 3.6 + 0.5) * W;
      ay = (0.5 - (anchor.y - 1.4) / 2.25) * H;
    }
    ax = Math.min(944, Math.max(80, ax));
    ay = Math.min(380, Math.max(90, ay));
    const dir = Math.random() < 0.5 ? -1 : 1;
    const a: Animal = {
      k,
      x: ax,
      y: k === 'bird' ? ay : GROUND,
      vx: k === 'bird' ? dir * (90 + Math.random() * 60) : 0,
      vy: 0,
      baseY: ay,
      phase: Math.random() * 6,
      hop: 0.1,
      dir,
    };
    this.animals.push(a);
    if (this.animals.length > MAX_ANIMALS) this.animals.shift();
    sfx.pop();
  }

  private step(dt: number, now: number) {
    const wolves = this.animals.filter((a) => a.k === 'wolf');
    const rabbits = this.animals.filter((a) => a.k === 'rabbit');
    for (const a of this.animals) {
      if (a.k === 'bird') {
        const w = nearest(wolves, a);
        if (w && Math.abs(w.x - a.x) < 240) {
          a.baseY = Math.max(70, a.baseY - 140 * dt);
          a.vx = (a.x >= w.x ? 1 : -1) * 200;
        }
        a.x += a.vx * dt;
        a.y = a.baseY + Math.sin(now / 450 + a.phase) * 36;
        if (a.x < 40) {
          a.x = 40;
          a.vx = Math.abs(a.vx);
        }
        if (a.x > 984) {
          a.x = 984;
          a.vx = -Math.abs(a.vx);
        }
      } else if (a.k === 'rabbit') {
        const w = nearest(wolves, a);
        const scared = !!w && Math.abs(w.x - a.x) < 260;
        a.vy += 1500 * dt;
        a.y += a.vy * dt;
        a.x += a.vx * dt;
        if (a.y >= GROUND) {
          a.y = GROUND;
          a.vy = 0;
          a.vx *= 0.85;
          a.hop -= dt;
          if (a.hop <= 0) {
            const dir = scared && w ? (a.x >= w.x ? 1 : -1) : Math.random() < 0.5 ? -1 : 1;
            a.vy = scared ? -560 : -440;
            a.vx = dir * (scared ? 300 : 130);
            a.dir = dir;
            a.hop = scared ? 0.25 : 0.9 + Math.random() * 0.6;
          }
        }
        a.x = Math.min(984, Math.max(40, a.x));
      } else {
        const t = nearest(rabbits, a);
        if (t) a.dir = t.x >= a.x ? 1 : -1;
        a.x += a.dir * 80 * dt;
        if (a.x < 60) {
          a.x = 60;
          a.dir = 1;
        }
        if (a.x > 964) {
          a.x = 964;
          a.dir = -1;
        }
        a.y = GROUND;
      }
    }
  }

  update(pose: Pose, pinch: boolean, anchor: Anchor, now: number) {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastT) / 1000));
    this.lastT = now;
    const pinchStart = pinch && !this.lastPinch;
    this.lastPinch = pinch;
    const startPressed = pinchStart || this.keyStart;
    const toTheater = this.keyTheater;
    const reset = this.keyReset;
    this.keyStart = false;
    this.keyTheater = false;
    this.keyReset = false;

    if (this.state === 'title') {
      if (toTheater) {
        this.state = 'theater';
        this.animals = [];
        this.since = now;
      } else if (startPressed) {
        this.index = 0;
        this.state = 'play';
        this.since = now;
        sfx.start();
      }
    } else if (this.state === 'play' && pose === LEVELS[this.index].target) {
      this.state = 'solved';
      this.since = now;
      sfx.solve();
    } else if (this.state === 'solved' && now - this.since > NEXT_MS) {
      this.advance(now);
    } else if (this.state === 'end' && now - this.since > 7000) {
      this.state = 'theater';
      this.animals = [];
      this.since = now;
    } else if (this.state === 'theater') {
      if (toTheater) {
        this.state = 'title';
      }
      if (reset) this.animals = [];
      if (pose !== 'none' && now - this.lastSpawn > SPAWN_GAP_MS) {
        this.lastSpawn = now;
        this.spawn(pose, anchor);
      }
      this.step(dt, now);
    }
    this.draw(now);
  }

  private draw(now: number) {
    const c = this.canvas.getContext('2d')!;
    c.fillStyle = PAPER;
    c.fillRect(0, 0, W, H);
    c.textAlign = 'center';
    if (this.state === 'title') {
      c.fillStyle = INK;
      bird(c, 512, 150, 2.2, now / 120);
      c.font = 'bold 92px serif';
      c.fillText('Shadowplay', W / 2, 330);
      c.font = '32px sans-serif';
      c.fillText('Make shadow puppets with your bare hands', W / 2, 395);
      c.fillStyle = ACCENT;
      c.font = 'bold 36px sans-serif';
      c.globalAlpha = 0.6 + 0.4 * Math.sin(now / 300);
      c.fillText('Pinch your fingers to start', W / 2, 500);
      c.globalAlpha = 1;
      c.fillStyle = INK;
      c.font = '22px sans-serif';
      c.fillText('Desktop: Space = start   1 / 2 / 3 = bird / rabbit / wolf   T = Shadow Theater', W / 2, 590);
    } else if (this.state === 'end') {
      c.fillStyle = INK;
      c.font = 'bold 72px serif';
      c.fillText('The End', W / 2, H / 2 - 10);
      c.font = '30px sans-serif';
      c.fillText('Next: Shadow Theater. Call animals with your hands.', W / 2, H / 2 + 50);
    } else if (this.state === 'theater') {
      c.fillStyle = '#e6d8bb';
      c.beginPath();
      c.arc(820, 130, 70, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#d9cdb4';
      c.beginPath();
      c.ellipse(512, 720, 780, 200, 0, 0, Math.PI * 2);
      c.fill();
      for (const a of this.animals) {
        if (a.k === 'bird') {
          c.save();
          c.translate(a.x, a.y);
          c.scale(a.vx >= 0 ? 1 : -1, 1);
          bird(c, 0, 0, 1.2, now / 80 + a.phase);
          c.restore();
        } else if (a.k === 'rabbit') {
          rabbitSil(c, a.x, a.y, 1, a.dir >= 0 ? 1 : -1);
        } else {
          wolfSil(c, a.x, a.y, 1, a.dir >= 0 ? 1 : -1, now);
        }
      }
      c.fillStyle = INK;
      c.font = 'bold 30px serif';
      c.fillText('Shadow Theater', W / 2, 46);
      c.font = '22px sans-serif';
      c.fillText(
        'Make a BIRD, RABBIT or WOLF. The wolf chases the rabbits.   R = clear   T = title',
        W / 2,
        H - 22,
      );
    } else {
      const lv = LEVELS[this.index];
      const p =
        this.state === 'solved' ? Math.min(1, (now - this.since) / SOLVE_MS) : 0;
      lv.draw(c, p, now);
      c.fillStyle = INK;
      c.font = '28px sans-serif';
      c.fillText(lv.hint, W / 2, H - 28);
      c.font = 'bold 26px sans-serif';
      c.textAlign = 'left';
      c.fillText(`${this.index + 1} / ${LEVELS.length}`, 24, 40);
    }
    this.tex.needsUpdate = true;
  }
}