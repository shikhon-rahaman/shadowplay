import {
  createSystem,
  Mesh,
  PlaneGeometry,
  SphereGeometry,
  CircleGeometry,
  MeshBasicMaterial,
  InstancedMesh,
  Object3D,
  Vector3,
  CanvasTexture,
} from '@iwsdk/core';
import { Game } from './game.js';

const WALL_Z = -1.6;
const LAMP = new Vector3(0, 1.35, -0.1);
const MAX_DOTS = 260;

const EXTEND_RATIO = 1.7;
const HOLD_MS = 500;
const PINCH_DIST = 0.025;
const LAMP_GRAB_DIST = 0.18;

const FINGERS = {
  index: [6, 9],
  middle: [11, 14],
  ring: [16, 19],
  pinky: [21, 24],
} as const;

const SEGMENTS: [number, number][] = [];
for (const start of [1, 5, 10, 15, 20]) {
  const end = start === 1 ? 4 : start + 4;
  for (let i = start; i < end; i++) SEGMENTS.push([i, i + 1]);
  SEGMENTS.push([0, start]);
}
// fill the palm so the shadow looks solid
SEGMENTS.push([5, 10], [10, 15], [15, 20]);

type Pose = 'none' | 'bird' | 'rabbit' | 'wolf';

function detectPose(j: Vector3[]): Pose {
  const w = j[0];
  const ext = (name: keyof typeof FINGERS) => {
    const [prox, tip] = FINGERS[name];
    return j[tip].distanceTo(w) / j[prox].distanceTo(w) > EXTEND_RATIO;
  };
  const i = ext('index');
  const m = ext('middle');
  const r = ext('ring');
  const p = ext('pinky');
  if (i && m && r && p) return 'bird';
  if (i && m && r && !p) return 'wolf';
  if (i && m && !r && !p) return 'rabbit';
  return 'none';
}

export class ShadowplaySystem extends createSystem({}) {
  private dots!: InstancedMesh;
  private lampMesh!: Mesh;
  private dummy = new Object3D();
  private tmp = new Vector3();

  private labelCanvas!: HTMLCanvasElement;
  private labelTex!: CanvasTexture;
  private shownText = '';

  private forced: Pose | null = null;
  private candidate: Pose = 'none';
  private candidateSince = 0;
  private pose: Pose = 'none';
  private grabbing = false;

  private game!: Game;

  init() {
    const scene = this.world.scene;

    const wall = new Mesh(
      new PlaneGeometry(4, 2.5),
      new MeshBasicMaterial({ color: 0xf1e6d0 }),
    );
    wall.position.set(0, 1.4, WALL_Z);
    scene.add(wall);

    this.game = new Game(scene, WALL_Z);

    this.lampMesh = new Mesh(
      new SphereGeometry(0.05, 24, 24),
      new MeshBasicMaterial({ color: 0xffd27a }),
    );
    this.lampMesh.position.copy(LAMP);
    scene.add(this.lampMesh);

    this.dots = new InstancedMesh(
      new CircleGeometry(1, 16),
      new MeshBasicMaterial({ color: 0x1a1410 }),
      MAX_DOTS,
    );
    this.dots.frustumCulled = false;
    this.dots.count = 0;
    scene.add(this.dots);

    this.labelCanvas = document.createElement('canvas');
    this.labelCanvas.width = 512;
    this.labelCanvas.height = 128;
    this.labelTex = new CanvasTexture(this.labelCanvas);
    const label = new Mesh(
      new PlaneGeometry(1.2, 0.3),
      new MeshBasicMaterial({ map: this.labelTex, transparent: true }),
    );
    label.position.set(0, 2.45, WALL_Z + 0.005);
    scene.add(label);
    this.setLabel('pose: none');

    // Keyboard test keys: 1 bird, 2 rabbit, 3 wolf, 0 clear
    window.addEventListener('keydown', (e) => {
      if (e.key === '1') this.forced = 'bird';
      if (e.key === '2') this.forced = 'rabbit';
      if (e.key === '3') this.forced = 'wolf';
      if (e.key === '0') this.forced = null;
    });
  }

