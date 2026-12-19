import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { drawFace, FACE_W, FACE_H } from './face.js';
import { sfx } from './audio.js';

const SKY = 0x78a9ff;
const ROYAL = 0x2025e8;
const RADIUS = 1.1;
const TELEGRAPH = 1.15;
const RING_MAX = 12;
const RING_SPEED = 9;

const ACTS = {
  1: { speed: 0, shock: Infinity, hover: 0.16 },
  2: { speed: 2.1, shock: 7.5, hover: 0.35 },
  3: { speed: 2.8, shock: 5.2, hover: 0.4 },
};

const outlineMat = new THREE.MeshBasicMaterial({ color: 0x070a18, side: THREE.BackSide });
const pt = (x, y) => new THREE.Vector2(x, y);

/** Rounded polygon as an extruded, bevelled solid centred on z = 0. */
function slab(points, radius, depth, bevel = 0.04) {
  const s = new THREE.Shape();
  const n = points.length;
  points.forEach((p, i) => {
    const prev = points[(i + n - 1) % n], next = points[(i + 1) % n];
    const a = p.clone().add(prev.clone().sub(p).setLength(radius));
    const b = p.clone().add(next.clone().sub(p).setLength(radius));
    s[i ? 'lineTo' : 'moveTo'](a.x, a.y);
    s.quadraticCurveTo(p.x, p.y, b.x, b.y);
  });
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 8 });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

export class Robot {
  constructor(scene, world, fx) {
    this.world = world;
    this.fx = fx;
    this.group = new THREE.Group();
    this.rig = new THREE.Group(); // hover offset + wobble
    this.group.add(this.rig);
    scene.add(this.group);
    this.mats = {
      blue: new THREE.MeshStandardMaterial({ color: SKY, roughness: 0.6, metalness: 0, envMapIntensity: 0.35 }),
      body: new THREE.MeshStandardMaterial({ color: 0x8fb0ee, roughness: 0.55, metalness: 0.05, envMapIntensity: 0.4 }),
      royal: new THREE.MeshStandardMaterial({ color: ROYAL, roughness: 0.12, metalness: 0.2, emissive: ROYAL, emissiveIntensity: 0.35 }),
      violet: new THREE.MeshStandardMaterial({ color: 0x4200a8, roughness: 0.4 }),
      black: new THREE.MeshStandardMaterial({ color: 0x0a0b10, roughness: 0.5 }),
    };
    this.screenMat = this.mats.royal.clone();
    this.#build();
    this.#buildRings(scene);
    this.expr = '';
    this.mouth = 0;
    this.reset(1);
  }

  get pos() {
    return this.group.position;
  }
  chest() {
    return this.pos.clone().setY(1.7);
  }

