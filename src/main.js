import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { World } from './world.js';
import { Robot } from './robot.js';
import { Player } from './player.js';
import { Controls } from './controls.js';
import { Effects } from './effects.js';
import { Item, ITEM_TYPES, MATERIALS } from './items.js';
import { UI, MAX_SHIELD, matName, binName } from './ui.js';
import { ACTS, BUBBLES, DIALOGUE, TIPS, getLang, pick, setLang, t } from './story.js';
import { isMuted, sfx, toggleMute, unlockAudio } from './audio.js';
import { preloadPortraits } from './face.js';

const $ = (id) => document.getElementById(id);
const GRAB_RANGE = 5;
const THROW_ASSIST = 14;
const PULSE_RANGE = 14;
const PULSE_COOLDOWN = 10;

// ------------------------------------------------------------------ scene
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
pmrem.dispose();
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 90);
scene.add(camera);

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6)); // sharp enough on tablets, keeps fill rate down
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 82 : 70;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const fx = new Effects(scene);
const world = new World(scene);
const robot = new Robot(scene, world, fx);
const player = new Player(camera, world);
const ui = new UI();

// ------------------------------------------------------------------ state
const fresh = () => ({
  act: 1, sorted: 0, total: 0, score: 0, combo: 0, best: 0, mistakes: 0, time: 0,
  shield: MAX_SHIELD, byMat: { paper: 0, plastic: 0, glass: 0, metal: 0 },
});
let g = fresh();
let checkpoint = structuredClone(g);
let mode = 'title'; // title | dialog | play | pause | ending | result
let items = [];
let held = null;
let aimed = null;
let aimedBin = null;
let cooldown = 0;
let invulnerable = 0;
let clock = 0;
let later = null; // { t, fn }: one pending scripted step, on game time
let bubble = { text: '', t: 0, next: 5 };

const TRIM = { 1: 0x5d8c99, 2: 0xffc04d, 3: 0x7dffb8 };
/** The hall warms up with every item sorted; act 1 makes most of the difference. */
function lightHall() {
  const [from, to] = { 1: [0, 0.75], 2: [0.75, 0.9], 3: [0.9, 1] }[g.act];
  world.setLight(from + ((to - from) * g.sorted) / ACTS[g.act].goal, TRIM[g.act]);
}

/** Roboldo says a random line from a BUBBLES group. */
function say(kind, seconds = 2.6) {
  const lines = BUBBLES[kind];
  bubble = { text: pick(lines[Math.floor(Math.random() * lines.length)]), t: seconds, next: 9 };
  robot.say(seconds * 0.8);
}

const controls = new Controls(canvas, {
  look: (dx, dy) => player.look(dx, dy),
  action,
  pulse,
  pause,
  playing: () => mode === 'play',
});

// ------------------------------------------------------------------ flow
function clearItems() {
  for (const i of items) scene.remove(i.group);
  items = [];
  held = aimed = aimedBin = null;
}

function spawnItems(count) {
  // Deal shuffled full sets, so every act has a balanced mix of the 4 materials
  const deck = [];
  while (deck.length < count) deck.push(...ITEM_TYPES.slice().sort(() => Math.random() - 0.5).sort((a, b) => half(a) - half(b)));
  const avoid = [new THREE.Vector3(), player.pos.clone()];
  for (const type of deck.slice(0, count)) {
    const p = world.freeSpot(avoid);
    avoid.push(p);
    const item = new Item(type, p.x, p.z);
    items.push(item);
    scene.add(item.group);
  }
}
/** First item type of each material sorts before the second. */
const half = (type) => ITEM_TYPES.indexOf(type) % 2;

function startAct(act) {
  clearItems();
  Object.assign(g, { act, sorted: 0, shield: MAX_SHIELD, combo: 0 });
  checkpoint = structuredClone(g);
  cooldown = invulnerable = 0;
  later = null;
  player.spawn();
  robot.reset(act);
  lightHall();
  spawnItems(ACTS[act].goal);
  ui.hud(g);
  ui.cooldown(0);
  mode = 'dialog';
  controls.release();
  sfx('act');
  ui.dialogue(DIALOGUE[act], `${t('act')} ${act}: ${pick([ACTS[act].en, ACTS[act].pt])}`, () => {
    play();
    bubble = { text: '', t: 0, next: 5 };
    if (act === 1) ui.toast(t('start'), { ms: 6500 });
  });
}

function play() {
  mode = 'play';
  ui.show('play');
  controls.reset();
  controls.capture();
}

