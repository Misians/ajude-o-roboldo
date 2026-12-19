import * as THREE from 'three';

const MAX = 500;

/** Pooled point particles plus short-lived beams. */
export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.pos = new Float32Array(MAX * 3).fill(-99);
    this.col = new Float32Array(MAX * 3);
    this.base = new Float32Array(MAX * 3);
    this.vel = new Float32Array(MAX * 3);
    this.life = new Float32Array(MAX);
    this.span = new Float32Array(MAX).fill(1);
    this.grav = new Float32Array(MAX);
    this.next = 0;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const dot = document.createElement('canvas');
    dot.width = dot.height = 32;
    const c = dot.getContext('2d');
    const glow = c.createRadialGradient(16, 16, 2, 16, 16, 16);
    glow.addColorStop(0, '#fff');
    glow.addColorStop(0.5, 'rgba(255,255,255,.75)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, 32, 32);
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.2, map: new THREE.CanvasTexture(dot), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      }),
    );
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.beams = [];
    this.tmp = new THREE.Color();
  }

  burst(p, color, count = 30, speed = 4, gravity = 6, life = 0.9) {
    this.tmp.set(color);
    for (let n = 0; n < count; n++) {
      const i = this.next;
      this.next = (i + 1) % MAX;
      const a = Math.random() * Math.PI * 2;
      const u = Math.random() * 2 - 1;
      const r = Math.sqrt(1 - u * u);
      const s = speed * (0.35 + Math.random() * 0.65);
      this.pos.set([p.x, p.y, p.z], i * 3);
      this.vel.set([Math.cos(a) * r * s, u * s + speed * 0.35, Math.sin(a) * r * s], i * 3);
      this.base.set([this.tmp.r, this.tmp.g, this.tmp.b], i * 3);
      this.life[i] = this.span[i] = life * (0.5 + Math.random() * 0.5);
      this.grav[i] = gravity;
    }
  }

  beam(from, to, color) {
    const len = from.distanceTo(to);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.03, len, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      }),
    );
    mesh.position.copy(from).lerp(to, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    this.scene.add(mesh);
    this.beams.push({ mesh, t: 0.28 });
  }

  update(dt) {
    for (let i = 0; i < MAX; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const j = i * 3;
      if (this.life[i] <= 0) {
        this.pos[j + 1] = -99;
        continue;
      }
      this.vel[j + 1] -= this.grav[i] * dt;
      for (let k = 0; k < 3; k++) this.pos[j + k] += this.vel[j + k] * dt;
      if (this.pos[j + 1] < 0.04) {
        this.pos[j + 1] = 0.04;
        this.vel[j + 1] *= -0.4;
      }
      const f = this.life[i] / this.span[i];
      for (let k = 0; k < 3; k++) this.col[j + k] = this.base[j + k] * f;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
    this.beams = this.beams.filter((b) => {
      b.t -= dt;
      b.mesh.material.opacity = Math.max(b.t / 0.28, 0);
      b.mesh.scale.x = b.mesh.scale.z = 1 + (0.28 - b.t) * 6;
      if (b.t > 0) return true;
      this.scene.remove(b.mesh);
      b.mesh.geometry.dispose();
      b.mesh.material.dispose();
      return false;
    });
  }
}
