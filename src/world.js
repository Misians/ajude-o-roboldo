import * as THREE from 'three';
import { MATERIALS } from './items.js';

export const HALF = 18; // 36 m x 36 m arena
const H = 8;
const PILLARS = [[-5.5, -8], [5.5, -8], [-5.5, 8], [5.5, 8]];
const BINS = { paper: [-13.5, -13.5], plastic: [13.5, -13.5], glass: [-13.5, 13.5], metal: [13.5, 13.5] };
export const DROP_RADIUS = 3;

function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

const floorTex = () =>
  canvasTexture(512, 512, (c) => {
    c.fillStyle = '#5f7480';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const v = 100 + ((i * 7 + j * 13) % 5) * 5;
        c.fillStyle = `rgb(${v - 4},${v + 18},${v + 28})`;
        c.fillRect(i * 128 + 2, j * 128 + 2, 124, 124);
        c.fillStyle = 'rgba(255,255,255,.09)';
        c.fillRect(i * 128 + 2, j * 128 + 2, 124, 3);
        c.fillStyle = 'rgba(0,20,30,.35)';
        for (const [a, b] of [[12, 12], [116, 12], [12, 116], [116, 116]]) {
          c.beginPath();
          c.arc(i * 128 + a, j * 128 + b, 3, 0, 7);
          c.fill();
        }
      }
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,10,20'},.05)`;
      c.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  }, [4.5, 4.5]);

const wallTex = () =>
  canvasTexture(512, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#b9d3d6');
    g.addColorStop(1, '#8fb0b5');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#1d5a58';
    c.fillRect(0, 392, 512, 120);
    c.fillStyle = '#7dffb8';
    c.fillRect(0, 382, 512, 10);
    c.strokeStyle = 'rgba(10,50,60,.45)';
    c.lineWidth = 4;
    for (let x = 0; x < 512; x += 256) c.strokeRect(x, 4, 256, 374);
    c.fillStyle = 'rgba(10,50,60,.5)';
    for (let x = 16; x < 512; x += 256) {
      for (const [a, b] of [[0, 20], [224, 20], [0, 360], [224, 360]]) c.fillRect(x + a - 3, b, 7, 7);
    }
    c.fillStyle = 'rgba(255,255,255,.18)';
    c.fillRect(40, 60, 176, 5);
    c.fillRect(296, 60, 176, 5);
  }, [6, 1]);

const stripes = (repeat) =>
  canvasTexture(64, 64, (c) => {
    c.fillStyle = '#1b2327';
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#f6c915';
    for (const o of [-64, 0, 64]) {
      c.beginPath();
      c.moveTo(o, 64);
      c.lineTo(o + 32, 64);
      c.lineTo(o + 96, 0);
      c.lineTo(o + 64, 0);
      c.fill();
    }
  }, repeat);

export class World {
  constructor(scene) {
    this.scene = scene;
    this.boxes = [];
    this.circles = [];
    this.bins = {};
    this.time = 0;
    this.#lights();
    this.#hall();
    this.#conveyor();
    for (const [mat, [x, z]] of Object.entries(BINS)) this.#bin(mat, x, z);
  }

  #add(geo, mat, x = 0, y = 0, z = 0, shadow = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }

