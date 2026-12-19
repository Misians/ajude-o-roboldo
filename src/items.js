import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// CONAMA Resolution 275/2001 colours
export const MATERIALS = {
  paper: { color: 0x1f6bff, css: '#3d86ff', en: 'PAPER', pt: 'PAPEL', binEn: 'BLUE', binPt: 'AZUL' },
  plastic: { color: 0xe5202b, css: '#ff4a52', en: 'PLASTIC', pt: 'PLÁSTICO', binEn: 'RED', binPt: 'VERMELHA' },
  glass: { color: 0x12a64a, css: '#2fd870', en: 'GLASS', pt: 'VIDRO', binEn: 'GREEN', binPt: 'VERDE' },
  metal: { color: 0xf5c400, css: '#ffd83a', en: 'METAL', pt: 'METAL', binEn: 'YELLOW', binPt: 'AMARELA' },
};

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
};
const cyl = (r1, r2, h, seg = 20) => new THREE.CylinderGeometry(r1, r2, h, seg);
const lathe = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 24);
const group = (...m) => (m.length ? new THREE.Group().add(...m) : new THREE.Group());

const BUILD = {
  box() {
    const card = std(0xc08a4e, { roughness: 0.95 });
    const tape = std(0xe8d3a0);
    const flap = mesh(new THREE.BoxGeometry(0.6, 0.02, 0.2), card, 0, 0.27, 0.31);
    flap.rotation.x = 0.7;
    return group(
      mesh(new THREE.BoxGeometry(0.62, 0.46, 0.5), card),
      mesh(new THREE.BoxGeometry(0.63, 0.47, 0.09), tape),
      mesh(new THREE.BoxGeometry(0.2, 0.12, 0.505), std(0x7a5228), 0.14, -0.1, 0),
      flap,
    );
  },
  papers() {
    const g = group();
    for (let i = 0; i < 7; i++) {
      const s = mesh(new THREE.BoxGeometry(0.46, 0.035, 0.6), std(i % 3 === 1 ? 0xd9e3ee : 0xfaf8f0), 0, i * 0.045 - 0.14);
      s.rotation.y = Math.sin(i * 2.3) * 0.16;
      g.add(s);
    }
    const ink = std(0x56606e);
    for (let i = 0; i < 5; i++) {
      const l = mesh(new THREE.BoxGeometry(i % 2 ? 0.24 : 0.32, 0.006, 0.025), ink, i % 2 ? -0.04 : 0, 0.152, i * 0.09 - 0.18);
      g.add(l);
    }
    return g;
  },
  pet() {
    const pet = std(0x8fdcff, { transparent: true, opacity: 0.55, roughness: 0.12 });
    return group(
      mesh(lathe([[0, -0.4], [0.15, -0.4], [0.17, -0.34], [0.15, -0.16], [0.17, -0.1], [0.17, 0.12], [0.06, 0.3], [0.06, 0.38]]), pet),
      mesh(cyl(0.174, 0.174, 0.17), std(0xff4d6d), 0, 0.0),
      mesh(cyl(0.072, 0.072, 0.08), std(0xe5202b), 0, 0.41),
    );
  },
  jug() {
    const body = std(0xffa53a, { roughness: 0.4 });
    const handle = mesh(new THREE.TorusGeometry(0.12, 0.035, 10, 20), body, 0.2, 0.2);
    return group(
      mesh(new RoundedBoxGeometry(0.4, 0.5, 0.26, 4, 0.08), body, 0, -0.08),
      mesh(cyl(0.08, 0.14, 0.14), body, -0.05, 0.22),
      mesh(cyl(0.075, 0.075, 0.1), std(0x2958d8), -0.05, 0.33),
      mesh(new THREE.BoxGeometry(0.28, 0.22, 0.268), std(0xffffff), 0, -0.1),
      handle,
    );
  },
  bottle() {
    const glass = std(0x1f9d4d, { transparent: true, opacity: 0.72, roughness: 0.05, metalness: 0.1 });
    return group(
      mesh(lathe([[0, -0.42], [0.14, -0.42], [0.15, -0.38], [0.15, 0.04], [0.05, 0.2], [0.05, 0.42], [0.065, 0.43], [0.065, 0.46]]), glass),
      mesh(cyl(0.154, 0.154, 0.2), std(0xf3e7c4), 0, -0.16),
    );
  },
  jar() {
    const glass = std(0xc9fff0, { transparent: true, opacity: 0.45, roughness: 0.05 });
    return group(
      mesh(lathe([[0, -0.26], [0.2, -0.26], [0.22, -0.22], [0.22, 0.12], [0.17, 0.19], [0.17, 0.22]]), glass),
      mesh(cyl(0.16, 0.18, 0.2), std(0xb3264a, { roughness: 0.35 }), 0, -0.13),
      mesh(cyl(0.19, 0.19, 0.08), std(0xf0f0f0), 0, 0.25),
    );
  },
  can() {
    const alu = std(0xd7dde4, { metalness: 0.85, roughness: 0.25 });
    const tab = mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 16), alu, 0.02, 0.272);
    tab.rotation.x = Math.PI / 2;
    return group(
      mesh(cyl(0.165, 0.165, 0.4), std(0x6b2bd9, { metalness: 0.6, roughness: 0.3 })),
      mesh(cyl(0.167, 0.167, 0.1), std(0xc8ff3d, { metalness: 0.4, roughness: 0.35 })),
      mesh(cyl(0.135, 0.165, 0.06), alu, 0, 0.23),
      mesh(cyl(0.165, 0.135, 0.05), alu, 0, -0.22),
      tab,
    );
  },
  gear() {
    const steel = std(0x9aa5b1, { metalness: 0.85, roughness: 0.35 });
    const shape = new THREE.Shape();
    const teeth = 10;
    for (let i = 0; i < teeth * 4; i++) {
      const a = (i / (teeth * 4)) * Math.PI * 2;
      const r = i % 4 < 2 ? 0.33 : 0.25;
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();
    shape.holes.push(new THREE.Path().absarc(0, 0, 0.1, 0, Math.PI * 2, true));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 });
    geo.translate(0, 0, -0.05);
    return group(mesh(geo, steel));
  },
};