function pause() {
  if (mode !== 'play') return;
  mode = 'pause';
  controls.release();
  ui.show('pause');
}

function newGame() {
  g = fresh();
  startAct(1);
}
function retry() {
  g = structuredClone(checkpoint);
  startAct(g.act);
}

function toTitle() {
  mode = 'title';
  controls.release();
  clearItems();
  later = null;
  robot.reset(1);
  world.setLight(0.35, TRIM[1]);
  ui.show('title');
}

function finishAct() {
  ui.toast(t('actClear'));
  if (g.act < 3) {
    const next = g.act + 1;
    later = { t: 1.4, fn: () => startAct(next) };
    return;
  }
  // Finale: Roboldo celebrates in view, then the epilogue
  mode = 'ending';
  controls.release();
  ui.show('ending');
  robot.heal();
  world.setLight(1.5, 0x3dff9a);
  sfx('victory');
  later = {
    t: 4.2,
    fn: () => {
      mode = 'dialog';
      ui.dialogue(DIALOGUE.end, t('victory'), () => {
        mode = 'result';
        ui.result(true, g);
      });
    },
  };
}

function lose() {
  mode = 'result';
  controls.release();
  sfx('defeat');
  ui.result(false, g);
}

// ------------------------------------------------------------------ actions
const tmp = new THREE.Vector3();
const dir = new THREE.Vector3();

/** Angle between the view direction and a world point. */
function viewAngle(p) {
  player.forward(dir);
  return dir.angleTo(tmp.copy(p).sub(camera.position));
}

function findItem() {
  let best = null;
  let bestScore = Infinity;
  for (const i of items) {
    if (i.state !== 'idle' && i.state !== 'free') continue;
    const d = i.pos.distanceTo(camera.position);
    if (d > GRAB_RANGE) continue;
    const a = viewAngle(i.pos);
    // Generous cone, wider up close, so thumbs do not need pixel-perfect aim
    if (a > 0.16 + 0.5 / Math.max(d, 1) || world.blocker(player.pos, i.pos)) continue;
    const s = a + d * 0.03;
    if (s < bestScore) {
      bestScore = s;
      best = i;
    }
  }
  return best;
}

function findBin() {
  const near = world.binAt(player.pos);
  if (near && viewAngle(near.mouth) < 1.1) return near;
  let best = null;
  let bestA = 0.2;
  for (const b of Object.values(world.bins)) {
    if (Math.hypot(b.pos.x - player.pos.x, b.pos.z - player.pos.z) > THROW_ASSIST || world.blocker(player.pos, b.pos)) continue;
    const a = Math.min(viewAngle(b.mouth), viewAngle(tmp.clone().copy(b.mouth).setY(3.3)));
    if (a < bestA) {
      bestA = a;
      best = b;
    }
  }
  return best;
}

function action() {
  if (mode !== 'play') return;
  if (!held) {
    const item = findItem();
    if (!item) return;
    item.hold();
    held = item;
    player.grab = 1;
    fx.burst(item.pos, MATERIALS[item.mat].color, 14, 2.2, 0, 0.5);
    sfx('grab');
    return;
  }
  const item = held;
  const bin = findBin();
  held = null;
  player.kick = 1;
  sfx('throw');
  if (bin) {
    item.arcTo(bin.mouth, () => sort(item, bin));
  } else {
    player.forward(dir);
    item.launch(dir.clone().multiplyScalar(10).add(new THREE.Vector3(0, 2.6, 0)), true);
  }
}

function sort(item, bin) {
  if (mode !== 'play') return;
  if (bin.mat === item.mat) {
    items = items.filter((i) => i !== item);
    scene.remove(item.group);
    g.sorted++;
    g.total++;
    g.byMat[item.mat]++;
    g.combo = Math.min(g.combo + 1, 5);
    g.best = Math.max(g.best, g.combo);
    const points = 100 * g.combo;
    g.score += points;
    bin.flash = 1;
    fx.burst(bin.mouth, MATERIALS[bin.mat].color, 60, 6.5);
    fx.burst(bin.mouth, 0xffffff, 18, 4.5);
    sfx('correct', g.combo);
    ui.toast(pick(TIPS[item.mat]), { title: `+${points}  ${matName(item.mat)}` });
    ui.hud(g);
    robot.cheer();
    say('cheer', 2);
    lightHall();
    if (g.sorted >= ACTS[g.act].goal) finishAct();
    return;
  }
  // Wrong bin: explain and bounce the item back, with no penalty beyond the combo
  g.combo = 0;
  g.mistakes++;
  sfx('wrong');
  fx.burst(bin.mouth, 0xff3355, 24, 4);
  ui.toast(t('wrong', { item: item.type[getLang()], mat: matName(item.mat), bin: binName(item.mat) }), { bad: true, ms: 4500 });
  ui.hud(g);
  const inward = bin.pos.clone().multiplyScalar(-1).normalize().multiplyScalar(4.6);
  inward.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 0.8 - 0.4);
  const spot = world.resolve(bin.pos.clone().add(inward), 0.7).setY(0.75);
  item.pos.copy(bin.mouth);
  item.arcTo(spot, null, 2.2, 8);
}

