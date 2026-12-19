const $ = (id) => document.getElementById(id);
const STICK_R = 62;
const MOUSE_SENS = 0.0023;
const TOUCH_SENS = 0.0052;

const KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};

/**
 * Touch stick + look pad + buttons, with keyboard/mouse as desktop controls.
 * handlers: look(dx, dy), action(), pulse(), pause(), playing() -> bool
 */
export class Controls {
  constructor(canvas, handlers) {
    this.canvas = canvas;
    this.h = handlers;
    this.keys = new Set();
    this.stick = { x: 0, y: 0, id: null };
    this.lookId = null;
    this.layer = $('touch');
    this.setTouch(navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches);
    this.#touch();
    this.#desktop();
  }

  get locked() {
    return document.pointerLockElement === this.canvas;
  }

  setTouch(on) {
    this.touch = on;
    document.body.classList.toggle('touch-on', on);
    this.reset();
    if (on && this.locked) document.exitPointerLock();
  }

  /** Movement in the unit circle: x = right, y = back. */
  move() {
    let { x, y } = this.stick;
    for (const k of this.keys) {
      x += KEYS[k][0];
      y += KEYS[k][1];
    }
    const len = Math.hypot(x, y);
    return len > 1 ? { x: x / len, y: y / len } : { x, y };
  }

  reset() {
    this.keys.clear();
    this.stick.x = this.stick.y = 0;
    this.stick.id = this.lookId = null;
    const pad = $('stick');
    pad.classList.remove('active');
    pad.style.cssText = '';
    $('knob').style.transform = '';
  }

  capture() {
    if (this.touch || this.locked) return;
    // Chrome rejects a re-lock right after Esc; clicking the canvas locks again.
    this.canvas.requestPointerLock?.()?.catch?.(() => {});
  }
  release() {
    this.reset();
    if (this.locked) document.exitPointerLock();
  }

  #touch() {
    const pad = $('stick');
    const knob = $('knob');
    const layer = this.layer;
    const setStick = (e) => {
      let dx = e.clientX - this.stick.cx;
      let dy = e.clientY - this.stick.cy;
      const len = Math.hypot(dx, dy);
      if (len > STICK_R) {
        dx *= STICK_R / len;
        dy *= STICK_R / len;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const n = Math.min(len / STICK_R, 1);
      const power = n < 0.12 ? 0 : (n - 0.12) / 0.88;
      this.stick.x = len ? (dx / Math.hypot(dx, dy)) * power : 0;
      this.stick.y = len ? (dy / Math.hypot(dx, dy)) * power : 0;
    };
    layer.addEventListener('pointerdown', (e) => {
      if (!this.h.playing()) return;
      e.preventDefault();
      if (e.clientX < innerWidth * 0.45) {
        if (this.stick.id !== null) return;
        // The stick re-centres under the thumb
        const r = pad.offsetWidth / 2;
        const cx = Math.max(e.clientX, r * 0.8);
        const cy = Math.min(e.clientY, innerHeight - r * 0.8);
        Object.assign(this.stick, { id: e.pointerId, cx, cy });
        pad.style.cssText = `left:${cx - r}px;top:${cy - r}px;bottom:auto`;
        pad.classList.add('active');
        setStick(e);
      } else {
        if (this.lookId !== null) return;
        this.lookId = e.pointerId;
        this.lx = e.clientX;
        this.ly = e.clientY;
      }
      layer.setPointerCapture(e.pointerId);
    });
    layer.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.stick.id) setStick(e);
      else if (e.pointerId === this.lookId) {
        this.h.look((e.clientX - this.lx) * TOUCH_SENS, (e.clientY - this.ly) * TOUCH_SENS);
        this.lx = e.clientX;
        this.ly = e.clientY;
      }
    });
    const end = (e) => {
      if (e.pointerId === this.stick.id) {
        this.stick.id = null;
        this.stick.x = this.stick.y = 0;
        pad.classList.remove('active');
        pad.style.cssText = '';
        knob.style.transform = '';
      }
      if (e.pointerId === this.lookId) this.lookId = null;
    };
    layer.addEventListener('pointerup', end);
    layer.addEventListener('pointercancel', end);

    for (const [id, fn] of [['btn-action', 'action'], ['btn-pulse', 'pulse']]) {
      const b = $(id);
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!this.h.playing()) return;
        b.classList.add('down');
        navigator.vibrate?.(12);
        this.h[fn]();
      });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => b.classList.remove('down'));
    }
    addEventListener('contextmenu', (e) => e.preventDefault());
  }

  #desktop() {
    addEventListener('keydown', (e) => {
      if (!this.h.playing()) return;
      if (KEYS[e.code]) {
        this.keys.add(e.code);
        e.preventDefault();
      } else if (!e.repeat) {
        if (e.code === 'KeyE') this.h.action();
        else if (e.code === 'KeyQ' || e.code === 'Space') {
          e.preventDefault();
          this.h.pulse();
        } else if (e.code === 'Escape' || e.code === 'KeyP') this.h.pause();
      }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));

    let drag = null; // fallback when pointer lock is unavailable
    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.h.playing() || this.touch) return;
      if (this.locked) {
        if (e.button === 0) this.h.action();
        if (e.button === 2) this.h.pulse();
      } else {
        drag = e.button === 0;
        if (e.button === 2) this.h.pulse();
        else this.capture();
      }
    });
    addEventListener('mouseup', () => (drag = null));
    addEventListener('mousemove', (e) => {
      if (!this.h.playing() || this.touch) return;
      if (this.locked || drag) this.h.look(e.movementX * MOUSE_SENS, e.movementY * MOUSE_SENS);
    });
    // Esc leaves pointer lock without a keydown, so treat it as pause
    document.addEventListener('pointerlockchange', () => {
      if (!this.locked && !this.touch && this.h.playing()) this.h.pause();
    });
  }
}
