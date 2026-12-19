import { ACTS, TOTAL, getLang, pick, setLang, t } from './story.js';
import { MATERIALS } from './items.js';
import { drawPortrait } from './face.js';
import { sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const SHIELD = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.500-10 13z"/></svg>';
export const MAX_SHIELD = 5;

export const matName = (m) => MATERIALS[m][getLang()];
export const binName = (m) => MATERIALS[m][getLang() === 'pt' ? 'binPt' : 'binEn'];

// Write to the DOM only when a value changes: this runs every frame.
const seen = new Map();
function set(id, value) {
  if (seen.get(id) === value) return;
  seen.set(id, value);
  $(id).textContent = value;
}

export class UI {
  constructor() {
    $('shield').innerHTML = SHIELD.repeat(MAX_SHIELD);
    this.translate();
    $('btn-next').onclick = () => this.advance();
    $('btn-skip').onclick = () => this.#finish();
    $('p-bot').onclick = $('d-text').onclick = () => this.advance();
    addEventListener('keydown', (e) => {
      if (this.screen !== 'dialog' || e.repeat || !['Enter', 'Space', 'KeyE'].includes(e.code)) return;
      e.preventDefault();
      this.advance();
    });
  }

  get screen() {
    return document.body.dataset.screen;
  }
  show(name) {
    document.activeElement?.blur?.();
    document.body.dataset.screen = name;
  }

  translate() {
    setLang(getLang());
    document.title = t('docTitle');
    for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
    for (const el of document.querySelectorAll('[data-a]')) el.title = el.ariaLabel = t(el.dataset.a);
    $('btn-lang').textContent = getLang() === 'pt' ? 'English' : 'Português';
    const rows = [['', t('tablet'), t('desktop')]];
    for (const k of ['Move', 'Look', 'Grab', 'Pulse', 'Pause']) rows.push([t(`c${k}`), t(`t${k}`), t(`k${k}`)]);
    $('guide-table').innerHTML = rows.map((r, i) => r.map((c, j) => (i && j ? `<span>${c}</span>` : `<b>${c}</b>`)).join('')).join('');
  }

  // ---------------------------------------------------------------- HUD
  hud(g) {
    set('act-no', `${t('act')} ${g.act}`);
    set('act-name', pick([ACTS[g.act].en, ACTS[g.act].pt]));
    set('sorted', `${g.sorted} / ${ACTS[g.act].goal}`);
    set('score', g.score.toLocaleString(getLang()));
    set('combo', `${t('combo')} x${g.combo}`);
    const pct = Math.round((g.total / TOTAL) * 100);
    set('recovery-pct', `${pct}%`);
    $('recovery-bar').style.width = `${pct}%`;
    $('shield').ariaLabel = `${t('shield')}: ${g.shield}/${MAX_SHIELD}`;
    [...$('shield').children].forEach((s, i) => s.classList.toggle('lost', i >= g.shield));
  }

  /** item: aimed or held Item (or null); bin: aimed bin key while holding. */
  aim(item, held, bin) {
    const key = item ? `${item.type.id}|${held}|${bin}|${getLang()}` : `|${held}`;
    if (key === this.aimKey) return;
    this.aimKey = key;
    const css = MATERIALS[bin ?? item?.mat]?.css ?? '#fff';
    $('reticle').classList.toggle('hot', !!(held ? bin : item));
    $('reticle').style.setProperty('--c', css);
    $('scan').classList.toggle('on', !!item);
    $('btn-action').classList.toggle('hot', !!item);
    set('action-label', t(held ? 'throw' : 'grab'));
    if (!item) return;
    $('scan').style.setProperty('--c', MATERIALS[item.mat].css);
    set('scan-name', item.type[getLang()]);
    set('scan-mat', matName(item.mat));
    set('scan-hint', bin ? t('aimedBin', { mat: matName(bin) }) : t('goesTo', { bin: binName(item.mat) }));
  }

  cooldown(f) {
    $('cd-ring').style.strokeDashoffset = 100 * f;
    $('btn-pulse').classList.toggle('wait', f > 0);
  }

  toast(text, { bad = false, title = '', ms = 3200 } = {}) {
    const el = $('toast');
    el.textContent = text;
    if (title) {
      const b = document.createElement('b');
      b.textContent = title;
      el.prepend(b);
    }
    el.className = bad ? 'on bad' : 'on';
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => (el.className = ''), ms);
  }

  /** Speech bubble at a projected screen position, or hidden when pos is null. */
  bubble(text, pos) {
    const el = $('bubble');
    el.style.display = text && pos ? 'block' : 'none';
    if (!text || !pos) return;
    set('bubble', text);
    el.style.left = `${pos.x}px`;
    el.style.top = `${pos.y}px`;
  }

  flash() {
    const f = $('flash');
    f.classList.remove('on');
    void f.offsetWidth;
    f.classList.add('on');
  }

  // ---------------------------------------------------------------- dialogue
  dialogue(lines, caption, done) {
    this.lines = lines;
    this.index = -1;
    this.done = done;
    $('d-act').textContent = caption;
    this.show('dialog');
    this.#line();
  }

  #line() {
    const l = this.lines[++this.index];
    if (!l) return this.#finish();
    $('dialog').dataset.who = l.who;
    $('d-who').textContent = l.who === 'lia' ? t('you') : 'Roboldo';
    if (l.who === 'bot') {
      this.expr = l.expr;
      drawPortrait($('p-bot'), l.expr).catch(() => {});
    }
    this.full = l[getLang()];
    this.typed = 0;
    clearInterval(this.typer);
    this.typer = setInterval(() => {
      this.typed += 2;
      $('d-text').textContent = this.full.slice(0, this.typed);
      if (l.who === 'bot' && this.typed % 6 === 0) sfx('talk');
      if (this.typed >= this.full.length) clearInterval(this.typer);
    }, 28);
  }

  /** What Roboldo should be doing on stage during this line. */
  get cue() {
    const l = this.lines?.[this.index];
    return { expr: this.expr, speaking: l?.who === 'bot' && this.typed < this.full.length };
  }

  advance() {
    if (this.typed < this.full.length) {
      clearInterval(this.typer);
      this.typed = this.full.length;
      $('d-text').textContent = this.full;
      return;
    }
    sfx('ui');
    this.#line();
  }

  #finish() {
    clearInterval(this.typer);
    const done = this.done;
    this.done = null;
    done?.();
  }

  // ---------------------------------------------------------------- result
  result(win, g) {
    drawPortrait($('p-result'), win ? 'alegre' : 'triste').catch(() => {});
    $('r-title').textContent = t(win ? 'victory' : 'defeat');
    $('r-text').textContent = t(win ? 'victoryText' : 'defeatText');
    $('btn-again').textContent = t(win ? 'again' : 'retry');
    const tries = g.total + g.mistakes;
    const mm = Math.floor(g.time / 60);
    const ss = String(Math.floor(g.time % 60)).padStart(2, '0');
    const cells = [
      ...Object.keys(MATERIALS).map((m) => [matName(m), g.byMat[m], MATERIALS[m].css]),
      [t('score'), g.score.toLocaleString(getLang())],
      [t('accuracy'), `${tries ? Math.round((g.total / tries) * 100) : 0}%`],
      [t('bestCombo'), `x${g.best}`],
      [t('time'), `${mm}:${ss}`],
    ];
    $('r-stats').innerHTML = cells.map(([k, v, c]) => `<div${c ? ` style="--c:${c}"` : ''}><b>${v}</b>${k}</div>`).join('');
    this.show('result');
  }
}
