import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { sfx } from './audio.js';

const EYE = 1.65;
const RADIUS = 0.45;
const SPEED = 4.7;
const IDLE = new THREE.Color(0x46ffb0);

/** Lia Verde: first-person body plus the Magnetic Eco-Gauntlet. */
export class Player {
  constructor(camera, world) {
    this.camera = camera;
    this.world = world;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.knock = new THREE.Vector3();
    this.tint = new THREE.Color();
    camera.rotation.order = 'YXZ';
    this.#gauntlet();
    this.spawn();
  }

  spawn() {
    this.pos.set(0, 0, 14);
    this.vel.set(0, 0, 0);
    this.knock.set(0, 0, 0);
    this.yaw = this.pitch = 0;
    this.bob = this.bobAmp = this.kick = this.shake = this.grab = 0;
    this.apply();
  }

  #gauntlet() {
    const g = new THREE.Group();
    const m = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...o });
    const green = m(0x0f9d62);
    const dark = m(0x18242b, { metalness: 0.5 });
    const denim = m(0x2f5579, { roughness: 0.9 });
    const lime = new THREE.MeshBasicMaterial({ color: 0xc8ff3d });
    this.glow = new THREE.MeshBasicMaterial({ color: IDLE.clone() });
    const fwd = Math.PI / 2;
    const add = (geo, mat, x, y, z, rx = 0, rz = 0) => {
      const o = new THREE.Mesh(geo, mat);
      o.position.set(x, y, z);
      o.rotation.set(rx, 0, rz);
      g.add(o);
      return o;
    };
    add(new THREE.CylinderGeometry(0.085, 0.12, 0.4, 20), denim, 0, 0, 0.34, -fwd);
    add(new THREE.CylinderGeometry(0.09, 0.098, 0.3, 20), green, 0, 0, 0.1, -fwd);
    add(new THREE.CylinderGeometry(0.1, 0.1, 0.028, 20), lime, 0, 0, 0.23, -fwd);
    add(new RoundedBoxGeometry(0.11, 0.06, 0.2, 3, 0.015), dark, 0, 0.09, 0.1);
    add(new RoundedBoxGeometry(0.07, 0.012, 0.11, 2, 0.004), this.glow, 0, 0.122, 0.1); // scan readout
    add(new RoundedBoxGeometry(0.17, 0.085, 0.16, 4, 0.03), dark, 0, 0, -0.1); // palm
    add(new RoundedBoxGeometry(0.13, 0.03, 0.11, 3, 0.01), green, 0, 0.05, -0.1);
    this.fingers = [-0.062, -0.021, 0.021, 0.062].map((x) => {
      const f = new THREE.Group();
      f.position.set(x, 0.005, -0.17);
      const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.0175, 0.06, 4, 8), green);
      a.rotation.x = fwd;
      a.position.z = -0.035;
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.045, 4, 8), dark);
      b.rotation.x = fwd + 0.5;
      b.position.set(0, -0.018, -0.1);
      f.add(a, b);
      g.add(f);
      return f;
    });
    add(new THREE.CapsuleGeometry(0.019, 0.07, 4, 8), green, -0.1, -0.01, -0.13, fwd, -0.6);
    this.scanner = add(new THREE.TorusGeometry(0.135, 0.013, 10, 40), this.glow, 0, 0, -0.06);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const node = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.05), dark);
      node.position.set(Math.cos(a) * 0.135, Math.sin(a) * 0.135, 0);
      this.scanner.add(node);
    }
    g.scale.setScalar(0.85);
    this.hand = g;
    this.camera.add(g);
  }

  forward(out = new THREE.Vector3()) {
    const c = Math.cos(this.pitch);
    return out.set(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c);
  }
  /** World position where a held item floats. */
  holdPoint(out = new THREE.Vector3()) {
    return this.camera.localToWorld(out.set(0.34, -0.3, -1.5));
  }
  muzzle() {
    return this.camera.localToWorld(new THREE.Vector3(0.34, -0.27, -0.85));
  }

  push(from, force) {
    const d = this.pos.clone().sub(from).setY(0);
    if (d.lengthSq() < 1e-4) d.set(0, 0, 1);
    this.knock.copy(d.normalize().multiplyScalar(force));
  }

  look(dx, dy) {
    this.yaw -= dx;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy, -1.25, 1.25);
  }

  /** move: {x: right, y: back} within the unit circle. tint: scanner colour or null. */
  update(dt, move, tint) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const a = 1 - Math.exp(-dt * 11);
    this.vel.x += ((c * move.x + s * move.y) * SPEED - this.vel.x) * a;
    this.vel.z += ((-s * move.x + c * move.y) * SPEED - this.vel.z) * a;
    this.knock.multiplyScalar(Math.exp(-dt * 6));
    this.pos.x += (this.vel.x + this.knock.x) * dt;
    this.pos.z += (this.vel.z + this.knock.z) * dt;
    this.world.resolve(this.pos, RADIUS);

    const speed = Math.hypot(this.vel.x, this.vel.z) / SPEED;
    const stride = Math.floor(this.bob / Math.PI);
    this.bob += speed * dt * 9.5;
    if (speed > 0.3 && Math.floor(this.bob / Math.PI) !== stride) sfx('step');
    this.bobAmp += (speed - this.bobAmp) * Math.min(dt * 8, 1);
    this.kick = Math.max(this.kick - dt * 4, 0);
    this.grab = Math.max(this.grab - dt * 3.5, 0);
    this.shake = Math.max(this.shake - dt * 2.2, 0);
    this.glow.color.lerp(tint == null ? IDLE : this.tint.setHex(tint), Math.min(dt * 12, 1));
    this.scanner.rotation.z += dt * (tint == null ? 1 : 4);
    this.scanner.scale.setScalar(1 + (this.grab + this.kick) * 0.3);
    this.apply();
  }

  apply() {
    const amp = this.bobAmp;
    const step = Math.abs(Math.sin(this.bob));
    const j = this.shake * 0.05;
    this.camera.position.set(
      this.pos.x + (Math.random() - 0.5) * j, EYE + step * 0.05 * amp + (Math.random() - 0.5) * j, this.pos.z,
    );
    this.camera.rotation.set(this.pitch, this.yaw, Math.sin(this.bob) * 0.004 * amp);
    this.hand.position.set(
      0.3 + Math.cos(this.bob) * 0.012 * amp,
      -0.29 + step * 0.014 * amp + this.grab * 0.03,
      -0.72 + this.kick * 0.16 - this.grab * 0.08,
    );
    this.hand.rotation.set(0.12 + this.kick * 0.35, 0.16, 0.08);
    for (const f of this.fingers) f.rotation.x = this.kick * 0.4 - this.grab * 0.8;
    this.camera.updateMatrixWorld();
  }
}
