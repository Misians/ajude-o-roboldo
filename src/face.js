// Roboldo's face, drawn in the coordinate space of the reference art
// (head = 290 x 196 units), plus the 2D portraits used in the story screens.
export const FACE_W = 290;
export const FACE_H = 196;

const INK = '#05060a';

function line(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function seams(ctx) {
  ctx.strokeStyle = 'rgba(8,14,40,.75)';
  ctx.lineWidth = 1.4;
  line(ctx, [[78, 0], [78, 54], [0, 54]]);
  line(ctx, [[220, 0], [220, 35]]);
  line(ctx, [[265, 92], [290, 92]]);
  line(ctx, [[0, 134], [73, 135], [73, 196]]);
  line(ctx, [[147, 196], [147, 130], [251, 130], [251, 196]]);
}

const mirrored = (ctx, draw) => {
  draw();
  ctx.save();
  ctx.translate(FACE_W, 0);
  ctx.scale(-1, 1);
  draw();
  ctx.restore();
};

function roundEye(ctx, x, y, lookX = 0, ry = 35) {
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, 41, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x + lookX, y, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + lookX + 9, y - 10, 7, 0, Math.PI * 2);
  ctx.fill();
}

function arc(ctx, x0, y0, cx, cy, x1, y1, w) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

/** expr: passivo | talk | triste | alegre. `open` (0..1) opens the mouth. */
export function drawFace(ctx, expr, open = 0) {
  seams(ctx);
  ctx.lineJoin = 'round';

  if (expr === 'triste') {
    mirrored(ctx, () => {
      const eye = new Path2D('M16 76L108 39Q114 66 104 94Q92 113 66 113Q32 108 16 76Z');
      ctx.fillStyle = '#fff';
      ctx.fill(eye);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke(eye);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(68, 79, 18, 0, Math.PI * 2);
      ctx.fill();
      arc(ctx, 22, 69, 62, 24, 104, 30, 8);
    });
    arc(ctx, 60, 170, 138, 92, 217, 170, 5);
    return;
  }
  if (expr === 'alegre') {
    mirrored(ctx, () => {
      arc(ctx, 23, 50, 64, 2, 116, 46, 6);
      arc(ctx, 23, 77, 66, 40, 110, 80, 9);
    });
    teeth(ctx, new Path2D('M68 106Q84 140 145 143Q206 140 222 106Q232 112 224 126Q200 170 145 171Q90 170 66 126Q58 112 68 106Z'), 66, 226);
    return;
  }
  // passivo / talk
  roundEye(ctx, 65, 76);
  roundEye(ctx, 222, 78);
  ctx.fillStyle = INK;
  ctx.fillRect(16, 28, 95, 8);
  ctx.fillRect(179, 28, 95, 8);
  if (expr === 'talk') {
    const h = 13 + open * 12; // the toothy mouth opens and closes while he talks
    const mouth = new Path2D();
    mouth.roundRect(71, 153 - h, 148, h * 2, 13);
    teeth(ctx, mouth, 71, 219);
  } else ctx.fillRect(96, 148, 101, 9);
}

function teeth(ctx, mouth, x0, x1) {
  ctx.fillStyle = '#fff';
  ctx.fill(mouth);
  ctx.save();
  ctx.clip(mouth);
  ctx.strokeStyle = 'rgba(5,6,10,.75)';
  ctx.lineWidth = 2;
  for (let x = x0 + 18; x < x1 - 8; x += 18) line(ctx, [[x, 100], [x, 190]]);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke(mouth);
}

// ------------------------------------------------------------------ 2D portraits
const EXPRESSIONS = ['passivo', 'talk', 'triste', 'alegre'];
const cache = {};

/** Load a reference PNG and trim its transparent margins, once. */
function loadArt(expr) {
  cache[expr] ??= new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const { width: w, height: h } = img;
      const full = document.createElement('canvas');
      full.width = w;
      full.height = h;
      const ctx = full.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const { data } = ctx.getImageData(0, 0, w, h);
      let x0 = w, y0 = h, x1 = 0, y1 = 0;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] < 20) continue;
        const p = (i - 3) / 4;
        const x = p % w, y = (p - x) / w;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      resolve({ img, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
    };
    img.onerror = reject;
    img.src = `${import.meta.env.BASE_URL}assets/robo/${expr}.png`;
  });
  return cache[expr];
}
export const preloadPortraits = () => Promise.allSettled(EXPRESSIONS.map(loadArt));

export async function drawPortrait(canvas, expr) {
  canvas.dataset.expr = expr;
  const { img, x, y, w, h } = await loadArt(expr);
  if (canvas.dataset.expr !== expr) return; // a newer request won
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d').drawImage(img, x, y, w, h, 0, 0, w, h);
}