  #lights() {
    this.hemi = new THREE.HemisphereLight(0xeafcff, 0x56706c, 1.5);
    this.sun = new THREE.DirectionalLight(0xfff4df, 1.9);
    this.sun.position.set(9, 20, 7);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.03;
    Object.assign(this.sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 48 });
    this.scene.add(this.hemi, this.sun);
    this.coldSky = new THREE.Color(0x93aee0);
    this.warmSky = new THREE.Color(0xfff3dc);
    this.light = this.lit = 1;
    this.scene.background = new THREE.Color(0x0c2227);
    this.scene.fog = new THREE.Fog(0x9cc3c6, 30, 75);
  }

  /** Hall light: 0 = dim and blue (sad opening), 1 = warm and bright. */
  setLight(level, trim) {
    this.light = level;
    if (trim !== undefined) this.trimMat.color.setHex(trim);
  }

  #hall() {
    const floor = this.#add(
      new THREE.PlaneGeometry(HALF * 2, HALF * 2),
      new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.55, metalness: 0.15 }), 0, 0, 0, false,
    );
    floor.rotation.x = -Math.PI / 2;

    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.75 });
    this.trimMat = new THREE.MeshBasicMaterial({ color: 0x7dffb8 });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const s = -Math.sin(a), c = -Math.cos(a);
      this.#add(new THREE.PlaneGeometry(HALF * 2, H), wallMat, s * HALF, H / 2, c * HALF, false).rotation.y = a;
      this.#add(new THREE.BoxGeometry(HALF * 2, 0.1, 0.1), this.trimMat, s * 17.93, H - 1.1, c * 17.93, false).rotation.y = a;
    }
    const ceiling = this.#add(
      new THREE.PlaneGeometry(HALF * 2, HALF * 2), new THREE.MeshStandardMaterial({ color: 0x2f4a50, roughness: 1 }), 0, H, 0, false,
    );
    ceiling.rotation.x = Math.PI / 2;

    // Trusses (one instanced mesh) and light panels
    const bars = [];
    const bar = (x, y, z, sx, sy, sz, rz = 0) => {
      const o = new THREE.Object3D();
      o.position.set(x, y, z);
      o.rotation.z = rz;
      o.scale.set(sx, sy, sz);
      o.updateMatrix();
      bars.push(o.matrix);
    };
    for (const z of [-12, -4, 4, 12]) {
      bar(0, H - 0.2, z, 36, 0.14, 0.14);
      bar(0, H - 0.95, z, 36, 0.14, 0.14);
      for (let i = 0; i < 18; i++) bar(i * 2 - 17, H - 0.57, z, 2, 0.07, 0.07, i % 2 ? 0.36 : -0.36);
    }
    const truss = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x46636a, roughness: 0.5, metalness: 0.5 }), bars.length,
    );
    bars.forEach((m, i) => truss.setMatrixAt(i, m));
    truss.frustumCulled = false;
    this.scene.add(truss);
    this.panelMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf2ffff, emissiveIntensity: 1.3 });
    for (const z of [-8, 0, 8]) {
      for (const x of [-11, 0, 11]) this.#add(new THREE.BoxGeometry(5, 0.1, 0.9), this.panelMat, x, H - 0.3, z, false);
    }

    // Safety lanes
    const lane = (w, h, x, z, rep) => {
      const mat = new THREE.MeshStandardMaterial({ map: stripes(rep), roughness: 0.7 });
      this.#add(new THREE.PlaneGeometry(w, h), mat, x, 0.012, z, false).rotation.x = -Math.PI / 2;
    };
    for (const s of [-1, 1]) {
      lane(22, 0.36, 0, s * 11.2, [40, 0.65]);
      lane(0.36, 22, s * 11.2, 0, [0.65, 40]);
    }
    const ring = this.#add(
      new THREE.RingGeometry(3.2, 3.4, 64), new THREE.MeshBasicMaterial({ color: 0xc8fff0, transparent: true, opacity: 0.6 }), 0, 0.014, 0, false,
    );
    ring.rotation.x = -Math.PI / 2;

    // Cover pillars
    const concrete = new THREE.MeshStandardMaterial({ color: 0xa9c0c2, roughness: 0.8 });
    const hazard = new THREE.MeshStandardMaterial({ map: stripes([4, 1.5]), roughness: 0.6 });
    for (const [x, z] of PILLARS) {
      this.#add(new THREE.BoxGeometry(1.6, H, 1.6), concrete, x, H / 2, z);
      this.#add(new THREE.BoxGeometry(1.74, 0.7, 1.74), hazard, x, 0.55, z);
      this.#add(new THREE.BoxGeometry(1.68, 0.08, 1.68), this.trimMat, x, 3.4, z, false);
      this.boxes.push({ x0: x - 0.87, x1: x + 0.87, z0: z - 0.87, z1: z + 0.87, cover: true });
    }

    this.#add(
      new THREE.PlaneGeometry(9, 1.5),
      new THREE.MeshBasicMaterial({
        transparent: true,
        map: canvasTexture(1152, 192, (c) => {
          c.fillStyle = '#0c3b3d';
          c.beginPath();
          c.roundRect(4, 4, 1144, 184, 28);
          c.fill();
          c.fillStyle = '#eafff5';
          c.textAlign = 'center';
          c.font = '800 84px system-ui, sans-serif';
          c.fillText('UERN-9 ECO-SORTING', 576, 98);
          c.fillStyle = '#7dffb8';
          c.font = '600 44px system-ui, sans-serif';
          c.fillText('Complexo de Triagem de Recicláveis', 576, 158);
        }),
      }), 0, 4.9, -17.85, false,
    );
  }

  #conveyor() {
    const frame = new THREE.MeshStandardMaterial({ color: 0x27676a, roughness: 0.5, metalness: 0.3 });
    this.beltTex = canvasTexture(128, 64, (c) => {
      c.fillStyle = '#22282c';
      c.fillRect(0, 0, 128, 64);
      c.fillStyle = '#3b444a';
      c.fillRect(0, 0, 12, 64);
      c.fillRect(64, 0, 12, 64);
    }, [14, 1]);
    const z = -16.3;
    this.#add(new THREE.BoxGeometry(14.4, 0.5, 1.7), frame, 0, 0.75, z);
    const belt = new THREE.MeshStandardMaterial({ map: this.beltTex, roughness: 0.9 });
    this.#add(new THREE.PlaneGeometry(14.2, 1.3), belt, 0, 1.02, z, false).rotation.x = -Math.PI / 2;
    for (const s of [-1, 1]) {
      this.#add(new THREE.BoxGeometry(14.4, 0.16, 0.12), frame, 0, 1.08, z + s * 0.78);
      for (const x of [-6, 0, 6]) this.#add(new THREE.BoxGeometry(0.22, 0.6, 0.22), frame, x, 0.3, z + s * 0.6);
      this.#add(new THREE.BoxGeometry(1.5, 2.1, 2), frame, s * 7.4, 1.05, z);
    }
    this.cargo = [0xc08a4e, 0x8fa0ac, 0x3d86ff, 0xc08a4e, 0xe5704a, 0x2fb36a].map((color, i) => {
      const h = 0.5 + (i % 3) * 0.12;
      return this.#add(new THREE.BoxGeometry(0.75, h, 0.7), new THREE.MeshStandardMaterial({ color, roughness: 0.8 }), -6.5 + i * 2.2, 1.03 + h / 2, z);
    });
    this.boxes.push({ x0: -8.2, x1: 8.2, z0: -22, z1: -15.2, cover: false });
  }

  #bin(mat, x, z) {
    const M = MATERIALS[mat];
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = Math.atan2(-x, -z); // front faces the arena centre
    this.scene.add(g);
    const paint = new THREE.MeshStandardMaterial({ color: M.color, roughness: 0.4, emissive: M.color, emissiveIntensity: 0.18, flatShading: true });
    const dark = new THREE.MeshStandardMaterial({ color: 0x14212a, roughness: 0.7, flatShading: true });
    const put = (geo, m, px, py, pz, ry = 0) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(px, py, pz);
      o.rotation.y = ry;
      o.castShadow = o.receiveShadow = true;
      g.add(o);
      return o;
    };
    const q = Math.PI / 4;
    put(new THREE.CylinderGeometry(1.5, 1.22, 1.5, 4), paint, 0, 0.87, 0, q);
    put(new THREE.CylinderGeometry(1.62, 1.62, 0.18, 4), paint, 0, 1.64, 0, q);
    put(new THREE.CylinderGeometry(1.36, 1.36, 0.02, 4), dark, 0, 1.74, 0, q);
    put(new THREE.CylinderGeometry(1.25, 1.25, 0.14, 4), dark, 0, 0.07, 0, q);
    for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.1, 2.4, 0.1), dark, s * 1, 2.8, -0.95);

    const css = `#${M.color.toString(16).padStart(6, '0')}`;
    const ink = mat === 'metal' ? '#1c1a05' : '#fff';
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(2.9, 1.16),
      new THREE.MeshBasicMaterial({
        map: canvasTexture(640, 256, (c) => {
          c.fillStyle = '#fff';
          c.fillRect(0, 0, 640, 256);
          c.fillStyle = css;
          c.fillRect(12, 12, 616, 232);
          c.fillStyle = ink;
          c.textAlign = 'center';
          c.font = '900 116px system-ui, sans-serif';
          c.fillText(M.pt, 320, 128, 580);
          c.font = '700 64px system-ui, sans-serif';
          c.fillText(`♻ ${M.en}`, 320, 212, 580);
        }),
      }),
    );
    label.position.set(0, 3.35, -0.88);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(DROP_RADIUS - 0.18, DROP_RADIUS, 56),
      new THREE.MeshBasicMaterial({ color: M.color, transparent: true, opacity: 0.6, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    const zone = new THREE.Mesh(
      new THREE.CircleGeometry(DROP_RADIUS - 0.18, 48),
      new THREE.MeshBasicMaterial({ color: M.color, transparent: true, opacity: 0.16, depthWrite: false }),
    );
    zone.rotation.x = -Math.PI / 2;
    zone.position.y = 0.016;
    const fade = canvasTexture(4, 64, (c) => {
      const gr = c.createLinearGradient(0, 0, 0, 64);
      gr.addColorStop(0, '#000');
      gr.addColorStop(1, '#fff');
      c.fillStyle = gr;
      c.fillRect(0, 0, 4, 64);
    });
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.22, 3.4, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: M.color, map: fade, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      }),
    );
    beacon.position.set(0, 6, -0.95);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshBasicMaterial({ color: M.color }));
    lamp.position.set(0, 4.2, -0.95);
    g.add(label, ring, zone, beacon, lamp);

    this.circles.push({ x, z, r: 1.3 });
    this.bins[mat] = { mat, pos: new THREE.Vector3(x, 0, z), mouth: new THREE.Vector3(x, 1.75, z), ring, zone, beacon, paint, flash: 0 };
  }

  /** Bin whose drop zone contains p, if any. */
  binAt(p) {
    return Object.values(this.bins).find((b) => Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < DROP_RADIUS) ?? null;
  }

  /** Push a circle out of walls, pillars and bins (mutates p). */
  resolve(p, r) {
    for (const b of this.boxes) {
      const x0 = b.x0 - r, x1 = b.x1 + r, z0 = b.z0 - r, z1 = b.z1 + r;
      if (p.x <= x0 || p.x >= x1 || p.z <= z0 || p.z >= z1) continue;
      const d = [p.x - x0, x1 - p.x, p.z - z0, z1 - p.z];
      const m = Math.min(...d);
      if (m === d[0]) p.x = x0;
      else if (m === d[1]) p.x = x1;
      else if (m === d[2]) p.z = z0;
      else p.z = z1;
    }
    for (const c of this.circles) {
      const dx = p.x - c.x, dz = p.z - c.z;
      const dist = Math.hypot(dx, dz) || 1e-4;
      const min = c.r + r;
      if (dist < min) {
        p.x = c.x + (dx / dist) * min;
        p.z = c.z + (dz / dist) * min;
      }
    }
    const lim = HALF - r - 0.1;
    p.x = THREE.MathUtils.clamp(p.x, -lim, lim);
    p.z = THREE.MathUtils.clamp(p.z, -lim, lim);
    return p;
  }

  /** First cover pillar (grown by `grow`) crossed by the segment a-b, or null. */
  blocker(a, b, grow = 0) {
    let best = null;
    let bestT = 2;
    const dx = b.x - a.x, dz = b.z - a.z;
    for (const bx of this.boxes) {
      if (!bx.cover) continue;
      let t0 = 0, t1 = 1;
      for (const [o, d, lo, hi] of [[a.x, dx, bx.x0 - grow, bx.x1 + grow], [a.z, dz, bx.z0 - grow, bx.z1 + grow]]) {
        if (Math.abs(d) < 1e-9) {
          if (o < lo || o > hi) t0 = 2;
        } else {
          const u = (lo - o) / d, v = (hi - o) / d;
          t0 = Math.max(t0, Math.min(u, v));
          t1 = Math.min(t1, Math.max(u, v));
        }
      }
      if (t0 <= t1 && t0 < bestT) {
        bestT = t0;
        best = bx;
      }
    }
    return best;
  }

  /** Random free floor spot, at least ~`gap` away from every point in `avoid`. */
  freeSpot(avoid, gap = 3.2) {
    const p = new THREE.Vector3();
    for (let tries = 0; tries < 400; tries++) {
      const g = gap * (1 - tries / 500);
      p.set((Math.random() * 2 - 1) * 15.5, 0, (Math.random() * 2 - 1) * 14.5);
      if (this.binAt(p) || avoid.some((a) => Math.hypot(a.x - p.x, a.z - p.z) < g)) continue;
      if (this.resolve(p.clone(), 0.7).distanceTo(p) < 1e-6) return p;
    }
    return p.set(0, 0, 6);
  }

  update(dt, targetMat) {
    this.time += dt;
    this.lit += (this.light - this.lit) * Math.min(dt * 1.5, 1);
    this.hemi.color.lerpColors(this.coldSky, this.warmSky, this.lit);
    this.hemi.intensity = 0.75 + this.lit * 0.85;
    this.sun.intensity = 0.4 + this.lit * 1.7;
    this.panelMat.emissiveIntensity = 0.12 + this.lit * 1.2;
    this.beltTex.offset.x -= dt * 0.55;
    for (const c of this.cargo) {
      c.position.x += dt * 0.56;
      if (c.position.x > 6.7) c.position.x -= 13.2;
    }
    const pulse = 0.5 + Math.sin(this.time * 4) * 0.5;
    for (const b of Object.values(this.bins)) {
      b.flash = Math.max(b.flash - dt * 1.6, 0);
      const hot = b.mat === targetMat;
      b.ring.material.opacity = hot ? 0.6 + pulse * 0.4 : 0.6;
      b.zone.material.opacity = (hot ? 0.22 + pulse * 0.22 : 0.16) + b.flash * 0.4;
      b.beacon.material.opacity = (hot ? 0.6 + pulse * 0.4 : 0.4) + b.flash;
      b.paint.emissiveIntensity = 0.18 + b.flash * 1.4 + (hot ? pulse * 0.25 : 0);
    }
  }
}