  private setLabel(text: string) {
    if (text === this.shownText) return;
    this.shownText = text;
    const ctx = this.labelCanvas.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 128);
    ctx.fillStyle = '#1a1410';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 64);
    this.labelTex.needsUpdate = true;
  }

  private project(p: Vector3): boolean {
    const dz = p.z - LAMP.z;
    if (dz > -0.05) return false;
    const t = (WALL_Z - LAMP.z) / dz;
    p.set(
      LAMP.x + (p.x - LAMP.x) * t,
      LAMP.y + (p.y - LAMP.y) * t,
      WALL_Z + 0.004,
    );
    return true;
  }

  private addDot(v: Vector3, r: number, n: number) {
    if (n >= MAX_DOTS) return n;
    this.dummy.position.copy(v);
    this.dummy.scale.set(r, r, r);
    this.dummy.updateMatrix();
    this.dots.setMatrixAt(n, this.dummy.matrix);
    return n + 1;
  }

  update() {
    const renderer: any = this.world.renderer;
    const session = renderer.xr.getSession?.();
    const frame = renderer.xr.getFrame?.();
    const refSpace = renderer.xr.getReferenceSpace?.();
    let n = 0;
    let seen: Pose = 'none';
    let pinchingNow = false;
    let anyPinch = false;
    let anchor: { x: number; y: number } | null = null;

    if (session && frame && refSpace) {
      for (const src of session.inputSources as any[]) {
        if (src.hand) {
          const spaces = Array.from(src.hand.values()) as any[];
          const raw: Vector3[] = [];
          let ok = true;
          for (const s of spaces) {
            const pose = frame.getJointPose(s, refSpace);
            if (!pose) {
              ok = false;
              break;
            }
            const q = pose.transform.position;
            raw.push(new Vector3(q.x, q.y, q.z));
          }
          if (!ok || raw.length < 25) continue;

          const found = detectPose(raw);
          if (found !== 'none') seen = found;

          const thumbTip = raw[4];
          const indexTip = raw[9];
          if (thumbTip.distanceTo(indexTip) < PINCH_DIST) {
            this.tmp.copy(thumbTip).add(indexTip).multiplyScalar(0.5);
            if (this.grabbing || this.tmp.distanceTo(LAMP) < LAMP_GRAB_DIST) {
              LAMP.copy(this.tmp);
              this.lampMesh.position.copy(LAMP);
              pinchingNow = true;
            } else {
              anyPinch = true;
            }
          }

          const pts: (Vector3 | null)[] = raw.map((v) => {
            const c = v.clone();
            return this.project(c) ? c : null;
          });

          // Centre of this hand's shadow: where a new animal appears
          let sx = 0;
          let sy = 0;
          let cnt = 0;
          for (const v of pts) {
            if (v) {
              sx += v.x;
              sy += v.y;
              cnt++;
            }
          }
          if (cnt > 0 && (found !== 'none' || !anchor)) {
            anchor = { x: sx / cnt, y: sy / cnt };
          }

          pts.forEach((v, idx) => {
            if (v) n = this.addDot(v, idx % 5 === 4 ? 0.035 : 0.045, n);
          });
          for (const [a, b] of SEGMENTS) {
            const A = pts[a];
            const B = pts[b];
            if (!A || !B) continue;
            this.tmp.copy(A).add(B).multiplyScalar(0.5);
            n = this.addDot(this.tmp, 0.04, n);
          }
        } else if (src.gripSpace) {
          const pose = frame.getPose(src.gripSpace, refSpace);
          if (!pose) continue;
          const q = pose.transform.position;
          const v = new Vector3(q.x, q.y, q.z);
          if (this.project(v)) {
            n = this.addDot(v, 0.1, n);
            if (!anchor) anchor = { x: v.x, y: v.y };
          }
        }
      }
    }
    this.grabbing = pinchingNow;

    const now = performance.now();
    const current: Pose = this.forced ?? seen;
    if (current !== this.candidate) {
      this.candidate = current;
      this.candidateSince = now;
    }
    if (now - this.candidateSince >= (this.forced ? 0 : HOLD_MS)) {
      this.pose = this.candidate;
    }
    this.setLabel('pose: ' + this.pose);

    this.game.update(this.pose, anyPinch, anchor, now);

    this.dots.count = n;
    this.dots.instanceMatrix.needsUpdate = true;
  }
}