export const ITEM_TYPES = [
  { id: 'box', mat: 'paper', en: 'Cardboard box', pt: 'Caixa de papelão' },
  { id: 'papers', mat: 'paper', en: 'Office paper stack', pt: 'Pilha de papel' },
  { id: 'pet', mat: 'plastic', en: 'PET bottle', pt: 'Garrafa PET' },
  { id: 'jug', mat: 'plastic', en: 'Detergent jug', pt: 'Frasco de detergente' },
  { id: 'bottle', mat: 'glass', en: 'Glass bottle', pt: 'Garrafa de vidro' },
  { id: 'jar', mat: 'glass', en: 'Preserve jar', pt: 'Pote de conserva' },
  { id: 'can', mat: 'metal', en: 'Soda can', pt: 'Lata de refrigerante' },
  { id: 'gear', mat: 'metal', en: 'Scrap gear', pt: 'Engrenagem de sucata' },
];

const prototypes = {};
let haloTexture = null;
function halo() {
  if (!haloTexture) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(210,255,240,.75)');
    g.addColorStop(1, 'rgba(210,255,240,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    haloTexture = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: haloTexture, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  s.scale.setScalar(1.7);
  return s;
}

export const REST_Y = 0.75;
const GRAVITY = 12;

export class Item {
  constructor(type, x, z) {
    this.type = type;
    this.mat = type.mat;
    prototypes[type.id] ??= BUILD[type.id]();
    this.body = prototypes[type.id].clone();
    this.halo = halo();
    this.group = new THREE.Group().add(this.body, this.halo);
    this.group.position.set(x, REST_Y, z);
    this.vel = new THREE.Vector3();
    this.phase = Math.random() * 6;
    this.state = 'idle'; // idle | held | free | arc | done
  }

  get pos() {
    return this.group.position;
  }

  hold() {
    this.state = 'held';
    this.halo.visible = false;
  }

  /** Physics throw. `judge`: landing in a drop zone counts as sorting. */
  launch(vel, judge) {
    this.state = 'free';
    this.judge = judge;
    this.vel.copy(vel);
    this.group.scale.setScalar(1);
    this.halo.visible = true;
  }

  /** Guided arc to `to`, then `done()`. */
  arcTo(to, done, height = 1.3, speed = 13) {
    this.state = 'arc';
    this.group.scale.setScalar(1);
    this.halo.visible = true;
    const from = this.pos.clone();
    const dur = THREE.MathUtils.clamp(from.distanceTo(to) / speed, 0.3, 0.95);
    this.arc = { from, to: to.clone(), t: 0, dur, height, done };
  }

  update(dt, time, world) {
    const p = this.pos;
    if (this.state === 'idle') {
      p.y += (REST_Y + Math.sin(time * 2 + this.phase) * 0.09 - p.y) * Math.min(dt * 8, 1);
      this.body.rotation.y += dt * 0.8;
      this.body.rotation.x *= 1 - Math.min(dt * 6, 1);
    } else if (this.state === 'arc') {
      const a = this.arc;
      a.t = Math.min(a.t + dt / a.dur, 1);
      p.lerpVectors(a.from, a.to, a.t);
      p.y += Math.sin(a.t * Math.PI) * a.height;
      this.body.rotation.x += dt * 9;
      if (a.t >= 1) {
        this.state = 'idle';
        a.done?.();
      }
    } else if (this.state === 'free') {
      this.vel.y -= GRAVITY * dt;
      p.addScaledVector(this.vel, dt);
      this.body.rotation.x += dt * 7;
      const { x, z } = p;
      world.resolve(p, 0.35);
      if (Math.abs(p.x - x) > 1e-4) this.vel.x *= -0.4;
      if (Math.abs(p.z - z) > 1e-4) this.vel.z *= -0.4;
      if (p.y < 0.35 && this.vel.y < 0) {
        p.y = 0.35;
        const bin = this.judge && world.binAt(p);
        if (bin) return bin; // main.js sorts it
        this.vel.y *= -0.4;
        this.vel.x *= 0.5;
        this.vel.z *= 0.5;
        if (this.vel.y < 1) this.state = 'idle';
      }
    }
    return null;
  }
}