function pulse() {
  if (mode !== 'play' || cooldown > 0) return;
  cooldown = PULSE_COOLDOWN;
  player.kick = 1.4;
  sfx('pulse');
  const from = player.muzzle();
  const chest = robot.chest();
  const hit = chest.distanceTo(camera.position) < PULSE_RANGE
    && Math.min(viewAngle(chest), viewAngle(chest.clone().setY(2.6))) < 0.3
    && !world.blocker(player.pos, robot.pos);
  const to = hit ? chest : camera.position.clone().addScaledVector(player.forward(), PULSE_RANGE);
  to.y = Math.max(to.y, 0.1);
  fx.beam(from, to, 0x52ffc0);
  if (hit) {
    robot.stabilize();
    say('calm', 3);
    ui.toast(t('soothed'), { ms: 2800 });
  } else ui.toast(t('pulseMiss'), { ms: 2200 });
}

const hooks = {
  pushPlayer: (from, force) => player.push(from, force),
  hitPlayer(kind) {
    if (invulnerable > 0 || mode !== 'play' || later) return;
    invulnerable = 1.8;
    g.shield--;
    g.combo = 0;
    player.shake = 1;
    ui.flash();
    sfx('damage');
    navigator.vibrate?.(80);
    if (held) {
      held.launch(player.forward().setY(0).multiplyScalar(2.5).setY(2), false);
      held = null;
    }
    ui.hud(g);
    if (g.shield <= 0) lose();
    else {
      say('sorry');
      ui.toast(t(kind === 'wave' ? 'hitWave' : 'hitBump'), { bad: true });
    }
  },
  warn: () => say('warn', 1.8),
  ringSweep(c, r0, r1) {
    if (g.act !== 3) return; // in act 3 the surge also pushes loose items around
    for (const i of items) {
      if (i.state !== 'idle') continue;
      const d = Math.hypot(i.pos.x - c.x, i.pos.z - c.z);
      if (d < r0 || d >= r1 || world.blocker(c, i.pos)) continue;
      i.launch(i.pos.clone().sub(c).setY(0).normalize().multiplyScalar(2.6).setY(4.5), false);
    }
  },
};

// ------------------------------------------------------------------ frame
function updateBubble(dt) {
  bubble.t -= dt;
  bubble.next -= dt;
  if (bubble.next <= 0) say(`idle${g.act}`, 3);
  let pos = null;
  if (bubble.t > 0) {
    tmp.copy(robot.pos).setY(robot.rig.position.y + 3.3);
    if (viewAngle(tmp) < 1.2 && !world.blocker(player.pos, robot.pos)) {
      // Beside his head, on the left, clear of the toast above and the gauntlet
      tmp.copy(robot.pos).setY(robot.rig.position.y + 2.5);
      tmp.x -= Math.cos(player.yaw) * 1.15;
      tmp.z += Math.sin(player.yaw) * 1.15;
      tmp.project(camera);
      pos = {
        x: THREE.MathUtils.clamp((tmp.x + 1) * 0.5 * innerWidth, 230, innerWidth - 20),
        y: THREE.MathUtils.clamp((1 - tmp.y) * 0.5 * innerHeight, innerHeight * 0.32, innerHeight * 0.6),
      };
    }
  }
  ui.bubble(bubble.text, pos);
}