  #part(parent, geo, mat, x = 0, y = 0, z = 0, outline = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    if (outline) {
      // Cartoon ink line like the reference art: a slightly larger back-face shell
      geo.computeBoundingBox();
      const c = geo.boundingBox.getCenter(new THREE.Vector3());
      const s = geo.boundingBox.getSize(new THREE.Vector3());
      const k = new THREE.Vector3(1 + outline / s.x, 1 + outline / s.y, 1 + outline / s.z);
      const o = new THREE.Mesh(geo, outlineMat);
      o.scale.copy(k);
      o.position.set(c.x * (1 - k.x), c.y * (1 - k.y), c.z * (1 - k.z));
      m.add(o);
    }
    return m;
  }

  #build() {
    const { blue, body, royal, violet, black } = this.mats;
    // --- chassis: wide at the bottom, narrow at the top
    this.#part(this.rig, slab([pt(-0.94, 0), pt(0.94, 0), pt(0.62, 1.65), pt(-0.62, 1.65)], 0.12, 0.72), body, 0, 0, 0, 0.05);
    this.#part(this.rig, slab([pt(-0.67, 0.86), pt(0.67, 0.86), pt(0.53, 1.56), pt(-0.53, 1.56)], 0.08, 0.04, 0.02), violet, 0, 0, 0.4);
    this.#part(this.rig, slab([pt(-0.61, 0.91), pt(0.6, 0.91), pt(0.49, 1.53), pt(-0.49, 1.53)], 0.07, 0.05, 0.025), this.screenMat, 0, 0, 0.43);
    for (const x of [-0.48, 0.48]) {
      this.#part(this.rig, new THREE.CylinderGeometry(0.19, 0.19, 0.05, 24), violet, x, 0.44, 0.42).rotation.x = Math.PI / 2;
      this.#part(this.rig, new THREE.SphereGeometry(0.16, 24, 16), royal, x, 0.44, 0.46).scale.z = 0.75;
    }
    // Panel seams, rivets and the small central plate
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 448;
    const c = cv.getContext('2d');
    c.strokeStyle = c.fillStyle = 'rgba(8,14,40,.8)';
    c.lineWidth = 3;
    for (const path of [
      [[256, 4], [256, 26]], [[62, 262], [190, 264], [190, 226]], [[380, 226], [380, 290]],
      [[430, 322], [486, 322]], [[126, 372], [126, 444]],
    ]) {
      c.beginPath();
      path.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a, b));
      c.stroke();
    }
    c.strokeRect(192, 300, 130, 84);
    for (const [a, b] of [[200, 306], [304, 306], [200, 374], [304, 374], [80, 252], [170, 252], [360, 250], [388, 250], [108, 392], [134, 392], [450, 312]]) {
      c.fillRect(a, b, 12, 5);
    }
    const decal = new THREE.CanvasTexture(cv);
    decal.colorSpace = THREE.SRGBColorSpace;
    this.#part(this.rig, new THREE.PlaneGeometry(1.88, 1.65), new THREE.MeshBasicMaterial({ map: decal, transparent: true, depthWrite: false }), 0, 0.825, 0.405).castShadow = false;

    // --- head
    this.head = new THREE.Group();
    this.head.position.y = 2.2;
    this.rig.add(this.head);
    this.#part(this.rig, new THREE.CylinderGeometry(0.16, 0.2, 0.2, 16), black, 0, 1.75, 0);
    this.#part(this.head, new RoundedBoxGeometry(1.28, 0.87, 0.8, 5, 0.13), blue, 0, 0, 0, 0.05);
    this.faceCanvas = document.createElement('canvas');
    this.faceCanvas.width = FACE_W * 2;
    this.faceCanvas.height = FACE_H * 2;
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas);
    this.faceTex.colorSpace = THREE.SRGBColorSpace;
    this.faceTex.anisotropy = 4;
    this.#part(this.head, new THREE.PlaneGeometry(1.24, 0.84), new THREE.MeshBasicMaterial({ map: this.faceTex, transparent: true, depthWrite: false }), 0, 0, 0.405).castShadow = false;
    const p3 = (x, y) => new THREE.Vector3(x, y, 0);
    this.antennae = [-1, 1].map((s) => {
      this.#part(this.head, new THREE.SphereGeometry(0.21, 20, 16), blue, s * 0.65, -0.02, 0, 0.03).scale.set(0.6, 1, 1);
      const node = new THREE.Group(); // pivots at the ear so the antenna can droop
      node.position.set(s * 0.68, 0.1, 0);
      this.head.add(node);
      const curve = new THREE.CatmullRomCurve3([p3(0, 0), p3(s * 0.1, 0.24), p3(s * 0.11, 0.42), p3(s * 0.05, 0.62)]);
      this.#part(node, new THREE.TubeGeometry(curve, 16, 0.024, 8), black);
      this.#part(node, new THREE.SphereGeometry(0.105, 16, 12), blue, s * 0.04, 0.7, 0, 0.03).scale.set(0.9, 1.12, 0.9);
      return { s, node };
    });

    // --- arms: rod, elbow ball, rod, two-piece U claw
    this.arms = [-1, 1].map((s) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(s * 0.64, 1.5, 0);
      this.rig.add(shoulder);
      this.#part(shoulder, new THREE.CylinderGeometry(0.035, 0.05, 0.72, 10), black, 0, -0.36, 0);
      const elbow = new THREE.Group();
      elbow.position.y = -0.8;
      shoulder.add(elbow);
      this.#part(elbow, new THREE.SphereGeometry(0.15, 20, 16), blue, 0, 0, 0, 0.03);
      this.#part(elbow, new THREE.CylinderGeometry(0.035, 0.03, 0.34, 10), black, 0, -0.28, 0);
      const jaws = [-1, 1].map((j) => {
        const jaw = new THREE.Group();
        jaw.position.y = -0.46;
        elbow.add(jaw);
        const shape = new THREE.Shape();
        shape.moveTo(0, 0.04);
        shape.lineTo(j * 0.23, 0.04);
        shape.lineTo(j * 0.25, -0.34);
        shape.quadraticCurveTo(j * 0.17, -0.4, j * 0.1, -0.35);
        shape.lineTo(j * 0.1, -0.2);
        shape.quadraticCurveTo(j * 0.09, -0.11, 0, -0.11);
        shape.closePath();
        const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 });
        geo.translate(0, 0, -0.08);
        this.#part(jaw, geo, blue, 0, 0, 0, 0.03);
        return jaw;
      });
      return { s, shoulder, elbow, jaws };
    });

    // --- hover thruster
    this.#part(this.rig, new THREE.CylinderGeometry(0.5, 0.36, 0.14, 24), black, 0, -0.1, 0);
    this.jet = this.#part(this.rig, new THREE.CylinderGeometry(0.34, 0.12, 0.3, 20, 1, true), new THREE.MeshBasicMaterial({
      color: 0x66e0ff, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    }), 0, -0.3, 0);
    this.jet.castShadow = false;
  }

  #buildRings(scene) {
    const cv = document.createElement('canvas');
    cv.width = 4;
    cv.height = 64;
    const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, '#000');
    g.addColorStop(1, '#fff');
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 64);
    const base = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
    const fade = new THREE.CanvasTexture(cv);
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 1.1, 72, 1, true),
      new THREE.MeshBasicMaterial({ ...base, color: 0xffc21f, map: fade, blending: THREE.AdditiveBlending }),
    );
    wall.position.y = 0.55;
    const flat = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72), new THREE.MeshBasicMaterial({ ...base, color: 0xff9d1f }));
    flat.rotation.x = -Math.PI / 2;
    flat.position.y = 0.03;
    this.ring = new THREE.Group().add(wall, flat);
    this.warn = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 56), new THREE.MeshBasicMaterial({ ...base, color: 0xffc400 }));
    this.warn.rotation.x = -Math.PI / 2;
    // Soothing light around him while the Eco-Pulse keeps him stable
    this.aura = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.5, 3.4, 40, 1, true),
      new THREE.MeshBasicMaterial({ ...base, color: 0x2fffc4, map: fade, blending: THREE.AdditiveBlending }),
    );
    this.aura.position.y = 1.7;
    this.group.add(this.aura);
    scene.add(this.ring, this.warn);
  }

  reset(act) {
    this.act = act;
    this.cfg = ACTS[act];
    this.pos.set(0, 0, 0);
    this.group.rotation.y = 0;
    this.soothe = this.telegraph = this.talking = this.cheering = this.time = 0;
    this.backOff = 0; // he pulls away after bumping into the player
    this.grace = act === 1 ? 0 : 3;
    this.shockTimer = this.cfg.shock * 0.75;
    this.ringR = 0;
    this.ring.visible = this.warn.visible = this.aura.visible = false;
    this.patrol = null;
    this.patrolTime = 0;
    this.happy = false;
    this.override = null;
    this.rig.position.y = 0.16; // act 2 starts with him rising from the floor
    this.setFace('triste');
  }

  /** Fully recovered: celebrates until the next reset. */
  heal() {
    this.happy = true;
    this.soothe = this.telegraph = 0;
    this.ring.visible = this.warn.visible = false;
  }

  /** A short burst of joy after a correct sort. */
  cheer() {
    this.cheering = 1.5;
    this.cheerTime = 0;
    this.fx.burst(this.chest().setY(2.8), 0xffe27a, 16, 2.6, 4, 0.8);
  }

  say(seconds = 2) {
    this.talking = seconds;
  }

  setFace(expr, mouth = 0) {
    const m = Math.round(mouth * 4) / 4;
    if (expr === this.expr && m === this.mouth) return;
    this.expr = expr;
    this.mouth = m;
    const ctx = this.faceCanvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, FACE_W * 2, FACE_H * 2);
    ctx.scale(2, 2);
    drawFace(ctx, expr, m);
    this.faceTex.needsUpdate = true;
  }

  /** Lia's Eco-Pulse: five calm, safe seconds. */
  stabilize() {
    if (this.happy) return;
    this.soothe = 5;
    this.telegraph = 0;
    this.warn.visible = false;
    this.shockTimer = Math.max(this.shockTimer, 2.5);
    sfx('soothe');
    this.fx.burst(this.chest(), 0x35ffc0, 45, 3.5, -0.5, 1.3);
  }

  /** Walk towards `goal`, going round pillars. Returns the distance left. */
  #walk(goal, speed, dt) {
    let aim = goal;
    const block = this.world.blocker(this.pos, goal, RADIUS);
    if (block) {
      const m = RADIUS + 0.35;
      const cost = (p) => Math.hypot(p.x - this.pos.x, p.z - this.pos.z) + Math.hypot(p.x - goal.x, p.z - goal.z);
      aim = [[block.x0 - m, block.z0 - m], [block.x1 + m, block.z0 - m], [block.x0 - m, block.z1 + m], [block.x1 + m, block.z1 + m]]
        .map(([x, z]) => new THREE.Vector3(x, 0, z))
        .filter((p) => p.distanceTo(this.pos) > 0.3 && this.world.blocker(this.pos, p, RADIUS - 0.02) !== block)
        .sort((a, b) => cost(a) - cost(b))[0] ?? goal;
    }
    const dx = aim.x - this.pos.x, dz = aim.z - this.pos.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.05) {
      const step = Math.min(speed * dt, d);
      this.pos.x += (dx / d) * step;
      this.pos.z += (dz / d) * step;
      this.world.resolve(this.pos, RADIUS);
    }
    return Math.hypot(goal.x - this.pos.x, goal.z - this.pos.z);
  }

  #turn(p, dt, rate = 5) {
    const want = Math.atan2(p.x - this.pos.x, p.z - this.pos.z) - this.group.rotation.y;
    this.group.rotation.y += Math.atan2(Math.sin(want), Math.cos(want)) * Math.min(dt * rate, 1);
  }

  /** hooks: hitPlayer(kind), pushPlayer(from, force), ringSweep(center, r0, r1), warn() */
  update(dt, player, hooks) {
    this.override = null;
    this.time += dt;
    let drifting = false;
    const dist = Math.hypot(player.x - this.pos.x, player.z - this.pos.z);
    this.grace = Math.max(this.grace - dt, 0);

    if (this.happy) {
      this.#turn(player, dt);
    } else if (this.soothe > 0) {
      this.soothe -= dt;
      this.#turn(player, dt, 2);
      if (Math.random() < dt * 10) {
        this.fx.burst(this.pos.clone().add(new THREE.Vector3(Math.random() * 2 - 1, 0.4, Math.random() * 2 - 1)), 0x35ffc0, 2, 0.8, -1.5, 1.4);
      }
      if (this.soothe <= 0) this.grace = 0.6;
    } else if (this.act === 1) {
      this.#turn(player, dt, 1.2);
    } else if (this.cheering > 0 && this.telegraph <= 0) {
      this.#turn(player, dt);
    } else if (this.grace <= 0) {
      drifting = this.#drift(dt, player, dist, hooks);
    } else {
      this.#turn(player, dt);
    }
    // He is solid, but touching him is only a shock while he is drifting
    if (!drifting && dist < 1.5) hooks.pushPlayer(this.pos, 2.5);
    this.#updateRing(dt, player, hooks);
    this.#animate(dt, drifting);
  }

  /** Dialogue staging: hold still with the expression of the current line. */
  perform(dt, expr, speaking) {
    this.time += dt;
    this.override = expr;
    this.talking = speaking ? 0.2 : 0;
    this.#animate(dt, false);
  }

  /** Damaged stabilizers: he slides around and lets out surges against his will. */
  #drift(dt, player, dist, hooks) {
    this.shockTimer -= dt;
    this.backOff = Math.max(this.backOff - dt, 0);
    if (this.telegraph > 0) {
      this.telegraph -= dt;
      this.#turn(player, dt, 2);
      const k = 1 - this.telegraph / TELEGRAPH;
      this.warn.visible = true;
      this.warn.position.set(this.pos.x, 0.04, this.pos.z);
      this.warn.scale.setScalar(1.2 + k * 2.2);
      this.warn.material.opacity = 0.4 + Math.abs(Math.sin(k * 16)) * 0.6;
      if (this.telegraph <= 0) {
        this.warn.visible = false;
        this.ring.visible = true;
        this.ring.position.set(this.pos.x, 0, this.pos.z);
        this.ringR = 0.8;
        this.ringHit = false;
        this.shockTimer = this.cfg.shock;
        this.fx.burst(this.chest(), 0xffd23d, 30, 6, 6, 0.6);
        sfx('shockwave');
      }
      return false;
    }
    if (this.shockTimer <= 0 && dist < RING_MAX + 1) {
      this.telegraph = TELEGRAPH;
      sfx('telegraph');
      hooks.warn();
      return false;
    }
    if (this.backOff > 0) {
      const away = this.pos.clone().sub(player).setY(0).normalize().multiplyScalar(4).add(this.pos);
      this.#walk(this.world.resolve(away, RADIUS), this.cfg.speed * 0.7, dt);
      this.#turn(player, dt);
      return false;
    }
    if (dist < 15 && !this.world.blocker(this.pos, player)) {
      // Weaving slide rather than a straight chase
      const side = Math.sin(this.time * 1.9) * Math.min(dist * 0.45, 2.6);
      const aim = new THREE.Vector3(player.x + ((player.z - this.pos.z) / dist) * side, 0, player.z - ((player.x - this.pos.x) / dist) * side);
      this.#walk(aim, this.cfg.speed, dt);
      this.#turn(player, dt, 3);
      if (dist < 1.75) {
        this.backOff = 1.8;
        hooks.hitPlayer('bump');
        hooks.pushPlayer(this.pos, 9);
      }
      return true;
    }
    this.patrolTime -= dt;
    if (!this.patrol || this.patrolTime <= 0 || this.#walk(this.patrol, this.cfg.speed * 0.8, dt) < 1) {
      // In act 3 he tries to stay closer to Lia
      const spread = this.act === 3 ? 6 : 12;
      const r = () => (Math.random() * 2 - 1) * spread;
      this.patrol = this.world.resolve(new THREE.Vector3(player.x + r(), 0, player.z + r()), RADIUS + 0.2);
      this.patrolTime = 8;
    }
    this.#turn(this.patrol, dt, 4);
    return false;
  }

  #updateRing(dt, player, hooks) {
    if (!this.ring.visible) return;
    const prev = this.ringR;
    this.ringR += RING_SPEED * dt;
    const c = this.ring.position;
    this.ring.scale.set(this.ringR, 1, this.ringR);
    const fade = Math.max(1 - this.ringR / RING_MAX, 0);
    for (const m of this.ring.children) m.material.opacity = 0.15 + fade * 0.85;
    const d = Math.hypot(player.x - c.x, player.z - c.z);
    if (!this.ringHit && d >= prev - 0.35 && d <= this.ringR + 0.35) {
      this.ringHit = true;
      if (!this.world.blocker(c, player)) hooks.hitPlayer('wave');
    }
    hooks.ringSweep(c, prev, this.ringR);
    if (this.ringR >= RING_MAX) this.ring.visible = false;
  }

  #animate(dt, drifting) {
    const t = this.time;
    const k = Math.min(dt * 8, 1);
    const calm = this.soothe > 0;
    const charging = this.telegraph > 0;
    this.cheering = Math.max(this.cheering - dt, 0);
    this.cheerTime = (this.cheerTime ?? 0) + dt;
    this.talking = Math.max(this.talking - dt, 0);

    // --- expression
    const cheering = this.cheering > 0 && !charging;
    let face = 'passivo';
    if (this.override) face = this.override;
    else if (this.happy || calm || cheering) face = 'alegre';
    else if (this.act === 1 || charging || this.backOff > 0) face = 'triste';
    else if (this.talking) face = 'talk';
    this.setFace(face, face === 'talk' && this.talking ? Math.abs(Math.sin(t * 11)) : 0);
    const sad = face === 'triste' && !charging;
    const party = this.happy || cheering;

    // --- body: slumped and swaying when sad, hopping when happy
    const hop = cheering && !this.happy ? Math.abs(Math.sin(this.cheerTime * 6.3)) * 0.45 : 0;
    const hover = (this.happy ? 0.6 : sad && this.act === 1 ? 0.16 : this.cfg.hover) + hop;
    this.rig.position.y += (hover + Math.sin(t * (sad ? 1.1 : 2.4)) * (sad ? 0.03 : 0.08) - this.rig.position.y) * (this.grace > 2 ? k * 0.25 : k);
    this.rig.rotation.z = charging ? Math.sin(t * 34) * 0.03 : drifting ? Math.sin(t * 2.6) * 0.15 : Math.sin(t * (sad ? 0.9 : 1.7)) * (sad ? 0.05 : 0.025);
    this.rig.rotation.x += ((sad ? 0.1 : 0) - this.rig.rotation.x) * k;
    this.head.rotation.x += ((sad ? 0.24 : charging ? 0.1 : 0) - this.head.rotation.x) * k * 0.6;
    this.head.rotation.z = party ? Math.sin(t * 5) * 0.12 : sad ? Math.sin(t * 0.9 + 0.6) * 0.06 : 0;
    this.jet.scale.y = 0.8 + Math.random() * 0.4;
    this.jet.material.opacity = sad && this.act === 1 ? 0.15 : 0.6;
    const droop = sad ? 1.75 : charging ? 0.9 : party || calm ? 0 : 0.25;
    for (const a of this.antennae) a.node.rotation.z += (-a.s * (droop + Math.sin(t * 2 + a.s) * 0.04) - a.node.rotation.z) * k * 0.7;

    for (const a of this.arms) {
      // out: sideways raise, fwd: forward swing, bend: elbow, snap: claw opening
      let pose = [0.95 + Math.sin(t * 2.2 + a.s) * 0.12, 0, -0.6, 0.05];
      if (party) pose = [2.3 + Math.sin(t * 7) * 0.25, 0, 0.5, 0.15];
      else if (charging) pose = [0.75, -0.7, -1.5, 0]; // hugs himself, trying to hold it in
      else if (sad) pose = [0.42, 0, -0.36, 0];
      else if (drifting) pose = [1.35 + Math.sin(t * 5 + a.s * 1.6) * 0.5, Math.cos(t * 4 + a.s) * 0.35, -0.4, 0.12]; // off balance
      const [out, fwd, bend, snap] = pose;
      a.shoulder.rotation.z += (a.s * out - a.shoulder.rotation.z) * k;
      a.shoulder.rotation.x += (fwd - a.shoulder.rotation.x) * k;
      a.elbow.rotation.z += (a.s * bend - a.elbow.rotation.z) * k;
      a.jaws[0].rotation.z = -snap;
      a.jaws[1].rotation.z = snap;
    }

    // --- chest screen: dim when sad, amber flickers while short-circuiting, emerald when well
    const e = this.screenMat;
    e.color.setHex(ROYAL);
    if (this.happy || calm || cheering) {
      e.color.setHex(0x12c46b);
      e.emissive.setHex(0x12e0a0);
      e.emissiveIntensity = 0.65 + Math.sin(t * 4) * 0.2;
    } else if (charging) {
      e.emissive.setHex(0xffb31f);
      e.emissiveIntensity = 0.7 + Math.random() * 0.6;
    } else if (this.act === 1 || this.override) {
      e.emissive.setHex(ROYAL);
      e.emissiveIntensity = 0.12 + Math.max(Math.sin(t * 1.4), 0) * 0.25;
    } else {
      const flicker = Math.sin(t * (4 + this.act * 3)) * Math.sin(t * 2.3) > 0.55;
      e.emissive.setHex(flicker ? 0xffa51f : 0x2a5cff);
      e.emissiveIntensity = flicker ? 0.7 : 0.45;
      if (Math.random() < dt * this.act) this.fx.burst(this.chest(), 0xffd23d, 4, 3, 6, 0.5);
    }
    this.aura.visible = calm;
    if (calm) {
      this.aura.material.opacity = Math.min(this.soothe, 1) * (0.28 + Math.sin(t * 3) * 0.07);
      this.aura.rotation.y += dt;
    }
  }
}