function step(dt) {
  clock += dt;
  fx.update(dt);

  if (mode === 'play') {
    g.time += dt;
    const wasCooling = cooldown > 0;
    cooldown = Math.max(cooldown - dt, 0);
    if (wasCooling && !cooldown) sfx('ready');
    invulnerable = Math.max(invulnerable - dt, 0);
    ui.cooldown(cooldown / PULSE_COOLDOWN);

    const scanned = held ?? aimed;
    player.update(dt, controls.move(), scanned ? MATERIALS[scanned.mat].color : null);
    robot.update(dt, player.pos, hooks);
    if (mode !== 'play') return; // the shield just ran out
    for (const i of [...items]) {
      const bin = i.update(dt, clock, world);
      if (bin) {
        i.arcTo(bin.mouth, () => sort(i, bin), 2.2, 9);
      }
      if (mode !== 'play') return;
    }
    if (held) {
      held.pos.lerp(player.holdPoint(tmp), 1 - Math.exp(-dt * 16));
      held.group.scale.setScalar(0.62);
      held.body.rotation.y += dt * 1.2;
      aimed = null;
      aimedBin = findBin();
    } else {
      aimed = findItem();
      aimedBin = null;
    }
    ui.aim(held ?? aimed, !!held, aimedBin?.mat);
    updateBubble(dt);
    world.update(dt, held?.mat);
  } else {
    world.update(dt, null);
    for (const i of items) if (i.state === 'idle') i.update(dt, clock, world);
    if (mode === 'dialog') {
      // Two-shot with Roboldo framed above the dialogue box
      const cue = ui.cue;
      robot.perform(dt, cue.expr, cue.speaking);
      if (!robot.happy) {
        camera.position.set(Math.sin(clock * 0.25) * 0.35, 1.75, 5);
        camera.lookAt(0, 1.05, 0);
      }
    }
    if (mode === 'title' || mode === 'ending') {
      // Slow orbit around the robot
      const a = mode === 'title' ? Math.sin(clock * 0.12) * 0.7 : 0.75 + Math.sin(clock * 0.5) * 0.5; // the ending stays on his sunlit side
      const r = mode === 'title' ? 9 : 6;
      const cx = robot.pos.x, cz = robot.pos.z;
      camera.position.set(cx + Math.sin(a) * r, 2.3, cz + Math.cos(a) * r);
      const lim = 17;
      camera.position.clamp(new THREE.Vector3(-lim, 0, -lim), new THREE.Vector3(lim, 8, lim));
      camera.lookAt(cx, 1.9, cz);
      robot.update(dt, camera.position, { pushPlayer() {}, hitPlayer() {}, ringSweep() {}, warn() {} });
      if (mode === 'ending' && Math.random() < dt * 9) {
        const colors = Object.values(MATERIALS);
        tmp.copy(robot.pos).add(new THREE.Vector3(Math.random() * 6 - 3, 3.5 + Math.random() * 2, Math.random() * 6 - 3));
        fx.burst(tmp, colors[Math.floor(Math.random() * 4)].color, 26, 4, 5, 1.2);
      }
    }
  }
  robot.group.visible = mode !== 'title'; // the title screen shows the 2D art instead
  player.hand.visible = mode !== 'title' && mode !== 'ending' && mode !== 'dialog' && !robot.happy;

  if (later && (mode === 'play' || mode === 'ending')) {
    later.t -= dt;
    if (later.t <= 0) {
      const { fn } = later;
      later = null;
      fn();
    }
  }
}

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (mode !== 'pause') step(dt);
  renderer.render(scene, camera);
});

// ------------------------------------------------------------------ buttons
const click = (id, fn) =>
  $(id).addEventListener('click', () => {
    unlockAudio();
    sfx('ui');
    fn();
  });

click('btn-play', () => {
  if (controls.touch) {
    document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })
      .then(() => screen.orientation?.lock?.('landscape'))
      .catch(() => {}); // not allowed everywhere; the game works without it
  }
  newGame();
});
click('btn-controls', () => ui.show('guide'));
click('btn-back', () => ui.show('title'));
click('btn-lang', () => {
  setLang(getLang() === 'pt' ? 'en' : 'pt');
  ui.translate();
});
click('btn-pause', pause);
click('btn-resume', play);
click('btn-restart', retry);
click('btn-menu', toTitle);
click('btn-menu2', toTitle);
click('btn-again', () => (robot.happy ? newGame() : retry()));
click('btn-mute', () => $('btn-mute').classList.toggle('muted', toggleMute()));
click('btn-touch', () => {
  controls.setTouch(!controls.touch);
  document.activeElement?.blur?.();
});
$('btn-mute').classList.toggle('muted', isMuted());

document.addEventListener('visibilitychange', () => document.hidden && pause());
addEventListener('blur', () => controls.reset());

world.setLight(0.35, TRIM[1]);
preloadPortraits();

if (import.meta.env.DEV) {
  // Dev-server only: lets automated play-tests drive the game.
  window.__eco = {
    step, startAct, action, pulse, player, robot, world, controls, scene, camera, renderer,
    get g() { return g; }, get mode() { return mode; }, get items() { return items; }, get held() { return held; }, get cooldown() { return cooldown; },
  };
}
