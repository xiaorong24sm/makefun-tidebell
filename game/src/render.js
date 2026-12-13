import { SPOTS, SPECIES, PHASES, GEAR, RARITY, BEHAVIOR, TIPS, MEDALS, formOf } from './data.js';
import { currentAt, tideForecast, gradeOf, GRADES, medalProgress } from './sim.js';

export const W = 1280, H = 720, SURFACE = 196, BED = 664;
export const ROD_TIP = { x: 272, y: 118 };

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
export function text(ctx, s, x, y, size, color = '#fff', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
export function wrapText(ctx, s, x, y, maxW, size, color) {
  ctx.font = `600 ${size}px ${FONT}`;
  if (ctx.measureText(s).width <= maxW) { text(ctx, s, x, y + 2, size, color, 'left', 600); return; }
  const words = s.split(' '); let line = '';
  for (const word of words) {
    if (line && ctx.measureText(`${line} ${word}`).width > maxW) {
      text(ctx, line, x, y - 4, size - 0.5, color, 'left', 600);
      text(ctx, s.slice(line.length + 1), x, y + 9, size - 0.5, color, 'left', 600);
      return;
    }
    line = line ? `${line} ${word}` : word;
  }
}
export function chip(ctx, x, y, w, h, fill = 'rgba(8,24,38,0.72)') {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1; ctx.stroke();
}
export function namePill(ctx, label, x, y, size = 14, accent = null) {
  ctx.font = `700 ${size}px ${FONT}`;
  const w = ctx.measureText(label).width + 22;
  const px = Math.max(8, Math.min(W - w - 8, x - w / 2));
  ctx.beginPath(); ctx.roundRect(px, y - size * 0.85, w, size * 1.7, size * 0.85);
  ctx.fillStyle = 'rgba(6,20,34,0.78)'; ctx.fill();
  ctx.strokeStyle = accent || 'rgba(255,255,255,0.28)'; ctx.lineWidth = accent ? 1.8 : 1; ctx.stroke();
  text(ctx, label, px + w / 2, y + 1, size, '#fff', 'center', 700);
  return w;
}
function grad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

export function icon(ctx, kind, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24);
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  if (kind === 'heart') { ctx.moveTo(0, 8); ctx.bezierCurveTo(-12, -2, -7, -11, 0, -5); ctx.bezierCurveTo(7, -11, 12, -2, 0, 8); ctx.fill(); }
  else if (kind === 'eye') { ctx.moveTo(-11, 0); ctx.quadraticCurveTo(0, -10, 11, 0); ctx.quadraticCurveTo(0, 10, -11, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, 7); ctx.fill(); }
  else if (kind === 'bolt') { ctx.moveTo(3, -12); ctx.lineTo(-6, 2); ctx.lineTo(0, 2); ctx.lineTo(-3, 12); ctx.lineTo(7, -3); ctx.lineTo(1, -3); ctx.closePath(); ctx.fill(); }
  else if (kind === 'moon') { ctx.arc(2, 0, 10, 0.6, 5.7); ctx.arc(7, -3, 8, 5.4, 0.9, true); ctx.closePath(); ctx.fill(); }
  else if (kind === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5 : 11; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); }
  else if (kind === 'coin') { ctx.arc(0, 0, 10, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('c', 0, 1); }
  else if (kind === 'lock') { ctx.roundRect(-8, -2, 16, 12, 3); ctx.fill(); ctx.beginPath(); ctx.arc(0, -2, 6, Math.PI, 0); ctx.stroke(); }
  else if (kind === 'check') { ctx.moveTo(-9, 0); ctx.lineTo(-3, 7); ctx.lineTo(10, -8); ctx.stroke(); }
  else if (kind === 'sun') { ctx.arc(0, 0, 6, 0, 7); ctx.fill(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); ctx.stroke(); } }
  else if (kind === 'sunrise' || kind === 'sunset') {
    ctx.arc(0, 3, 7, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-13, 8); ctx.lineTo(13, 8); ctx.stroke();
    ctx.beginPath(); const d = kind === 'sunrise' ? -1 : 1;
    ctx.moveTo(0, d > 0 ? -13 : -4); ctx.lineTo(0, d > 0 ? -5 : -12);
    ctx.moveTo(-4, d > 0 ? -9 : -8); ctx.lineTo(0, d > 0 ? -13 : -4); ctx.lineTo(4, d > 0 ? -9 : -8); ctx.stroke();
  }
  else if (kind === 'bell') { ctx.moveTo(-8, 8); ctx.quadraticCurveTo(-8, -8, 0, -10); ctx.quadraticCurveTo(8, -8, 8, 8); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, 11, 3, 0, 7); ctx.fill(); }
  else if (kind === 'fish') { ctx.moveTo(-11, 0); ctx.quadraticCurveTo(-2, -8, 8, -3); ctx.lineTo(12, -8); ctx.lineTo(12, 8); ctx.lineTo(8, 3); ctx.quadraticCurveTo(-2, 8, -11, 0); ctx.fill(); }
  else if (kind === 'book') { ctx.roundRect(-9, -11, 18, 22, 3); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(5, -5); ctx.moveTo(-4, 0); ctx.lineTo(5, 0); ctx.moveTo(-4, 5); ctx.lineTo(2, 5); ctx.stroke(); }
  else if (kind === 'bag') { ctx.roundRect(-9, -4, 18, 15, 4); ctx.fill(); ctx.beginPath(); ctx.arc(0, -4, 6, Math.PI, 0); ctx.stroke(); }
  else if (kind === 'list') { for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(-8, i * 7, 2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-3, i * 7); ctx.lineTo(10, i * 7); ctx.stroke(); } }
  else if (kind === 'crown') { ctx.moveTo(-11, 8); ctx.lineTo(-11, -6); ctx.lineTo(-4, 1); ctx.lineTo(0, -10); ctx.lineTo(4, 1); ctx.lineTo(11, -6); ctx.lineTo(11, 8); ctx.closePath(); ctx.fill(); }
  else if (kind === 'clock') { ctx.arc(0, 0, 10, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -6); ctx.moveTo(0, 0); ctx.lineTo(5, 2); ctx.stroke(); }
  ctx.restore();
}

const SHAPES = { slim: 0.30, round: 0.52, long: 0.20, flat: 0.62, bulky: 0.46, finned: 0.40,
  ray: 0.54, eel: 0.24, angler: 0.58, dragon: 0.34, bell: 0.48, saint: 0.46, crown: 0.44,
  catfish: 0.50, pike: 0.27, shark: 0.38, sturgeon: 0.34, crescent: 0.42 };
function dragonSail(ctx, L, Hh, fill, stroke) {
const pts = []; for (let i = 0; i < 7; i++) {
const px = L * (0.32 - i * 0.115), py = -Hh * (0.50 - Math.abs(i - 2.5) * 0.045);
pts.push([px, py, Hh * (0.40 - i * 0.028)]);
} ctx.beginPath(); pts.forEach(([px, py, hgt], i) => {
const tipX = px - L * 0.035, tipY = py - hgt * 0.96; if (!i) ctx.moveTo(px + L * 0.07, py + Hh * 0.04);
ctx.quadraticCurveTo(px + L * 0.015, py - hgt * 0.62, tipX, tipY);
if (i < 6) ctx.quadraticCurveTo(px - L * 0.075, py - hgt * 0.34, pts[i + 1][0] + L * 0.045, pts[i + 1][1] - pts[i + 1][2] * 0.30);
}); ctx.lineTo(pts[6][0] - L * 0.07, pts[6][1] + Hh * 0.08);
ctx.quadraticCurveTo(0, -Hh * 0.30, pts[0][0] + L * 0.07, pts[0][1] + Hh * 0.04); ctx.closePath();
ctx.save(); ctx.globalAlpha *= 0.58; ctx.fillStyle = fill; ctx.fill(); ctx.restore();
if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.1, L * 0.010); ctx.stroke(); } ctx.fillStyle = fill;
for (const [px, py, hgt] of pts) {
ctx.beginPath(); ctx.moveTo(px + L * 0.045, py);
ctx.quadraticCurveTo(px - L * 0.01, py - hgt, px - L * 0.055, py - hgt * 0.92);
ctx.lineTo(px - L * 0.06, py + Hh * 0.06); ctx.closePath(); ctx.fill();
ctx.strokeStyle = 'rgba(255,246,220,0.28)'; ctx.lineWidth = Math.max(0.9, L * 0.007);
ctx.beginPath(); ctx.moveTo(px - L * 0.01, py); ctx.lineTo(px - L * 0.038, py - hgt * 0.88); ctx.stroke();
}
}
export function drawFish(ctx, sp, x, y, scale, dir, t, reveal, opts = {}) {
  const L = sp.size * scale, form = formOf(sp), sil = !!opts.silhouette;
  const beat = opts.beat ?? (3.2 + Math.min(9, Math.abs(opts.speed || 24) * 0.045));
  const Hh = L * (SHAPES[form] ?? 0.4), wig = Math.sin(t * beat + (opts.phase || 0)) * (opts.wiggle ?? 1);
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.rotate((opts.tilt || 0) * dir);
  const body = new Path2D(), tail = new Path2D();
  const tailX = -L * 0.42, tailSwing = wig * Hh * 0.34;
  if (form === 'ray') {
    const flap = Math.sin(t * beat * 0.55 + (opts.phase || 0)) * Hh * 0.34 * (opts.wiggle ?? 1);
    body.moveTo(L * 0.54, 0);
    body.quadraticCurveTo(L * 0.16, -Hh * 0.78 - flap, -L * 0.44, -Hh * 0.62 - flap * 0.8);
    body.quadraticCurveTo(-L * 0.34, -Hh * 0.16, -L * 0.34, 0);
    body.quadraticCurveTo(-L * 0.34, Hh * 0.16, -L * 0.44, Hh * 0.62 + flap * 0.8);
    body.quadraticCurveTo(L * 0.16, Hh * 0.78 + flap, L * 0.54, 0);
    tail.moveTo(-L * 0.44, 0);
    tail.quadraticCurveTo(-L * 0.72, -Hh * 0.30 + tailSwing, -L * 0.98, -Hh * 0.55 + tailSwing * 1.6);
    tail.quadraticCurveTo(-L * 0.70, -Hh * 0.05 + tailSwing, -L * 0.44, Hh * 0.08);
    tail.closePath();
  } else if (form === 'eel') {
    const seg = 14, wave = (u) => Math.sin(u * 4.6 - t * beat * 0.85 + (opts.phase || 0)) * Hh * (0.30 + 0.34 * u) * (0.45 + 0.55 * (opts.wiggle ?? 1));
    for (let i = 0; i <= seg; i++) { const u = i / seg, px = L * (0.5 - u), py = wave(u) - Hh * (0.42 - 0.24 * u); i ? body.lineTo(px, py) : body.moveTo(px, py); }
    for (let i = seg; i >= 0; i--) { const u = i / seg; body.lineTo(L * (0.5 - u), wave(u) + Hh * (0.42 - 0.24 * u)); }
    body.closePath();
  } else {
    const nose = form === 'pike' ? L * 0.58 : L * 0.5;
    body.moveTo(nose, form === 'angler' ? Hh * 0.10 : 0);
    body.bezierCurveTo(L * 0.30, -Hh * 0.66, -L * 0.18, -Hh * 0.58, tailX, -Hh * 0.14);
    body.lineTo(tailX, Hh * 0.14);
    body.bezierCurveTo(-L * 0.18, Hh * 0.58, L * 0.30, Hh * 0.66, nose, form === 'angler' ? Hh * 0.10 : 0);
    const up = form === 'shark' ? 1.25 : form === 'dragon' ? 1.1 : 0.62;
    const dn = form === 'shark' ? 0.45 : 0.62;
    tail.moveTo(tailX, 0);
    tail.quadraticCurveTo(tailX - L * 0.16, -Hh * 0.5 + tailSwing, tailX - L * 0.26, -Hh * up + tailSwing);
    tail.quadraticCurveTo(tailX - L * 0.10, tailSwing * 0.6, tailX - L * 0.24, Hh * dn + tailSwing);
    tail.quadraticCurveTo(tailX - L * 0.16, Hh * 0.5 + tailSwing, tailX, 0);
  }
  if (sil) {
    const dark = '#24425f', rim = 'rgba(170,210,240,0.55)';
    ctx.fillStyle = dark; ctx.fill(tail); ctx.fill(body);
    ctx.strokeStyle = rim; ctx.lineWidth = Math.max(1.2, L * 0.014); ctx.stroke(body); ctx.stroke(tail);
    ctx.fillStyle = dark; ctx.strokeStyle = rim;
    if (form === 'dragon') {
      dragonSail(ctx, L, Hh, dark, rim);
      ctx.fillStyle = dark; ctx.strokeStyle = rim;
      ctx.beginPath(); ctx.moveTo(L * 0.30, -Hh * 0.42); ctx.lineTo(L * 0.20, -Hh * 0.95); ctx.lineTo(L * 0.40, -Hh * 0.48); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (form === 'shark') {
      ctx.beginPath(); ctx.moveTo(L * 0.10, -Hh * 0.40); ctx.quadraticCurveTo(-L * 0.02, -Hh * 1.25, -L * 0.16, -Hh * 0.38);
      ctx.quadraticCurveTo(-L * 0.02, -Hh * 0.28, L * 0.10, -Hh * 0.40); ctx.fill(); ctx.stroke();
    } else if (!['ray', 'eel', 'angler'].includes(form)) {
      ctx.beginPath(); ctx.moveTo(L * 0.12, -Hh * 0.42);
      ctx.quadraticCurveTo(-L * 0.05, -Hh * (form === 'bell' || form === 'saint' || form === 'crown' || sp.shape === 'finned' ? 0.80 : 0.72), -L * 0.26, -Hh * 0.34);
      ctx.quadraticCurveTo(-L * 0.05, -Hh * 0.30, L * 0.12, -Hh * 0.42); ctx.fill(); ctx.stroke();
    }
    if (form === 'angler') {
      ctx.lineWidth = Math.max(2, L * 0.032); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(L * 0.26, -Hh * 0.44);
      ctx.quadraticCurveTo(L * 0.44, -Hh * 0.95, L * 0.56, -Hh * 0.52); ctx.stroke();
      ctx.beginPath(); ctx.arc(L * 0.56, -Hh * 0.52, Math.max(3.5, Hh * 0.17), 0, 7); ctx.fill(); ctx.stroke();
    }
    if (form === 'dragon' || form === 'catfish') {
      ctx.lineWidth = Math.max(1.4, L * 0.018); ctx.lineCap = 'round';
      for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(L * 0.46, Hh * 0.05 * sgn);
        ctx.quadraticCurveTo(L * 0.66, Hh * 0.28 * sgn, L * 0.60, Hh * 0.62 * sgn); ctx.stroke();
      }
    }
    if (form === 'saint' || form === 'crescent') {
      ctx.lineWidth = Math.max(1.6, L * 0.022);
      ctx.beginPath(); ctx.ellipse(L * 0.34, -Hh * 0.74, L * 0.11, Hh * 0.13, -0.25, 0, 7); ctx.stroke();
    }
    if (form === 'crescent') {
      ctx.beginPath();
      ctx.arc(-L * 0.02, 0, Hh * 0.34, Math.PI * 0.42, Math.PI * 1.58);
      ctx.arc(L * 0.05, -Hh * 0.06, Hh * 0.29, Math.PI * 1.52, Math.PI * 0.48, true);
      ctx.closePath(); ctx.stroke();
    }
    if (form === 'crown') {
      const cx = L * 0.34, cy = -Hh * 0.44;
      ctx.beginPath();
      ctx.moveTo(cx - L * 0.10, cy); ctx.lineTo(cx - L * 0.10, cy - Hh * 0.34); ctx.lineTo(cx - L * 0.035, cy - Hh * 0.12);
      ctx.lineTo(cx, cy - Hh * 0.44); ctx.lineTo(cx + L * 0.04, cy - Hh * 0.12); ctx.lineTo(cx + L * 0.10, cy - Hh * 0.34);
      ctx.lineTo(cx + L * 0.10, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (form === 'bell') {
      ctx.beginPath(); ctx.ellipse(-L * 0.02, 0, L * 0.17, Hh * 0.36, 0, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-L * 0.030, Hh * 0.075); ctx.quadraticCurveTo(-L * 0.030, -Hh * 0.09, 0, -Hh * 0.115);
      ctx.quadraticCurveTo(L * 0.030, -Hh * 0.09, L * 0.030, Hh * 0.075); ctx.closePath(); ctx.stroke();
    }
    ctx.restore(); return;
  }
  if (reveal < 0.98) {
    ctx.globalAlpha = (1 - reveal) * 0.62;
    ctx.fillStyle = '#04121f'; ctx.fill(tail); ctx.fill(body);
    ctx.globalAlpha = 1;
  }
  if (reveal > 0.02) {
    ctx.globalAlpha = 0.06 + 0.94 * reveal;
    if (sp.pattern === 'glow' && reveal > 0.5) { ctx.shadowColor = sp.mark; ctx.shadowBlur = 9 * reveal; }
    const g = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
    g.addColorStop(0, sp.body); g.addColorStop(0.58, sp.body); g.addColorStop(1, sp.fin);
    ctx.fillStyle = sp.fin; ctx.fill(tail);
    ctx.fillStyle = g; ctx.fill(body);
    ctx.shadowBlur = 0;
    ctx.save(); ctx.clip(body);
    if (form === 'ray') {
      ctx.fillStyle = sp.fin; ctx.globalAlpha *= 0.55;
      ctx.beginPath(); ctx.ellipse(L * 0.02, 0, L * 0.40, Hh * 0.20, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.06 + 0.94 * reveal;
    }
        const shade = ctx.createLinearGradient(0, -Hh * 0.62, 0, Hh * 0.72);
    shade.addColorStop(0, 'rgba(255,255,255,0.20)'); shade.addColorStop(0.42, 'rgba(255,255,255,0)');
    shade.addColorStop(1, 'rgba(0,14,30,0.34)');
    ctx.fillStyle = shade; ctx.fillRect(-L * 0.56, -Hh * 0.72, L * 1.18, Hh * 1.48); ctx.fillStyle = 'rgba(255,250,232,0.17)';
    ctx.beginPath(); ctx.ellipse(L * 0.06, Hh * 0.40, L * 0.40, Hh * 0.30, 0, 0, 7); ctx.fill();
ctx.fillStyle = sp.mark;
    if (sp.pattern === 'stripes') for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(L * (0.22 - i * 0.17), 0); ctx.rotate(0.35); ctx.globalAlpha *= 0.75; ctx.fillRect(-L * 0.035, -Hh, L * 0.07, Hh * 2); ctx.restore(); }
    else if (sp.pattern === 'bands') for (let i = 0; i < 3; i++) ctx.fillRect(L * (0.18 - i * 0.24), -Hh, L * 0.09, Hh * 2);
    else if (sp.pattern === 'spots') for (let i = 0; i < 9; i++) { const px = L * (0.34 - (i % 5) * 0.17), py = Math.sin(i * 2.4) * Hh * (form === 'ray' ? 0.42 : 0.26); ctx.beginPath(); ctx.arc(px, py, Math.min(Hh * (form === 'ray' ? 0.065 : 0.11), L * 0.05), 0, 7); ctx.fill(); }
    else if (sp.pattern === 'glow') { ctx.globalAlpha *= 0.85; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(L * (0.3 - i * 0.16), Math.sin(i * 1.7) * Hh * 0.18, Hh * 0.07, 0, 7); ctx.fill(); } }
    if (form === 'sturgeon') for (let i = 0; i < 5; i++) {
      const px = L * (0.26 - i * 0.16); ctx.save(); ctx.translate(px, 0); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = sp.mark; ctx.fillRect(-Hh * 0.13, -Hh * 0.13, Hh * 0.26, Hh * 0.26); ctx.restore();
    }
        if (L > 82 && form !== 'ray' && form !== 'eel') {
    ctx.lineWidth = Math.max(1, L * 0.008); for (let row = 0; row < 4; row++) for (let i = 0; i < 7; i++) {
    const cx = L * (0.30 - i * 0.105) - (row % 2) * L * 0.045, cy = Hh * (-0.30 + row * 0.20);
    ctx.strokeStyle = 'rgba(0,16,32,0.13)'; ctx.beginPath(); ctx.arc(cx, cy, Hh * 0.135, -1.15, 1.15); ctx.stroke();
    }
    }
ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = Math.max(1.2, L * 0.014); ctx.stroke(body);
        if (form !== 'ray' && form !== 'eel') {
    ctx.lineCap = 'round'; for (const [a, wd] of [[0.16, 0.034], [0.58, 0.016]]) {
    ctx.strokeStyle = `rgba(255,248,222,${a})`; ctx.lineWidth = Math.max(1.4, L * wd);
    ctx.beginPath(); ctx.moveTo((form === 'pike' ? L * 0.56 : L * 0.48), form === 'angler' ? Hh * 0.02 : -Hh * 0.05);
    ctx.bezierCurveTo(L * 0.30, -Hh * 0.64, -L * 0.18, -Hh * 0.56, tailX + L * 0.02, -Hh * 0.15); ctx.stroke();
    }
    }
if (form === 'ray') { ctx.strokeStyle = sp.mark; ctx.globalAlpha *= 0.8; ctx.lineWidth = Math.max(1.8, L * 0.022); ctx.stroke(tail); ctx.globalAlpha = 0.06 + 0.94 * reveal; }
    ctx.fillStyle = sp.fin;
    if (form === 'dragon') {
      dragonSail(ctx, L, Hh, sp.fin, 'rgba(255,240,205,0.42)');
    } else if (form === 'shark') {
      ctx.beginPath(); ctx.moveTo(L * 0.10, -Hh * 0.40); ctx.quadraticCurveTo(-L * 0.02, -Hh * 1.25, -L * 0.16, -Hh * 0.38);
      ctx.quadraticCurveTo(-L * 0.02, -Hh * 0.28, L * 0.10, -Hh * 0.40); ctx.fill();
    } else if (!['ray', 'eel', 'angler'].includes(form)) {
      ctx.beginPath(); ctx.moveTo(L * 0.12, -Hh * 0.42);
      ctx.quadraticCurveTo(-L * 0.05, -Hh * (form === 'bell' || form === 'saint' || form === 'crown' || sp.shape === 'finned' ? 0.80 : 0.72), -L * 0.26, -Hh * 0.34);
      ctx.quadraticCurveTo(-L * 0.05, -Hh * 0.30, L * 0.12, -Hh * 0.42); ctx.fill();
      ctx.strokeStyle = 'rgba(70,40,10,0.22)'; ctx.lineWidth = Math.max(0.9, L * 0.007);
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(L * (0.06 - i * 0.085), -Hh * 0.38);
        ctx.lineTo(L * (0.015 - i * 0.075), -Hh * (0.66 - Math.abs(i - 1.4) * 0.07)); ctx.stroke();
      }
    }
    if (form !== 'ray' && form !== 'eel') {
      ctx.save(); ctx.translate(L * 0.14, Hh * 0.16); ctx.rotate(0.7 + wig * 0.25);
      ctx.beginPath(); ctx.ellipse(0, Hh * 0.16, L * 0.07, Hh * 0.22, 0, 0, 7); ctx.fill(); ctx.restore();
    }
    if (form === 'bell') {
      ctx.strokeStyle = 'rgba(255,217,122,0.30)'; ctx.lineWidth = Math.max(1.1, L * 0.010);
      ctx.beginPath(); ctx.ellipse(-L * 0.02, 0, L * 0.17, Hh * 0.36, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(242,196,74,0.72)';
      ctx.beginPath(); ctx.moveTo(-L * 0.030, Hh * 0.075); ctx.quadraticCurveTo(-L * 0.030, -Hh * 0.09, 0, -Hh * 0.115);
      ctx.quadraticCurveTo(L * 0.030, -Hh * 0.09, L * 0.030, Hh * 0.075); ctx.closePath(); ctx.fill();
      ctx.fillRect(-L * 0.036, Hh * 0.075, L * 0.072, Hh * 0.032);
      ctx.beginPath(); ctx.arc(0, Hh * 0.145, Hh * 0.034, 0, 7); ctx.fill();
    }
    if (form === 'saint') {
      ctx.strokeStyle = '#ffeeb0'; ctx.lineWidth = Math.max(2, L * 0.026);
      ctx.shadowColor = '#ffeeb0'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.ellipse(L * 0.34, -Hh * 0.72, L * 0.11, Hh * 0.13, -0.25, 0, 7); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    if (form === 'crown') {
      ctx.fillStyle = '#ffd94a'; ctx.beginPath();
      const cx = L * 0.34, cy = -Hh * 0.44;
      ctx.moveTo(cx - L * 0.10, cy); ctx.lineTo(cx - L * 0.10, cy - Hh * 0.34); ctx.lineTo(cx - L * 0.035, cy - Hh * 0.12);
      ctx.lineTo(cx, cy - Hh * 0.44); ctx.lineTo(cx + L * 0.04, cy - Hh * 0.12); ctx.lineTo(cx + L * 0.10, cy - Hh * 0.34);
      ctx.lineTo(cx + L * 0.10, cy); ctx.closePath(); ctx.fill();
    }
    if (form === 'crescent') {
      ctx.fillStyle = '#ffd97a'; ctx.shadowColor = '#ffd97a'; ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(-L * 0.02, 0, Hh * 0.34, Math.PI * 0.42, Math.PI * 1.58);
      ctx.arc(L * 0.05, -Hh * 0.06, Hh * 0.29, Math.PI * 1.52, Math.PI * 0.48, true);
      ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,233,168,0.9)'; ctx.lineWidth = Math.max(2, L * 0.024);
      ctx.beginPath(); ctx.ellipse(L * 0.34, -Hh * 0.74, L * 0.11, Hh * 0.13, -0.25, 0, 7); ctx.stroke();
    }
    if (form === 'angler') {
      const lx = L * 0.56, ly = -Hh * 0.52 + Math.sin(t * 2.6 + (opts.phase || 0)) * Hh * 0.06;
      ctx.strokeStyle = sp.mark; ctx.lineWidth = Math.max(2.6, L * 0.04); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(L * 0.26, -Hh * 0.44);
      ctx.quadraticCurveTo(L * 0.44, -Hh * 0.95, lx, ly); ctx.stroke();
      const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, Hh * 0.55);
      lg.addColorStop(0, 'rgba(255,244,190,1)'); lg.addColorStop(0.4, 'rgba(255,226,140,0.55)'); lg.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly, Hh * 0.72, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(lx, ly, Math.max(4.5, Hh * 0.19), 0, 7); ctx.fill();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 5; i++) { const px = L * (0.30 + i * 0.05);
        ctx.beginPath(); ctx.moveTo(px, Hh * 0.30); ctx.lineTo(px + L * 0.018, Hh * 0.08); ctx.lineTo(px + L * 0.036, Hh * 0.30); ctx.closePath(); ctx.fill(); }
    }
    if (form === 'dragon' || form === 'catfish') {
      ctx.strokeStyle = sp.mark; ctx.lineWidth = Math.max(1.6, L * 0.02); ctx.lineCap = 'round';
      const sway = Math.sin(t * 3 + (opts.phase || 0)) * Hh * 0.08;
      for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(L * 0.46, Hh * 0.05 * sgn);
        ctx.quadraticCurveTo(L * 0.66, Hh * (0.28 * sgn) + sway, L * 0.60, Hh * (0.62 * sgn) + sway * 1.6); ctx.stroke();
      }
      if (form === 'dragon') {
        ctx.fillStyle = sp.mark;
        ctx.beginPath(); ctx.moveTo(L * 0.30, -Hh * 0.42); ctx.lineTo(L * 0.20, -Hh * 0.95); ctx.lineTo(L * 0.40, -Hh * 0.48); ctx.closePath(); ctx.fill();
      }
    }
    if (form === 'pike') {
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = Math.max(1.4, L * 0.016);
      ctx.beginPath(); ctx.moveTo(L * 0.58, Hh * 0.04); ctx.lineTo(L * 0.30, Hh * 0.14); ctx.stroke();
    }
    if (form !== 'ray' && form !== 'eel') {
      const breathe = 1 + Math.sin(t * 2.3 + (opts.phase || 0)) * 0.10 * (opts.wiggle ?? 1);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = Math.max(1.5, L * 0.016);
      ctx.beginPath(); ctx.arc(L * 0.26, 0, Hh * 0.34 * breathe, -1.1, 1.1); ctx.stroke();
    }
    const eyeX = form === 'ray' ? L * 0.34 : L * 0.36, eyeY = form === 'ray' ? -Hh * 0.30 : -Hh * 0.14;
    const blink = ((t + (opts.phase || 0)) % 3.7) < 0.13 ? 0.15 : 1;
    ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.ellipse(eyeX, eyeY, Math.max(2.4, Hh * 0.11), Math.max(0.7, Hh * 0.11) * blink, 0, 0, 7); ctx.fill();
    if (blink > 0.5) { ctx.fillStyle = '#10202e'; ctx.beginPath(); ctx.arc(eyeX + L * 0.025, eyeY, Math.max(1.4, Hh * 0.06), 0, 7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = Math.max(1.3, L * 0.014);
    ctx.beginPath(); ctx.arc(L * 0.47, Hh * 0.06, Hh * 0.09, 0.4, 2.2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function scenery(ctx, G) {
  const spot = SPOTS[G.save.spot], phase = PHASES[G.save.phase], t = G.time;
  ctx.fillStyle = grad(ctx, 0, SURFACE, phase.sky); ctx.fillRect(0, 0, W, SURFACE);
  if (G.save.phase >= 2) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) { const x = (i * 173) % W, y = (i * 67) % 150; ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 0.7 + i)); ctx.fillRect(x, y, 2, 2); }
    ctx.globalAlpha = 1;
  }
  const sx = 930, sy = 34 + phase.sunY * 126;
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130);
  glow.addColorStop(0, phase.sun); glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.55; ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sx, sy, 130, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = phase.sun; ctx.beginPath(); ctx.arc(sx, sy, G.save.phase === 3 ? 26 : 34, 0, 7); ctx.fill();
  if (G.save.phase === 3) { ctx.fillStyle = phase.sky[1]; ctx.beginPath(); ctx.arc(sx + 14, sy - 8, 22, 0, 7); ctx.fill(); }
  ctx.fillStyle = spot.far; ctx.globalAlpha = 0.75;
  ctx.beginPath(); ctx.moveTo(0, SURFACE);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, SURFACE - 26 - 34 * Math.abs(Math.sin(x * 0.004 + G.save.spot * 2)));
  ctx.lineTo(W, SURFACE); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = grad(ctx, SURFACE, H, spot.water); ctx.fillRect(0, SURFACE, W, H - SURFACE);
  ctx.fillStyle = phase.tint; ctx.fillRect(0, SURFACE, W, H - SURFACE);
  if (!G.reduced) {
    ctx.save();
    ctx.globalAlpha = G.save.phase === 3 ? 0.045 : 0.09;
    ctx.fillStyle = G.save.phase === 3 ? '#bcd4ff' : '#fff8d8';
    for (let i = 0; i < 5; i++) {
      const x = 420 + i * 190 + Math.sin(t * 0.24 + i * 1.7) * 26;
      ctx.beginPath(); ctx.moveTo(x, SURFACE); ctx.lineTo(x + 70, SURFACE); ctx.lineTo(x + 190, BED); ctx.lineTo(x + 60, BED); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  ctx.save(); ctx.strokeStyle = 'rgba(220,250,255,0.16)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let band = 0; band < 3; band++) {
    const yb = SURFACE + 26 + band * 30;
    for (let i = 0; i < 9; i++) {
      const x = 340 + i * 108 + Math.sin(t * 0.8 + i * 1.9 + band) * 18;
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 1.1 + i + band * 2));
      ctx.beginPath(); ctx.arc(x, yb, 26 + band * 7, Math.PI * 1.12, Math.PI * 1.62); ctx.stroke();
    }
  }
  ctx.restore();
  ctx.save(); ctx.fillStyle = '#dff6ff';
  for (let i = 0; i < 64; i++) {
    const x = 330 + ((i * 173 + Math.floor(t * (4 + (i % 5)))) % 920);
    const y = SURFACE + 30 + ((i * 97) % 420) + Math.sin(t * 0.7 + i * 1.3) * 7;
    ctx.globalAlpha = 0.10 + 0.30 * Math.abs(Math.sin(t * 0.9 + i * 2.1));
    ctx.beginPath(); ctx.arc(x, y, i % 7 === 0 ? 2.4 : 1.4, 0, 7); ctx.fill();
  }
  ctx.restore();
  const bandEdge = (y, x) => y + Math.sin(x * 0.006 + y) * 11 + Math.sin(x * 0.017 + y * 2) * 4;
  [[372, 0.16], [520, 0.26]].forEach(([y, a]) => {
    const g = ctx.createLinearGradient(0, y - 34, 0, y + 90);
    g.addColorStop(0, 'rgba(2,12,26,0)'); g.addColorStop(1, `rgba(2,12,26,${a})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, bandEdge(y, 0));
    for (let x = 32; x <= W; x += 32) ctx.lineTo(x, bandEdge(y, x));
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  });
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.setLineDash([6, 10]); ctx.lineWidth = 1;
  [372, 520].forEach(y => { ctx.beginPath();
    for (let x = 112; x <= W - 14; x += 28) { const yy = bandEdge(y, x); x === 112 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); }
    ctx.stroke(); });
  ctx.setLineDash([]);
  {
    const cur = currentAt(G.save.spot, G.save.phase);
    ctx.save(); ctx.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      const y = SURFACE + 36 + ((i * 83) % 420) + Math.sin(t * 0.8 + i * 1.7) * 5;
      const span = 900, speed = G.reduced ? 0 : cur.vx * 2.6;
      let x = 340 + (((i * 211 + t * speed) % span) + span) % span;
      const len = 14 + cur.flow * 28, a = 0.07 + cur.flow * 0.22;
      ctx.strokeStyle = `rgba(200,240,255,${a})`; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + cur.dir * len, y); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + cur.dir * (len + 7), y);
      ctx.lineTo(x + cur.dir * len, y - 4.5); ctx.lineTo(x + cur.dir * len, y + 4.5);
      ctx.closePath(); ctx.fillStyle = `rgba(200,240,255,${a + 0.08})`; ctx.fill();
    }
    ctx.restore();
  }
  [['SHALLOW', 302], ['MID', 448], ['DEEP', 590]].forEach(([label, y]) => {
    ctx.beginPath(); ctx.roundRect(14, y - 13, 86, 26, 13);
    ctx.fillStyle = 'rgba(6,20,34,0.55)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.moveTo(100, y); ctx.lineTo(112, y - 5); ctx.lineTo(112, y + 5); ctx.closePath(); ctx.fill();
    text(ctx, label, 57, y + 1, 12, 'rgba(255,255,255,0.88)', 'center', 800);
  });
  drawSpotProps(ctx, G, spot);
  ctx.fillStyle = spot.bed;
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, BED + 14 * Math.sin(x * 0.01 + G.save.spot));
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.5; ctx.beginPath();
  for (let x = 0; x <= W; x += 16) { const y = SURFACE + Math.sin(x * 0.03 + t * 2.2) * 2.4; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 44; i++) { const x = (i * 211 + Math.floor(t * 14) * 7) % W; ctx.globalAlpha = 0.15 + 0.4 * Math.abs(Math.sin(t * 1.6 + i * 2)); ctx.fillRect(x, SURFACE + 4 + (i % 4) * 5, 14, 2); }
  ctx.globalAlpha = 1;
}

function drawSpotProps(ctx, G, spot) {
  const t = G.time;
  ctx.save();
  if (spot.scenery === 'reed') {
    for (let i = 0; i < 26; i++) {
      const x = 330 + i * 38 + (i % 3) * 9, sway = Math.sin(t * 0.9 + i) * 7, tall = 120 + (i % 5) * 42;
      ctx.strokeStyle = i % 2 ? spot.near : spot.far; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, BED + 8); ctx.quadraticCurveTo(x + sway * 0.4, BED - tall * 0.6, x + sway, BED - tall); ctx.stroke();
      if (i % 4 === 0) { ctx.fillStyle = '#6a4a2a'; ctx.beginPath(); ctx.ellipse(x + sway, BED - tall - 12, 5, 16, sway * 0.02, 0, 7); ctx.fill(); }
    }
    for (let i = 0; i < 7; i++) { const x = 420 + i * 130, y = SURFACE + 8 + Math.sin(t + i) * 2; ctx.fillStyle = '#2e7a4c'; ctx.beginPath(); ctx.ellipse(x, y, 34, 8, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#e88ab0'; ctx.beginPath(); ctx.arc(x + 12, y - 6, 6, 0, 7); ctx.fill(); }
  } else if (spot.scenery === 'lantern') {
    const deckY = SURFACE - 16;
    ctx.fillStyle = '#4a3420'; ctx.fillRect(372, deckY, 884, 14);
    ctx.fillStyle = '#6a4c2c'; ctx.fillRect(372, deckY, 884, 5);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
    for (let x = 372; x <= 1256; x += 44) { ctx.beginPath(); ctx.moveTo(x, deckY); ctx.lineTo(x, deckY + 14); ctx.stroke(); }
        const postW = [10, 7.5, 11.5, 8, 10.5, 7], postD = [138, 106, 152, 114, 144, 102], postLean = [-3, 2, -2, 4, -3, 2];
    ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) {
    const x = 466 + i * 162, w = postW[i] * 0.72; ctx.fillStyle = 'rgba(58,44,30,0.34)';
    ctx.beginPath(); ctx.moveTo(x - w, deckY + 10); ctx.lineTo(x + w, deckY + 10);
    ctx.lineTo(x + w * 0.55, SURFACE + postD[i] * 0.70); ctx.lineTo(x - w * 0.55, SURFACE + postD[i] * 0.70);
    ctx.closePath(); ctx.fill();
    } for (let i = 0; i < 5; i++) {
    const x0 = 412 + i * 162, x1 = x0 + 162, y0 = SURFACE + 24, y1 = SURFACE + 98 + (i % 2) * 14;
    ctx.strokeStyle = 'rgba(46,32,20,0.58)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x0 + 7, y0); ctx.lineTo(x1 - 7, y1); ctx.stroke();
    ctx.strokeStyle = 'rgba(46,32,20,0.40)'; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(x0 + 7, y1); ctx.lineTo(x1 - 7, y0); ctx.stroke();
    } for (let i = 0; i < 6; i++) {
    const x = 412 + i * 162, w = postW[i], depth = postD[i], lean = postLean[i], bot = w * 0.58;
    const wood = ctx.createLinearGradient(x - w, 0, x + w, 0);
    wood.addColorStop(0, 'rgba(30,21,13,0.94)'); wood.addColorStop(0.34, 'rgba(96,68,40,0.94)');
    wood.addColorStop(1, 'rgba(26,18,11,0.94)'); ctx.fillStyle = wood;
    ctx.beginPath(); ctx.moveTo(x - w, deckY + 10); ctx.lineTo(x + w, deckY + 10);
    ctx.lineTo(x + lean + bot, SURFACE + depth); ctx.lineTo(x + lean - bot, SURFACE + depth); ctx.closePath(); ctx.fill();
    for (let k = 0; k < 5; k++) {
    ctx.fillStyle = `rgba(255,226,180,${0.26 - k * 0.045})`;
    ctx.beginPath(); ctx.ellipse(x + lean * k / 4 + Math.sin(t * 2.2 + i * 1.7 + k * 1.5) * 3,
    SURFACE + 18 + k * (depth - 24) / 4, Math.max(3, bot * (1.25 - k * 0.17)), 2.4, 0, 0, 7); ctx.fill();
    } for (let k = 0; k < 3; k++) {
    const ph = G.reduced ? 0.45 : ((t * 0.55 + i * 0.23 + k / 3) % 1);
    ctx.strokeStyle = `rgba(240,252,255,${0.52 * (1 - ph) + 0.10})`; ctx.lineWidth = 2.1 - k * 0.4;
    ctx.beginPath(); ctx.ellipse(x, SURFACE + 3 + k * 2, w + 7 + ph * 20, 3.6 + ph * 4.6, 0, 0, 7); ctx.stroke();
    }
    }
    ctx.fillStyle = '#3a2a18'; ctx.fillRect(384, SURFACE - 104, 8, 92); ctx.fillRect(1240, SURFACE - 104, 8, 92);
    ctx.strokeStyle = 'rgba(20,16,10,0.75)'; ctx.lineWidth = 3; ctx.beginPath();
    for (let x = 388; x <= 1244; x += 40) { const y = SURFACE - 100 + Math.sin((x - 388) / 856 * Math.PI * 4) * 9; x === 388 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const hangX = 470 + i * 190;
      const sway = G.reduced ? 0 : Math.sin(t * 1.25 + i * 2) * 9;
      const x = hangX + sway, bob = Math.abs(sway) * 0.22;
      ctx.strokeStyle = 'rgba(20,16,10,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(hangX, SURFACE - 88); ctx.lineTo(x, SURFACE - 64 + bob); ctx.stroke();
      const g = ctx.createRadialGradient(x, SURFACE - 44 + bob, 2, x, SURFACE - 44 + bob, 64);
      g.addColorStop(0, 'rgba(255,190,90,0.85)'); g.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, SURFACE - 44 + bob, 64, 0, 7); ctx.fill();
      ctx.fillStyle = '#f28c3c'; ctx.beginPath(); ctx.ellipse(x, SURFACE - 44 + bob, 17, 22, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd9a0'; ctx.beginPath(); ctx.ellipse(x, SURFACE - 44 + bob, 9, 15, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(160,80,30,0.6)'; ctx.lineWidth = 1.6;
      [-10, 0, 10].forEach(dx => { ctx.beginPath(); ctx.moveTo(x + dx, SURFACE - 64 + bob); ctx.quadraticCurveTo(x + dx * 1.25, SURFACE - 44 + bob, x + dx, SURFACE - 24 + bob); ctx.stroke(); });
      for (let k = 0; k < 6; k++) {
        const ry = SURFACE + 14 + k * 17, rw = 22 - k * 2.4 + Math.sin(t * 2.4 + i + k) * 5;
        ctx.fillStyle = `rgba(255,180,90,${0.30 - k * 0.04})`;
        ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 1.8 + k * 1.4 + i) * 4, ry, Math.max(4, rw), 3.2, 0, 0, 7); ctx.fill();
      }
    }
  } else if (spot.scenery === 'kelp') {
    for (let i = 0; i < 18; i++) {
      const x = 350 + i * 52, tall = 300 + (i % 4) * 70;
      ctx.strokeStyle = i % 2 ? 'rgba(18,110,74,0.85)' : 'rgba(12,84,60,0.9)'; ctx.lineWidth = 13; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, BED + 10);
      for (let k = 1; k <= 4; k++) ctx.lineTo(x + Math.sin(t * 0.7 + i + k * 1.2) * 16 * k / 2, BED + 10 - tall * k / 4);
      ctx.stroke();
      ctx.fillStyle = 'rgba(46,196,138,0.5)';
      for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 0.7 + i + k * 1.2) * 12, BED - tall * k / 3.4, 16, 7, 0.6, 0, 7); ctx.fill(); }
    }
  } else if (spot.scenery === 'chapel') {
    ctx.fillStyle = spot.near;
    for (let i = 0; i < 4; i++) {
      const x = 480 + i * 210;
      ctx.fillRect(x, 330, 34, BED - 330); ctx.fillRect(x + 130, 330, 34, BED - 330);
      ctx.beginPath(); ctx.arc(x + 82, 330, 82, Math.PI, 0); ctx.lineTo(x + 164, 330); ctx.lineTo(x + 130, 330);
      ctx.arc(x + 82, 330, 48, 0, Math.PI, true); ctx.closePath(); ctx.fill();
    }
    ctx.fillRect(430, 636, 760, 30);
    for (let i = 0; i < 4; i++) {
      const x = 562 + i * 210;
      const g = ctx.createRadialGradient(x, 420, 4, x, 420, 90);
      g.addColorStop(0, ['rgba(240,180,80,0.5)', 'rgba(120,180,255,0.45)', 'rgba(240,120,160,0.45)', 'rgba(140,240,190,0.4)'][i]);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, 420, 90, 0, 7); ctx.fill();
    }
  } else if (spot.scenery === 'ice') {
    ctx.fillStyle = 'rgba(230,246,255,0.92)';
    for (let i = 0; i < 6; i++) {
      const x = 400 + i * 155, wdt = 120 + (i % 3) * 40;
      ctx.beginPath(); ctx.moveTo(x, SURFACE + 4); ctx.lineTo(x + wdt * 0.4, SURFACE - 34 - (i % 2) * 22); ctx.lineTo(x + wdt, SURFACE + 4);
      ctx.lineTo(x + wdt * 0.6, SURFACE + 66 + (i % 3) * 26); ctx.lineTo(x + wdt * 0.25, SURFACE + 50); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(190,228,248,0.55)';
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(380 + i * 105, BED - 6 - (i % 3) * 14, 44, 15, 0, 0, 7); ctx.fill(); }
    if (G.save.phase >= 2) {
      for (let b = 0; b < 3; b++) {
        ctx.strokeStyle = ['rgba(90,255,180,0.35)', 'rgba(120,200,255,0.28)', 'rgba(220,140,255,0.22)'][b];
        ctx.lineWidth = 16 - b * 4; ctx.beginPath();
        for (let x = 300; x <= W; x += 40) { const y = 56 + b * 26 + Math.sin(x * 0.006 + t * 0.5 + b) * 22; x === 300 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
        ctx.stroke();
      }
    }
  } else if (spot.scenery === 'ember') {
    for (let i = 0; i < 9; i++) {
    const x = 352 + i * 108 + ((i * 17) % 13), hgt = 132 + ((i * 67) % 196), wdt = 36 + ((i * 29) % 36);
    const lean = ((i * 13) % 19) - 9, top = BED - hgt, notch = 8 + ((i * 11) % 18);
    ctx.fillStyle = i % 2 ? 'rgba(34,26,30,0.93)' : 'rgba(26,21,26,0.94)'; ctx.beginPath(); ctx.moveTo(x - 4, BED + 16);
    ctx.lineTo(x + lean + wdt * 0.16, top + notch); ctx.lineTo(x + lean + wdt * 0.44, top);
    ctx.lineTo(x + lean + wdt * 0.68, top + notch * 0.72); ctx.lineTo(x + lean + wdt * 0.92, top + 4);
    ctx.lineTo(x + wdt + 5, BED + 16); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,158,96,0.20)';
    ctx.beginPath(); ctx.moveTo(x + lean + wdt * 0.44, top); ctx.lineTo(x + lean + wdt * 0.68, top + notch * 0.72);
    ctx.lineTo(x + wdt * 0.72, BED + 16); ctx.lineTo(x + wdt * 0.38, BED + 16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,176,110,0.42)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + lean + wdt * 0.44, top + 3); ctx.lineTo(x + wdt * 0.40, BED - 8); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.34)'; ctx.lineWidth = 2;
    for (let k = 1; k <= 2; k++) { const yy = top + hgt * k / 3;
    ctx.beginPath(); ctx.moveTo(x + 4, yy); ctx.lineTo(x + wdt - 5, yy + ((i + k) % 3 - 1) * 5); ctx.stroke(); }
    } for (const fx of [468, 676]) {
    const fall = (inset, topY, botY) => {
    ctx.beginPath(); ctx.moveTo(fx + inset, topY + 26); ctx.quadraticCurveTo(fx + inset, topY, fx + 22, topY);
    ctx.quadraticCurveTo(fx + 44 - inset, topY, fx + 44 - inset, topY + 26);
    ctx.bezierCurveTo(fx + 40 - inset, SURFACE + 40, fx + 47 - inset, SURFACE + 96, fx + 38 - inset, botY - 18);
    ctx.quadraticCurveTo(fx + 34 - inset, botY, fx + 22, botY);
    ctx.quadraticCurveTo(fx + 10 + inset, botY, fx + 6 + inset, botY - 18);
    ctx.bezierCurveTo(fx - 3 + inset, SURFACE + 96, fx + 4 + inset, SURFACE + 40, fx + inset, topY + 26); ctx.closePath();
    }; const fg = ctx.createLinearGradient(fx, 0, fx + 44, 0);
    fg.addColorStop(0, 'rgba(255,232,204,0)'); fg.addColorStop(0.30, 'rgba(255,240,218,0.40)');
    fg.addColorStop(0.52, 'rgba(255,246,228,0.64)'); fg.addColorStop(1, 'rgba(255,232,204,0)'); fall(0, SURFACE - 132, SURFACE + 150); ctx.fillStyle = fg; ctx.fill();
    fall(13, SURFACE - 124, SURFACE + 138); ctx.fillStyle = 'rgba(255,253,246,0.18)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,250,238,0.45)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; for (let k = 0; k < 6; k++) {
    const lx = fx + 5 + k * 7, off = G.reduced ? 0 : ((t * 150 + k * 47) % 230);
    ctx.beginPath(); ctx.moveTo(lx, SURFACE - 108 + off); ctx.lineTo(lx, SURFACE - 66 + off); ctx.stroke();
    } ctx.fillStyle = 'rgba(255,248,234,0.95)';
    for (let k = 0; k < 9; k++) { const bx = fx + 22 + Math.sin(t * 3 + k * 2.1) * 34;
    ctx.beginPath(); ctx.ellipse(bx, SURFACE + 5 + (k % 3) * 6, 19 - k * 1.2, 5.5, 0, 0, 7); ctx.fill(); }
    }
    for (let i = 0; i < 16; i++) {
      const x = 400 + ((i * 173) % 820), rise = G.reduced ? 0.5 : ((t * 0.14 + i * 0.37) % 1);
      const y = SURFACE + 66 - rise * 150, r = 18 + rise * 38;
      const sg = ctx.createRadialGradient(x, y, 2, x, y, r);
      sg.addColorStop(0, `rgba(255,240,228,${0.5 * (1 - rise)})`); sg.addColorStop(1, 'rgba(255,240,228,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x + Math.sin(t * 0.8 + i) * 12, y, r, 0, 7); ctx.fill();
    }
    for (let i = 0; i < 8; i++) {
      const x = 430 + i * 112;
      const vg = ctx.createRadialGradient(x, BED + 6, 2, x, BED + 6, 52);
      vg.addColorStop(0, `rgba(255,140,60,${0.55 + 0.25 * Math.sin(t * 2.6 + i * 1.8)})`); vg.addColorStop(1, 'rgba(255,110,40,0)');
      ctx.fillStyle = vg; ctx.beginPath(); ctx.arc(x, BED + 6, 52, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffb37c';
      for (let k = 0; k < 3; k++) { const up = G.reduced ? 30 : ((t * 36 + i * 61 + k * 83) % 150);
        ctx.globalAlpha = 0.85 * (1 - up / 150);
        ctx.beginPath(); ctx.arc(x + Math.sin(t * 2 + k + i) * 9, BED - up, 2.2, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
  } else if (spot.scenery === 'moonbay') {
    const mx = 1010, my = 104;
    const mg = ctx.createRadialGradient(mx, my, 10, mx, my, 190);
    mg.addColorStop(0, 'rgba(255,246,216,0.85)'); mg.addColorStop(1, 'rgba(255,246,216,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 190, 0, 7); ctx.fill();
    ctx.fillStyle = '#f6efdc'; ctx.beginPath(); ctx.arc(mx, my, 74, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(214,202,172,0.55)';
    [[-26, -18, 13], [18, 24, 10], [30, -30, 8], [-8, 38, 7]].forEach(([dx, dy, r]) => {
      ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 7); ctx.fill(); });
    ctx.strokeStyle = 'rgba(180,166,132,0.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(mx - 74, my); ctx.lineTo(mx + 74, my);
    ctx.moveTo(mx, my - 74); ctx.lineTo(mx, my + 74); ctx.stroke();
    for (let k = 0; k < 9; k++) {
      const ry = SURFACE + 16 + k * 30, rw = 46 + k * 13 + Math.sin(t * 1.9 + k * 1.6) * 12;
      ctx.fillStyle = `rgba(240,246,255,${0.30 - k * 0.026})`;
      ctx.beginPath(); ctx.ellipse(mx + Math.sin(t * 1.4 + k * 2.2) * 9, ry, rw, 4.6, 0, 0, 7); ctx.fill();
    }
    for (let i = 0; i < 6; i++) {
      const bx = 420 + i * 138 + (G.reduced ? 0 : Math.sin(t * 0.35 + i * 1.9) * 16);
      const by = SURFACE + 2 + Math.sin(t * 1.7 + i * 2.4) * 2.4, sc = 0.8 + (i % 3) * 0.22;
      ctx.save(); ctx.translate(bx, by); ctx.scale(sc, sc); ctx.rotate(Math.sin(t * 1.3 + i) * 0.05);
      ctx.fillStyle = 'rgba(20,36,56,0.35)'; ctx.beginPath(); ctx.ellipse(0, 12, 30, 4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#f4efe2';
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.lineTo(16, 11); ctx.lineTo(-16, 11); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e2d9c4';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.lineTo(19, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.lineTo(-15, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(120,110,88,0.7)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.moveTo(0, -26); ctx.lineTo(0, 11); ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(226,234,246,0.5)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const x = 360 + i * 56, sway = Math.sin(t * 0.8 + i * 1.3) * 8, tall = 74 + (i % 4) * 26;
      ctx.beginPath(); ctx.moveTo(x, BED + 8); ctx.quadraticCurveTo(x + sway * 0.4, BED - tall * 0.6, x + sway, BED - tall); ctx.stroke();
    }
  } else {
    ctx.fillStyle = spot.near;
    for (let i = 0; i < 7; i++) {
      const x = 340 + i * 140, hgt = 90 + (i % 4) * 52;
      ctx.beginPath(); ctx.moveTo(x, BED + 20); ctx.lineTo(x + 26, BED - hgt * 0.55); ctx.lineTo(x + 58, BED - hgt); ctx.lineTo(x + 96, BED - hgt * 0.4); ctx.lineTo(x + 124, BED + 20); ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 46; i++) {
      const x = 330 + ((i * 197) % 920), y = 250 + ((i * 131) % 380) + Math.sin(t + i) * 6;
      ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * 1.4 + i * 1.3));
      ctx.fillStyle = i % 3 ? '#7ae8ff' : '#ffd97a';
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(240,120,90,0.8)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const x = 430 + i * 105; ctx.beginPath(); ctx.moveTo(x, BED); ctx.quadraticCurveTo(x + 8, BED - 34, x + Math.sin(t * 2 + i) * 10, BED - 52); ctx.stroke(); }
  }
  ctx.restore();
}

function boat(ctx, G) {
  const t = G.time;
  const surgePull = G.mode === 'duel' && G.duel.state === 'surge' ? 1 : G.mode === 'duel' && G.duel.state === 'warn' ? 0.45 : 0;
  const land = G.landT > 0 ? Math.sin(Math.min(1, G.landT) * Math.PI) : 0;
  const bob = G.reduced ? 0 : Math.sin(t * 1.6) * 3.5 + surgePull * 3 + land * 5;
  const tilt = G.reduced ? 0 : Math.sin(t * 1.6 + 0.6) * 0.02 + surgePull * 0.038 - land * 0.045;
  ctx.save(); ctx.translate(150, SURFACE + bob); ctx.rotate(tilt);
  ctx.globalAlpha = 0.18; ctx.fillStyle = '#0a2436';
  ctx.beginPath(); ctx.ellipse(0, 36, 108, 13, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  for (let k = 0; k < 5; k++) {
    const ry = 16 + k * 13, rw = 30 - k * 4 + Math.sin(t * 2.6 + k * 1.5) * 6;
    ctx.fillStyle = `rgba(255,190,100,${0.34 - k * 0.06})`;
    ctx.beginPath(); ctx.ellipse(112 + Math.sin(t * 2 + k) * 4, ry, Math.max(5, rw), 3.4, 0, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(-6, 30, 118 + Math.sin(t * 1.9) * 5, 8, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  const hull = ctx.createLinearGradient(0, -8, 0, 42);
  hull.addColorStop(0, '#9a683c'); hull.addColorStop(0.55, '#7a4e28'); hull.addColorStop(1, '#54341a');
  ctx.fillStyle = hull;
  ctx.beginPath(); ctx.moveTo(-108, -8); ctx.lineTo(112, -8); ctx.lineTo(84, 30);
  ctx.quadraticCurveTo(0, 46, -80, 30); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = 'rgba(46,26,10,0.55)'; ctx.lineWidth = 2;
  [4, 16, 27].forEach(y => { ctx.beginPath(); ctx.moveTo(-104, y); ctx.quadraticCurveTo(0, y + 9, 104, y - 2); ctx.stroke(); });
  ctx.fillStyle = 'rgba(255,220,170,0.20)'; ctx.fillRect(-108, -8, 220, 7);
  for (let i = 0; i < 7; i++) { ctx.fillStyle = 'rgba(46,26,10,0.5)'; ctx.beginPath(); ctx.arc(-84 + i * 30, 0, 2.2, 0, 7); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#b07f45'; ctx.beginPath(); ctx.roundRect(-114, -15, 232, 10, 5); ctx.fill();
  ctx.fillStyle = '#8a5f30'; ctx.fillRect(-114, -7, 232, 3);
  ctx.fillStyle = '#6a4423';
  ctx.beginPath(); ctx.moveTo(104, -14); ctx.lineTo(118, -30); ctx.lineTo(122, -14); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-112, -14); ctx.lineTo(-120, -26); ctx.lineTo(-104, -14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a5226'; ctx.fillRect(-38, -16, 62, 7);
  ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(112, -26); ctx.lineTo(112, -54); ctx.lineTo(126, -54); ctx.stroke();
  const lg = ctx.createRadialGradient(126, -42, 2, 126, -42, 56);
  lg.addColorStop(0, 'rgba(255,205,110,0.95)'); lg.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(126, -42, 56, 0, 7); ctx.fill();
  ctx.fillStyle = '#8a5f16'; ctx.beginPath(); ctx.roundRect(117, -54, 18, 5, 2); ctx.fill();
  ctx.fillStyle = '#f2b64a'; ctx.beginPath(); ctx.roundRect(118, -50, 16, 21, 5); ctx.fill();
  ctx.fillStyle = '#fff0c0'; ctx.beginPath(); ctx.roundRect(122, -46, 8, 13, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(120,76,20,0.8)'; ctx.lineWidth = 1.6; ctx.strokeRect(118, -50, 16, 21);
  ctx.save(); ctx.translate(-78, -13); ctx.scale(1 + land * 0.10, 1 - land * 0.16); ctx.translate(78, 13);
  ctx.fillStyle = '#6a4a28'; ctx.fillRect(-100, -38, 44, 25);
  ctx.fillStyle = '#7d5830'; ctx.fillRect(-100, -38, 44, 6);
  ctx.strokeStyle = '#46300f'; ctx.lineWidth = 2; ctx.strokeRect(-100, -38, 44, 25);
  [-88, -76, -64].forEach(x => { ctx.beginPath(); ctx.moveTo(x, -38); ctx.lineTo(x, -13); ctx.stroke(); });
  if (G.save.ledger.length) drawFish(ctx, SPECIES[G.save.ledger[G.save.ledger.length - 1].sp], -78, -42, 0.55, 1, t, 1, { wiggle: 0.4 + land });
  ctx.restore();

  const crank = G.mode === 'duel' && G.holding && !G.reduced ? t * 11 : 0.6;
  const lean = G.mode === 'duel'
    ? -(0.03 + G.duel.tension / 620 + (G.duel.state === 'surge' ? 0.11 : G.duel.state === 'warn' ? 0.05 : 0)) + (G.holding && !G.reduced ? Math.sin(crank) * 0.022 : 0)
    : G.mode === 'bite' ? -0.08 : G.mode === 'cast' ? 0.10 : 0.04;
  ctx.save(); ctx.translate(-8, -14); ctx.rotate(lean);
  ctx.lineCap = 'round';
  for (const [dx, col] of [[-7, '#1c2a38'], [3, '#27394c']]) {
    ctx.strokeStyle = col; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(dx, -2); ctx.lineTo(dx + 24, 0); ctx.stroke();
    ctx.lineWidth = 8.5;
    ctx.beginPath(); ctx.moveTo(dx + 24, 0); ctx.lineTo(dx + 27, 17); ctx.stroke();
    ctx.fillStyle = '#3a2a18';
    ctx.beginPath(); ctx.roundRect(dx + 20, 15, 17, 7, 3); ctx.fill();
  }
  const coat = ctx.createLinearGradient(-14, 0, 16, 0);
  coat.addColorStop(0, '#22364a'); coat.addColorStop(0.6, '#33506c'); coat.addColorStop(1, '#27425c');
  ctx.fillStyle = coat;
  ctx.beginPath(); ctx.moveTo(-13, 2); ctx.quadraticCurveTo(-15, -26, -6, -40);
  ctx.quadraticCurveTo(4, -47, 12, -40); ctx.quadraticCurveTo(17, -22, 14, 2);
  ctx.quadraticCurveTo(0, 7, -13, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#16222f'; ctx.fillRect(-13, -8, 27, 6);
  ctx.fillStyle = '#f2c44a'; ctx.fillRect(2, -8, 6, 6);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-9, -38); ctx.quadraticCurveTo(-12, -20, -10, -2); ctx.stroke();
  const scarfWave = G.reduced ? 0 : Math.sin(t * 2.8) * 3;
  ctx.fillStyle = '#e8c84a';
  ctx.beginPath(); ctx.moveTo(-8, -42); ctx.quadraticCurveTo(-30, -40 + scarfWave, -40, -28 + scarfWave * 1.6);
  ctx.quadraticCurveTo(-26, -30 + scarfWave, -6, -34); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-8, -46, 22, 9, 4); ctx.fill();
  ctx.fillStyle = '#c9a52e'; ctx.fillRect(-8, -40, 22, 3);
  ctx.fillStyle = '#eebd94'; ctx.beginPath(); ctx.arc(4, -56, 12, 0, 7); ctx.fill();
  ctx.fillStyle = '#dfa878'; ctx.beginPath(); ctx.arc(15, -54, 3.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -55, 3.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a3a20'; ctx.beginPath(); ctx.arc(1, -60, 11.5, Math.PI * 0.95, Math.PI * 1.75); ctx.lineTo(1, -60); ctx.fill();
  ctx.fillStyle = '#22303e'; ctx.beginPath(); ctx.arc(10, -57, 1.9, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,40,0.7)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(9, -49, 4.5, 0.3, 1.7); ctx.stroke();
  ctx.fillStyle = '#c4532e';
  ctx.beginPath(); ctx.ellipse(4, -65, 19, 5.5, -0.06, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-7, -65); ctx.quadraticCurveTo(-6, -79, 4, -79);
  ctx.quadraticCurveTo(15, -79, 15, -65); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8f3a1e'; ctx.fillRect(-7, -69, 22, 4.5);
  ctx.fillStyle = 'rgba(255,210,180,0.5)'; ctx.beginPath(); ctx.ellipse(0, -76, 7, 2.6, -0.2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#22364a'; ctx.lineWidth = 8.5;
  ctx.beginPath(); ctx.moveTo(6, -34); ctx.quadraticCurveTo(20, -26, 30, -16); ctx.stroke();
  const hx = 38 + Math.cos(crank) * (G.mode === 'duel' && G.holding ? 7 : 0), hy = -24 + Math.sin(crank) * (G.mode === 'duel' && G.holding ? 7 : 0);
  ctx.strokeStyle = '#33506c'; ctx.lineWidth = 9.5;
  ctx.beginPath(); ctx.moveTo(9, -36); ctx.quadraticCurveTo(26, -34, hx, hy); ctx.stroke();
  ctx.fillStyle = '#eebd94';
  ctx.beginPath(); ctx.arc(31, -15, 4.6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + 1, hy + 1, 4.8, 0, 7); ctx.fill();
  ctx.restore();
  ctx.restore();
  const load = G.mode === 'duel'
    ? Math.min(1.15, G.duel.tension / 100 + (G.duel.state === 'surge' ? 0.22 : G.duel.state === 'warn' ? 0.10 : 0))
    : G.mode === 'bite' ? 0.55 : G.mode === 'lure' ? 0.16 : 0.06;
  const pullX = G.hooked ? Math.max(-1, Math.min(1, (G.hooked.x - 272) / 600)) : 0.4;
  const pullY = G.hooked ? Math.max(0, Math.min(1, (G.hooked.y - SURFACE) / 420)) : 0.2;
  const tremble = G.mode === 'duel' && G.duel.tension > 72 && !G.reduced ? Math.sin(t * 46) * 1.6 : 0;
  const butt = { x: 176, y: SURFACE - 34 + bob };
  const tip = { x: ROD_TIP.x + load * (26 + pullX * 22), y: ROD_TIP.y + load * (44 + pullY * 30) + tremble };
  const ctrl = { x: 226 + load * 6, y: 134 - load * 36 + bob * 0.4 };
  const rodPt = (u) => ({ x: (1-u)*(1-u)*butt.x + 2*(1-u)*u*ctrl.x + u*u*tip.x,
                          y: (1-u)*(1-u)*butt.y + 2*(1-u)*u*ctrl.y + u*u*tip.y });
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const a = rodPt(i / 14), b = rodPt((i + 1) / 14);
    ctx.strokeStyle = i < 5 ? '#4a3016' : '#6a4423';
    ctx.lineWidth = 6.2 - (i / 14) * 4.4;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,225,180,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); for (let i = 0; i <= 14; i++) { const q = rodPt(i / 14); i ? ctx.lineTo(q.x, q.y - 1.6) : ctx.moveTo(q.x, q.y - 1.6); } ctx.stroke();
  for (const u of [0.38, 0.58, 0.76, 0.90, 1]) {
    const q = rodPt(u);
    ctx.strokeStyle = 'rgba(200,212,224,0.75)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(q.x, q.y + 3.2, u === 1 ? 3 : 2.3, 0, 7); ctx.stroke();
  }
  ctx.strokeStyle = '#c9a06a'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(168, SURFACE - 28 + bob); ctx.lineTo(190, SURFACE - 40 + bob); ctx.stroke();
  ctx.fillStyle = '#8a94a4'; ctx.beginPath(); ctx.arc(186, SURFACE - 30 + bob, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a5566'; ctx.beginPath(); ctx.arc(186, SURFACE - 30 + bob, 3.2, 0, 7); ctx.fill();
  { const kx = 186 + Math.cos(crank) * 11, ky = SURFACE - 30 + bob + Math.sin(crank) * 11;
    ctx.strokeStyle = '#c8d4e2'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(186, SURFACE - 30 + bob); ctx.lineTo(kx, ky); ctx.stroke();
    ctx.fillStyle = '#f2c44a'; ctx.beginPath(); ctx.arc(kx, ky, 3.6, 0, 7); ctx.fill(); }
  return { tipX: tip.x, tipY: tip.y + 3 };
}

function bellLure(ctx, x, y, t, glow = 1) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, 44 * glow);
  g.addColorStop(0, 'rgba(255,220,130,0.85)'); g.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 44 * glow, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2.7) * 0.34);
  const bg = ctx.createLinearGradient(-9, 0, 9, 0);
  bg.addColorStop(0, '#b8862a'); bg.addColorStop(0.45, '#ffd97a'); bg.addColorStop(1, '#a8741e');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.moveTo(-10, 9); ctx.quadraticCurveTo(-10, -10, 0, -13); ctx.quadraticCurveTo(10, -10, 10, 9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5f16'; ctx.fillRect(-11, 8, 22, 4);
  ctx.fillStyle = '#ffeeb0'; ctx.beginPath(); ctx.arc(Math.sin(t * 2.7 - 0.7) * 4.5, 15, 3.6, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8a5f16'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, -15, 4, 0, 7); ctx.stroke();
  ctx.restore();
}

function foreground(ctx, G) {
if (!['lure', 'duel', 'bite'].includes(G.mode)) return; const t = G.reduced ? 0 : G.time, night = G.save.phase === 3;
ctx.save(); ctx.lineCap = 'round'; for (const side of [0, 1]) {
const bx = side ? W : 0, dir = side ? -1 : 1; ctx.fillStyle = 'rgba(4,18,30,0.50)'; ctx.beginPath(); ctx.moveTo(bx, H);
ctx.quadraticCurveTo(bx + dir * 26, H - 142, bx + dir * 96, H - 108);
ctx.quadraticCurveTo(bx + dir * 168, H - 70, bx + dir * 214, H - 30);
ctx.lineTo(bx + dir * 226, H); ctx.closePath(); ctx.fill(); for (let i = 0; i < 6; i++) {
const x = bx + dir * (14 + i * 27), tall = 152 - i * 14 + (i % 2) * 22;
const sway = Math.sin(t * 0.75 + i * 1.4 + side * 2) * (9 - i);
ctx.strokeStyle = `rgba(5,26,34,${0.60 - i * 0.06})`; ctx.lineWidth = 15 - i * 1.7; ctx.beginPath(); ctx.moveTo(x, H + 6);
ctx.quadraticCurveTo(x + dir * sway * 0.4, H - tall * 0.58, x + dir * (sway + 8), H - tall); ctx.stroke();
ctx.fillStyle = 'rgba(8,38,44,0.34)';
ctx.beginPath(); ctx.ellipse(x + dir * (sway + 14), H - tall * 0.68, 17 - i, 6.5, dir * 0.55, 0, 7); ctx.fill();
}
} for (let i = 0; i < 4; i++) {
const y = BED - 30 + i * 12;
ctx.strokeStyle = night ? `rgba(170,205,255,${0.13 - i * 0.024})` : `rgba(255,236,190,${0.15 - i * 0.028})`;
ctx.lineWidth = 3.4 - i * 0.5; ctx.beginPath(); for (let x = 210; x <= W - 210; x += 42) {
const yy = y + Math.sin(x * 0.018 + t * 1.15 + i * 1.8) * 4.5; x === 210 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
} ctx.stroke();
} for (let i = 0; i < 18; i++) {
const x = 36 + ((i * 239 + t * (5 + i % 4)) % (W - 72));
const y = 258 + ((i * 149) % 392) + Math.sin(t * 0.65 + i * 1.9) * 9; const r = 3.2 + (i % 4) * 1.5;
ctx.fillStyle = 'rgba(235,250,255,0.07)'; ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, 7); ctx.fill();
ctx.fillStyle = 'rgba(235,250,255,0.16)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
} ctx.restore();
}
export function render(ctx, G) {
  G.buttons = [];
  ctx.clearRect(0, 0, W, H);
  scenery(ctx, G);
  for (const f of G.fish) {
    if (f.state === 'hooked' || f.state === 'landed') continue;
    const swimSpeed = Math.hypot(f.vx || f.dir * f.speed, f.vy || 0);
    const steerTilt = f.state === 'approach' && G.mode === 'lure'
      ? Math.max(-0.4, Math.min(0.4, Math.atan2(G.lure.y - f.y, Math.abs(G.lure.x - f.x)) * 0.55)) : 0;
    drawFish(ctx, SPECIES[f.sp], f.x, f.y, f.scale, f.dir, G.time, f.reveal,
      { phase: f.phase, speed: swimSpeed, tilt: (f.bank || 0) + steerTilt, wiggle: G.reduced ? 0.15 : 1 });
    if (f.reactT > 0 && f.reveal > 0.35) {
      const b = BEHAVIOR[SPECIES[f.sp].behavior];
      const bx = f.x, by = f.y - SPECIES[f.sp].size * f.scale * 0.34 - 20;
      ctx.globalAlpha = Math.min(1, f.reactT);
      ctx.fillStyle = 'rgba(8,24,38,0.8)'; ctx.beginPath(); ctx.arc(bx, by, 15, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      icon(ctx, b.icon, bx, by, 19, { heart: '#ff8ab0', eye: '#a8e8ff', bolt: '#ffd94a', moon: '#c4c8ff' }[b.icon]);
      ctx.globalAlpha = 1;
    }
    if (f.reveal > 0.75 && f.state !== 'flee') {
      const sp = SPECIES[f.sp];
      namePill(ctx, sp.name, f.x, f.y + sp.size * f.scale * 0.34 + 18, 14,
        sp.rarity === 'legendary' ? '#ffd94a' : null);
    }
  }
  for (const r of G.rings) {
    const a = Math.max(0, 1 - r.r / r.max);
    ctx.strokeStyle = `rgba(255,210,110,${0.28 * a})`; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke();
    ctx.strokeStyle = `rgba(255,236,180,${0.95 * a})`; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke();
    ctx.strokeStyle = `rgba(170,235,255,${0.65 * a})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r * 0.82, 0, 7); ctx.stroke();
    ctx.strokeStyle = `rgba(255,236,180,${0.85 * a})`; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (let i = 0; i < 24; i++) {
      const ang = i / 24 * Math.PI * 2 + r.r * 0.004, long = i % 6 === 0;
      ctx.beginPath();
      ctx.moveTo(r.x + Math.cos(ang) * (r.r - (long ? 13 : 7)), r.y + Math.sin(ang) * (r.r - (long ? 13 : 7)));
      ctx.lineTo(r.x + Math.cos(ang) * (r.r + 2), r.y + Math.sin(ang) * (r.r + 2));
      ctx.stroke();
    }
  }
  const tip = boat(ctx, G);
  const target = G.mode === 'duel' || G.mode === 'bite' ? G.hooked : (G.mode === 'lure' || G.mode === 'cast' ? G.lure : null);
  if (G.mode === 'aim') {
    const p = G.aimPoint;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.setLineDash([3, 9]); ctx.lineWidth = 2.5; ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const u = i / 20, x = tip.tipX + (p.x - tip.tipX) * u, y = tip.tipY + (SURFACE - tip.tipY) * u - Math.sin(u * Math.PI) * 90;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,230,160,0.9)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, SURFACE, 16 + Math.sin(G.time * 4) * 3, 0, 7); ctx.stroke();
    bellLure(ctx, tip.tipX + 6, tip.tipY + 26 + Math.sin(G.time * 2) * 3, G.time, 0.7);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tip.tipX, tip.tipY); ctx.lineTo(tip.tipX + 6, tip.tipY + 12); ctx.stroke();
  } else if (target) {
    const sag = G.mode === 'bite' ? 1 : G.mode === 'duel'
      ? (G.duel.tension < 30 ? 36 : G.duel.tension < 55 ? 16 : 3)
      : Math.max(18, Math.hypot(target.x - tip.tipX, target.y - tip.tipY) * 0.16);
    const mx = (tip.tipX + target.x) / 2, my = (tip.tipY + target.y) / 2 + sag;
    const danger = G.mode === 'duel' && G.duel.tension > 78;
    ctx.strokeStyle = danger ? '#ff5a4a' : 'rgba(255,255,255,0.9)';
    ctx.lineWidth = danger || G.mode === 'bite' ? 3.2 : 2;
    if (danger) ctx.setLineDash([10, 6]);
    const hot = G.mode === 'duel' && G.duel.tension > 72 && !G.reduced;
    ctx.beginPath();
    if (hot) {
      const amp = (G.duel.tension - 72) / 28 * 4.2;
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;
        const qx = (1-u)*(1-u)*tip.tipX + 2*(1-u)*u*mx + u*u*target.x;
        const qy = (1-u)*(1-u)*tip.tipY + 2*(1-u)*u*my + u*u*target.y;
        const vib = Math.sin(u * 34 - G.time * 52) * amp * Math.sin(u * Math.PI);
        i ? ctx.lineTo(qx, qy + vib) : ctx.moveTo(qx, qy);
      }
    } else { ctx.moveTo(tip.tipX, tip.tipY); ctx.quadraticCurveTo(mx, my, target.x, target.y); }
    ctx.stroke();
    ctx.setLineDash([]);
    if (target.y > SURFACE + 8) {
      let entryX = target.x;
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const qy = (1-u)*(1-u)*tip.tipY + 2*(1-u)*u*my + u*u*target.y;
        if (qy >= SURFACE) { entryX = (1-u)*(1-u)*tip.tipX + 2*(1-u)*u*mx + u*u*target.x; break; }
      }
      for (let k = 0; k < 3; k++) {
        const ph = G.reduced ? 0.5 : ((G.time * 0.9 + k / 3) % 1);
        ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - ph)})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(entryX, SURFACE + 2, 8 + ph * 42, 2.6 + ph * 8, 0, 0, 7); ctx.stroke();
      }
    }
    if (G.mode === 'lure' || G.mode === 'cast') {
      bellLure(ctx, G.lure.x, G.lure.y, G.time, G.ringCooldown <= 0 ? 1.15 : 0.8);
      if (G.ringCooldown <= 0) text(ctx, 'RING', G.lure.x, G.lure.y - 34, 13, '#ffe9a8', 'center', 800);
    } else if (G.hookedFish) {
      const f = G.hookedFish, sp = SPECIES[f.sp];
      const thrash = G.mode === 'duel' && G.duel.state === 'surge' ? 2.2 : 1;
      drawFish(ctx, sp, G.hooked.x, G.hooked.y, f.scale * 1.27, -1, G.time, 1,
        { phase: f.phase, wiggle: G.reduced ? 0.2 : thrash, beat: thrash > 1 ? 13 : 8, tilt: Math.sin(G.time * 7) * (G.reduced ? 0.05 : 0.15) * thrash });
      bellLure(ctx, G.hooked.x - sp.size * f.scale * 0.66, G.hooked.y + 6 + (G.mode === 'bite' ? Math.min(16, G.biteT * 34) : 0), G.time, 0.8);
      if (G.mode === 'duel') {
        const fr = sp.size * f.scale * 0.70, surge = G.duel.state !== 'calm';
        ctx.strokeStyle = surge ? 'rgba(255,150,110,0.85)' : 'rgba(190,235,255,0.6)';
        ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const a0 = G.time * (surge ? 3.4 : 1.8) + i * 2.1;
          ctx.beginPath(); ctx.arc(G.hooked.x, G.hooked.y, fr + i * 13, a0, a0 + 0.85); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(225,248,255,0.9)';
        for (let i = 0; i < 14; i++) {
          const ang = i / 14 * Math.PI * 2 + Math.sin(G.time * 5 + i) * 0.2;
          const rr = fr * (0.72 + 0.30 * Math.abs(Math.sin(G.time * 4.2 + i * 1.7)));
          ctx.beginPath(); ctx.arc(G.hooked.x + Math.cos(ang) * rr, G.hooked.y + Math.sin(ang) * rr * 0.72,
            1.8 + (i % 3), 0, 7); ctx.fill();
        }
        const nameY = G.hooked.y - sp.size * f.scale * 0.50 - 26;
        namePill(ctx, sp.name, G.hooked.x, nameY, 17, sp.rarity === 'legendary' ? '#ffd94a' : null);
        if (sp.rarity === 'legendary') {
          ctx.font = `800 12px ${FONT}`;
          const tw = ctx.measureText('LEGENDARY').width + 34;
          const tx = Math.max(8, Math.min(W - tw - 8, G.hooked.x - tw / 2));
          ctx.beginPath(); ctx.roundRect(tx, nameY - 42, tw, 24, 12);
          ctx.fillStyle = 'rgba(146,96,20,0.96)'; ctx.fill();
          ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 1.6; ctx.stroke();
          icon(ctx, 'star', tx + 16, nameY - 30, 15, '#ffeeb0');
          text(ctx, 'LEGENDARY', tx + tw / 2 + 8, nameY - 29, 12, '#fff3c8', 'center', 800);
        }
      }
    }
  }
  for (const r of G.ripples || []) { const u = r.t / 1.1;
    ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - u)})`; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(r.x, SURFACE + 2, (10 + u * 74) * r.big, (3 + u * 13) * r.big, 0, 0, 7); ctx.stroke(); }
  if (G.mode === 'caught' && G.leap && G.landT > 0) { const u = 1 - G.landT;
    drawFish(ctx, SPECIES[G.leap.sp], G.leap.x + (72 - G.leap.x) * u, G.leap.y + (SURFACE - 46 - G.leap.y) * u - Math.sin(u * Math.PI) * 150,
      G.leap.scale, -1, G.time, 1, { wiggle: 1.6, tilt: -0.5 + u * 0.9 }); }
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  foreground(ctx, G);
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,10,20,0.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  hud(ctx, G);
  if (G.mode === 'bite') biteBanner(ctx, G);
  if (G.mode === 'duel') tensionMeter(ctx, G);
  if (G.flash) { ctx.globalAlpha = Math.max(0, G.flash.a); ctx.fillStyle = G.flash.color; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (G.panel) drawPanel(ctx, G);
  if (G.toast) {
    ctx.font = `700 19px ${FONT}`;
    const tw = Math.min(W - 32, Math.max(500, ctx.measureText(G.toast.text).width + 48));
    const ty = (G.panel || G.mode === 'duel' || G.mode === 'bite') ? 70 : H - 118;
    chip(ctx, W / 2 - tw / 2, ty, tw, 44, 'rgba(8,24,38,0.94)');
    text(ctx, G.toast.text, W / 2, ty + 23, 19, '#ffe9a8', 'center', 700);
  }
  if (G.mode === 'caught' && G.landT <= 0.45) catchCard(ctx, G);
  if (G.mode === 'title') titleScreen(ctx, G);
  if (G.paused) pauseScreen(ctx, G);
}

function button(ctx, G, x, y, w, h, action, label, opts = {}) {
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  chip(ctx, x, y, w, h, opts.fill || (hover ? 'rgba(28,64,92,0.92)' : 'rgba(8,24,38,0.78)'));
  if (G.focusAction === action && G.focusVisible) {
    ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 14); ctx.stroke();
  }
  if (opts.icon) icon(ctx, opts.icon, x + 20, y + h / 2, 20, opts.iconColor || '#ffd97a');
  text(ctx, label, x + (opts.icon ? 38 : w / 2), y + h / 2 + 1, opts.size || 16, opts.color || '#fff', opts.icon ? 'left' : 'center', 700);
  G.buttons.push({ x, y, w, h, action });
}

function hud(ctx, G) {
  const spot = SPOTS[G.save.spot], phase = PHASES[G.save.phase];
  chip(ctx, 16, 14, 442, 52);
  icon(ctx, phase.icon, 44, 40, 26, '#ffd97a');
  text(ctx, spot.name, 66, 32, 20, '#fff', 'left', 800);
  text(ctx, `${phase.name}  ·  cast ${G.save.casts + 1}`, 66, 54, 14, '#bcd8ea', 'left', 600);
  {
    const cur = currentAt(G.save.spot, G.save.phase), fc = tideForecast(G.save.spot, G.save.phase);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(252, 22); ctx.lineTo(252, 58); ctx.stroke();
    text(ctx, `Current ${cur.arrow} ${cur.label}`, 264, 32, 15.5, '#a8e8ff', 'left', 800);
    text(ctx, `Next: ${fc.nextName}, current ${fc.trend}`, 264, 54, 13.5, '#bcd8ea', 'left', 600);
  }
  chip(ctx, W - 416, 14, 400, 52);
  icon(ctx, 'coin', W - 388, 40, 24, '#ffd94a');
  text(ctx, `${G.save.coins}`, W - 368, 41, 21, '#ffe9a8', 'left', 800);
  icon(ctx, 'fish', W - 268, 40, 24, '#a8e8ff');
  text(ctx, `${G.save.totalCaught} caught`, W - 248, 41, 17, '#fff', 'left', 700);
  icon(ctx, 'book', W - 118, 40, 22, '#c4f0c8');
  text(ctx, `${Object.keys(G.save.journal).length}/48`, W - 98, 41, 17, '#fff', 'left', 700);
  if (G.golden) {
    chip(ctx, W / 2 - 170, 14, 340, 52, 'rgba(92,58,6,0.88)');
    icon(ctx, 'clock', W / 2 - 140, 40, 24, '#ffd94a');
    text(ctx, `GOLDEN HOUR  ${Math.ceil(G.golden.t)}s   score ${G.golden.score}   x${G.golden.combo}`, W / 2 - 118, 41, 18, '#ffe9a8', 'left', 800);
  }
  const sw = 106, sx = 198;
  SPOTS.forEach((s, i) => {
    const x = sx + i * (sw + 5), y = H - 56, active = i === G.save.spot, locked = !G.save.unlocked[i];
    button(ctx, G, x, y, sw, 42, `spot:${i}`, '', { fill: active ? 'rgba(146,96,20,0.94)' : undefined });
    text(ctx, s.short, x + sw / 2, y + 14, 14, locked ? '#c4d8e6' : '#fff', 'center', 800);
    if (locked) {
      icon(ctx, 'lock', x + sw / 2 - 26, y + 31, 13, '#c4d8e6');
      icon(ctx, 'coin', x + sw / 2 - 8, y + 31, 13, '#ffd94a');
      text(ctx, `${s.unlock}`, x + sw / 2 + 2, y + 32, 12.5, '#ffe9a8', 'left', 800);
    } else text(ctx, `key ${i + 1}`, x + sw / 2, y + 32, 11, 'rgba(255,255,255,0.6)', 'center', 700);
  });
  { const nm = (k) => (GEAR.find(g => g.id === G.save.equipped[k]) || {}).name || '-';
    chip(ctx, 14, H - 122, 332, 62, 'rgba(6,20,34,0.72)');
    icon(ctx, 'bolt', 34, H - 90, 18, '#ffd94a');
    text(ctx, `Rod: ${nm('rod')}`, 48, H - 108, 13.5, '#ffe9a8', 'left', 800);
    text(ctx, `Bell: ${nm('bell')}`, 48, H - 90, 13.5, '#a8e8ff', 'left', 800);
    text(ctx, `Bait: ${nm('bait')}`, 48, H - 72, 13.5, '#c4f0c8', 'left', 800); }
  chip(ctx, 14, H - 52, 168, 38, 'rgba(6,20,34,0.62)');
  icon(ctx, 'bell', 36, H - 33, 19, '#ffd94a');
  text(ctx, 'T I D E B E L L', 54, H - 32, 15, '#ffe9a8', 'left', 900);
  const rail = [['shop', 'bag', 'Shop'], ['journal', 'book', 'Journal'], ['orders', 'list', 'Orders'], ['medals', 'star', `Medals ${G.save.medals.length}/24`], ['ledger', 'coin', `Ledger ${G.save.ledger.length}`]];
  const railFill = 'rgba(8,24,38,0.58)';
  const focused = ['lure', 'duel', 'bite'].includes(G.mode) && !G.panel;
  ctx.save(); ctx.globalAlpha = focused ? 0.36 : 1;
  rail.forEach(([action, ic, label], i) => button(ctx, G, W - 142, 82 + i * 44, 128, 37, action, label, { icon: ic, size: 14.5, fill: railFill }));
  button(ctx, G, W - 142, 82 + 5 * 44, 128, 37, 'golden', G.golden ? 'End Golden' : 'Golden Hour', { icon: 'clock', size: 13.5, fill: 'rgba(92,58,6,0.82)' });
  ctx.restore();
  const hints = {
    aim: 'Move to aim · Click / Space to cast the bell',
    cast: 'The bell flies...',
    lure: 'Steer with mouse / arrows · Click / Space to RING the bell',
    bite: 'BITE! Press Space / Click NOW to hook!',
    duel: 'HOLD to reel · RELEASE when the fish surges',
    caught: G.landT > 0.45 ? 'Landed!' : 'Click / Space to keep fishing',
    title: '',
  };
  if (hints[G.mode] && !G.panel && !G.paused && !G.toast) {
    ctx.font = `700 17px ${FONT}`;
    const wdt = ctx.measureText(hints[G.mode]).width + 36;
    chip(ctx, W / 2 - wdt / 2, 76, wdt, 40);
    text(ctx, hints[G.mode], W / 2, 97, 17, '#eaf6ff', 'center', 700);
  }
  if (G.combo > 1 && !G.golden) {
    chip(ctx, 16, 228, 150, 40, 'rgba(92,58,6,0.88)');
    icon(ctx, 'bolt', 40, 248, 20, '#ffd94a');
    text(ctx, `Combo x${G.combo}`, 58, 249, 17, '#ffe9a8', 'left', 800);
  }
}

function biteBanner(ctx, G) {
  const s = G.reduced ? 1 : 1 + Math.sin(G.time * 18) * 0.06;
  ctx.save(); ctx.translate(W / 2, 150); ctx.scale(s, s);
  chip(ctx, -170, -42, 340, 84, 'rgba(160,32,24,0.94)');
  icon(ctx, 'bolt', -128, 0, 40, '#ffd94a');
  text(ctx, 'BITE!', 16, -12, 46, '#fff', 'center', 900);
  text(ctx, 'Space / Click to hook', 16, 26, 17, '#ffe9a8', 'center', 700);
  ctx.restore();
}

function tensionMeter(ctx, G) {
  const d = G.duel, x = W / 2 - 280, y = H - 142, w = 560, h = 30;
  chip(ctx, x - 20, y - 54, w + 40, 122, 'rgba(8,24,38,0.88)');
  text(ctx, 'LINE TENSION', x, y - 30, 15, '#bcd8ea', 'left', 800);
  const tiring = (d.fatigue || 0) > 0;
  if (tiring) {
    ctx.beginPath(); ctx.roundRect(x + 138, y - 44, 118, 28, 14);
    ctx.fillStyle = 'rgba(92,58,6,0.95)'; ctx.fill();
    ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 1.6; ctx.stroke();
    icon(ctx, 'clock', x + 160, y - 30, 18, '#ffd94a');
    text(ctx, 'TIRING', x + 210, y - 30, 15, '#ffe9a8', 'center', 900);
  }
  const feinting = d.feintT > 0 && d.state === 'calm';
  const stateLabel = feinting ? 'FEINT! Reel again!'
    : d.state === 'surge' ? (d.big ? 'BIG SURGE! RELEASE!' : 'SURGE! RELEASE!')
    : d.state === 'warn' ? (d.big ? 'BIG SURGE INCOMING...' : 'SURGE INCOMING...')
    : tiring ? 'TIRING - reel now!' : 'Reel in the green band';
  text(ctx, stateLabel, x + w, y - 30, 17, feinting ? '#a8e8ff' : d.state === 'calm' ? '#c4f0c8' : '#ffb0a0', 'right', 800);
  ctx.font = `800 17px ${FONT}`;
  const labelW = ctx.measureText(stateLabel).width;
  if (feinting) icon(ctx, 'eye', x + w - labelW - 20, y - 30, 20, '#a8e8ff');
  else if (d.state !== 'calm') {
    icon(ctx, 'bolt', x + w - labelW - 20, y - 30, 20, '#ffd94a');
    if (d.big) icon(ctx, 'bolt', x + w - labelW - 40, y - 30, 20, '#ffd94a');
  }
  const zones = [[0, 0.30, '#3a6a8a', 'SLACK'], [0.30, 0.72, '#1e7a44', 'GREEN'], [0.72, 0.92, '#a85a10', 'HOT'], [0.92, 1, '#d83a2e', 'SNAP']];
  for (const [a, b, c, label] of zones) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x + a * w, y, (b - a) * w - 3, h, 6); ctx.fill();
    text(ctx, label, x + (a + b) / 2 * w, y + h / 2 + 1, 13, 'rgba(255,255,255,0.95)', 'center', 800);
  }
  const nx = x + Math.min(1, d.tension / 100) * w;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#10202e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(nx, y - 10); ctx.lineTo(nx - 9, y - 24); ctx.lineTo(nx + 9, y - 24); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillRect(nx - 2.5, y - 4, 5, h + 8);
  text(ctx, 'FISH', x + 2, y + h + 24, 13, '#bcd8ea', 'left', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.roundRect(x + 54, y + h + 17, w - 134, 13, 6); ctx.fill();
  ctx.fillStyle = '#7ae8ff'; ctx.beginPath(); ctx.roundRect(x + 54, y + h + 17, (w - 134) * (1 - Math.min(1, d.dist)), 13, 6); ctx.fill();
  text(ctx, 'BOAT', x + w - 2, y + h + 24, 13, '#ffe9a8', 'right', 800);
}

function catchCard(ctx, G) {
  const c = G.lastCatch, sp = SPECIES[c.sp], x = W / 2 - 240, y = 150, w = 480, h = 330;
  ctx.fillStyle = 'rgba(4,14,24,0.45)'; ctx.fillRect(0, 0, W, H);
  chip(ctx, x, y, w, h, 'rgba(10,30,46,0.96)');
  ctx.strokeStyle = sp.rarity === 'legendary' ? '#ffd94a' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = sp.rarity === 'legendary' ? 3.5 : 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
  text(ctx, c.perfect ? 'PERFECT HOOK!' : 'CAUGHT!', W / 2, y + 38, 30, c.perfect ? '#ffd94a' : '#fff', 'center', 900);
  drawFish(ctx, sp, W / 2, y + 118, Math.min(2.1, 300 / sp.size), 1, G.time, 1, { wiggle: 0.7 });
  text(ctx, sp.name, W / 2, y + 196, 30, '#fff', 'center', 800);
  for (let i = 0; i < RARITY[sp.rarity].stars; i++) icon(ctx, 'star', W / 2 - (RARITY[sp.rarity].stars - 1) * 15 + i * 30, y + 228, 24, '#ffd94a');
  { const gr = GRADES.find(g => g.id === c.grade) || gradeOf(sp, c.kg);
    const label = gr.id === 'TROPHY' ? 'TROPHY GRADE' : `${gr.label} GRADE`;
    ctx.font = `800 15px ${FONT}`; const gw = ctx.measureText(label).width + 52;
    ctx.beginPath(); ctx.roundRect(W / 2 - gw / 2, y + 240, gw, 30, 15);
    ctx.fillStyle = gr.id === 'TROPHY' ? 'rgba(146,96,20,0.97)' : 'rgba(22,58,84,0.95)'; ctx.fill();
    ctx.strokeStyle = gr.id === 'TROPHY' ? '#ffd94a' : 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
    icon(ctx, gr.icon, W / 2 - gw / 2 + 20, y + 255, 18, '#ffd94a');
    text(ctx, label, W / 2 + 10, y + 256, 15, '#fff3c8', 'center', 800);
  }
  text(ctx, `${RARITY[sp.rarity].name}  ·  ${c.kg.toFixed(2)} kg  ·  ${SPOTS[sp.spot].name}`, W / 2, y + 286, 16, '#bcd8ea', 'center', 600);
  icon(ctx, 'coin', W / 2 - 58, y + 312, 22, '#ffd94a');
  text(ctx, `worth ${c.value} coins${c.isNew ? '   ·   NEW journal stamp!' : ''}`, W / 2 - 40, y + 313, 18, '#ffe9a8', 'left', 800);
  button(ctx, G, W / 2 - 110, y + h + 16, 220, 46, 'continue', 'Keep fishing', { icon: 'fish' });
}

function dailyChip(ctx, G, x, y, w) {
  const d = G.daily; if (!d) return;
  const done = G.save.daily.date === d.date;
  chip(ctx, x, y, w, 36, done ? 'rgba(22,58,40,0.92)' : 'rgba(92,58,6,0.88)');
  icon(ctx, done ? 'check' : 'bell', x + 24, y + 18, 19, '#ffd94a');
  text(ctx, `Daily Tide: catch a ${SPECIES[d.sp].name} - ${SPOTS[d.spot].short}, ${PHASES[d.phase].name} - +${d.bonus}c${done ? ' - done today' : ''}`,
    x + 44, y + 19, 15.5, '#ffe9a8', 'left', 800);
}

function drawPanel(ctx, G) {
  const x = 190, y = 92, w = 900, h = 536;
  ctx.fillStyle = 'rgba(4,14,24,0.55)'; ctx.fillRect(0, 0, W, H);
  chip(ctx, x, y, w, h, 'rgba(10,28,44,0.97)');
  const tabs = [['shop', 'Shop'], ['journal', 'Journal'], ['orders', 'Orders'], ['medals', 'Medals'], ['ledger', 'Ledger'], ['help', 'Help']];
  tabs.forEach(([id, label], i) => button(ctx, G, x + 24 + i * 116, y + 18, 108, 42, `tab:${id}`, label,
    { fill: G.panel === id ? 'rgba(146,96,20,0.95)' : undefined }));
  button(ctx, G, x + w - 76, y + 18, 52, 42, 'close-panel', 'X', { size: 18 });
  icon(ctx, 'coin', x + w - 166, y + 39, 22, '#ffd94a');
  text(ctx, `${G.save.coins}`, x + w - 148, y + 40, 20, '#ffe9a8', 'left', 800);
  if (G.panel === 'shop') panelShop(ctx, G, x, y, w);
  else if (G.panel === 'journal') panelJournal(ctx, G, x, y, w);
  else if (G.panel === 'orders') panelOrders(ctx, G, x, y, w);
  else if (G.panel === 'medals') panelMedals(ctx, G, x, y, w);
  else if (G.panel === 'ledger') panelLedger(ctx, G, x, y, w);
  else if (G.panel === 'help') panelHelp(ctx, G, x, y, w);
}

function panelShop(ctx, G, x, y, w) {
  text(ctx, '20 gear: every rod, bell and bait changes a rule, not just power. Loadout shows in the HUD.', x + 28, y + 88, 15.5, '#bcd8ea');
  const kinds = [['rod', 'RODS x8 - mechanisms'], ['bell', 'BELLS x4 - mechanisms'], ['bait', 'BAIT x8 - mechanisms']];
  kinds.forEach(([kind, label], col) => {
    const cx = x + 24 + col * 292;
    text(ctx, label, cx, y + 112, 15, '#ffd97a', 'left', 800);
    GEAR.filter(g => g.kind === kind).forEach((g, i) => {
      const gy = y + 124 + i * 50, owned = G.save.owned.includes(g.id), equipped = G.save.equipped[kind] === g.id;
      chip(ctx, cx, gy, 280, 46, equipped ? 'rgba(70,52,16,0.95)' : 'rgba(16,44,66,0.9)');
      icon(ctx, kind === 'bell' ? 'bell' : kind === 'rod' ? 'bolt' : 'heart', cx + 20, gy + 14, 19, '#ffd97a');
      text(ctx, g.name, cx + 36, gy + 14, 15, '#fff', 'left', 800);
      wrapText(ctx, g.desc, cx + 14, gy + 31, 252, 13, '#c4e2f2');
      if (equipped) { icon(ctx, 'check', cx + 262, gy + 15, 18, '#7ae89a'); text(ctx, 'ON', cx + 232, gy + 15, 11, '#7ae89a', 'left', 800); }
      else if (owned) button(ctx, G, cx + 196, gy + 5, 76, 26, `equip:${g.id}`, 'Equip', { size: 13.5 });
      else button(ctx, G, cx + 188, gy + 5, 84, 26, `buy:${g.id}`, `Buy ${g.price}c`, { size: 13.5, color: G.save.coins >= g.price ? '#ffe9a8' : '#8aa4b8' });
    });
  });
  { const cx = x + 316, gy = y + 324, nm = (k) => (GEAR.find(g => g.id === G.save.equipped[k]) || {}).name || '-';
    chip(ctx, cx, gy, 280, 188, 'rgba(12,36,56,0.92)');
    text(ctx, 'EQUIPPED LOADOUT', cx + 16, gy + 24, 14, '#ffd97a', 'left', 800);
    text(ctx, `Rod: ${nm('rod')}`, cx + 16, gy + 54, 15, '#fff', 'left', 700);
    text(ctx, `Bell: ${nm('bell')}`, cx + 16, gy + 82, 15, '#fff', 'left', 700);
    text(ctx, `Bait: ${nm('bait')}`, cx + 16, gy + 110, 15, '#fff', 'left', 700);
    text(ctx, `Owned ${G.save.owned.length}/20 gear`, cx + 16, gy + 142, 14, '#a8e8ff', 'left', 800);
    text(ctx, 'Mix rod + bell + bait', cx + 16, gy + 166, 13, '#bcd8ea', 'left', 600); }
}

function panelJournal(ctx, G, x, y, w) {
  const got = Object.keys(G.save.journal).length;
  text(ctx, `Species journal: ${got} of 48 stamped. Silhouettes wait in their home spot.`, x + 28, y + 92, 17, '#bcd8ea');
  SPECIES.forEach((sp, i) => {
    const col = i % 8, row = Math.floor(i / 8);
    const cx = x + 20 + col * 107, cy = y + 114 + row * 68;
    const rec = G.save.journal[i];
    chip(ctx, cx, cy, 99, 62, rec ? 'rgba(16,48,66,0.92)' : 'rgba(10,26,40,0.85)');
    const tall = ['crown', 'saint', 'angler', 'dragon', 'shark'].includes(formOf(sp));
    drawFish(ctx, sp, cx + 49, cy + (tall ? 24 : 20), Math.min(0.66, (tall ? 58 : 70) / sp.size), 1, 0, rec ? 1 : 0,
      { wiggle: 0, silhouette: !rec });
    if (rec) {
      text(ctx, sp.name, cx + 49, cy + 41, sp.name.length > 15 ? 9.5 : 11, '#fff', 'center', 700);
      text(ctx, `best ${rec.bestKg.toFixed(2)} kg x${rec.count}`, cx + 49, cy + 53, 9.5, '#a8c8dc', 'center', 600);
      if (sp.rarity === 'legendary') icon(ctx, 'star', cx + 87, cy + 13, 14, '#ffd94a');
      if (rec.trophy) icon(ctx, 'crown', cx + 13, cy + 13, 15, '#ffd94a');
    } else {
      text(ctx, '???', cx + 49, cy + 42, 12, '#7a94a8', 'center', 700);
      text(ctx, SPOTS[sp.spot].short, cx + 49, cy + 54, 9.5, '#93b4c8', 'center', 700);
    }
  });
}

function panelOrders(ctx, G, x, y, w) {
  text(ctx, 'Harbor orders: land the fish, the bonus pays itself. 24 orders rotate.', x + 28, y + 92, 17, '#bcd8ea');
  {
    const ty = y + 108, fc = tideForecast(G.save.spot, G.save.phase);
    chip(ctx, x + 28, ty, w - 56, 40, 'rgba(12,36,56,0.92)');
    text(ctx, 'TIDE', x + 44, ty + 21, 13, '#ffd97a', 'left', 800);
    PHASES.forEach((ph, i) => {
      const c = currentAt(G.save.spot, i), cx = x + 96 + i * 156;
      if (i === G.save.phase) { ctx.beginPath(); ctx.roundRect(cx - 6, ty + 5, 150, 30, 9);
        ctx.fillStyle = 'rgba(146,96,20,0.85)'; ctx.fill(); }
      icon(ctx, ph.icon, cx + 10, ty + 20, 16, '#ffd97a');
      text(ctx, `${ph.name} ${c.arrow} ${c.label}`, cx + 24, ty + 21, 13.5, '#fff', 'left', 700);
    });
    text(ctx, `Next: ${fc.nextName}, ${fc.trend}`, x + w - 44, ty + 21, 14.5, '#a8e8ff', 'right', 800);
  }
  dailyChip(ctx, G, x + 28, y + 154, w - 56);
  G.save.orders.forEach((o, i) => {
    const sp = SPECIES[o.sp], cy = y + 198 + i * 90;
    chip(ctx, x + 28, cy, w - 56, 82, 'rgba(16,44,66,0.92)');
    drawFish(ctx, sp, x + 130, cy + 41, Math.min(1.5, 170 / sp.size), 1, G.time, 1, { wiggle: 0.5 });
    text(ctx, `Catch ${o.count} x ${sp.name}`, x + 250, cy + 27, 24, '#fff', 'left', 800);
    text(ctx, `${SPOTS[sp.spot].name}  ·  active: ${sp.phases.map(p => PHASES[p].name).join(' / ')}  ·  ${BEHAVIOR[sp.behavior].label}`, x + 250, cy + 52, 16, '#a8c8dc');
    for (let k = 0; k < o.count; k++) icon(ctx, k < o.got ? 'check' : 'fish', x + 264 + k * 34, cy + 70, 20, k < o.got ? '#7ae89a' : '#5a7a90');
    icon(ctx, 'coin', x + w - 190, cy + 28, 24, '#ffd94a');
    text(ctx, `+${o.bonus} bonus`, x + w - 168, cy + 29, 22, '#ffe9a8', 'left', 800);
  });
  const tip = TIPS[Math.floor(G.time / 5) % TIPS.length];
  chip(ctx, x + 28, y + 492, w - 56, 34, 'rgba(12,36,56,0.92)');
  icon(ctx, 'bell', x + 52, y + 509, 18, '#ffd94a');
  text(ctx, `Tip: ${tip}`, x + 72, y + 510, 15.5, '#eaf6ff', 'left', 700);
}

function panelMedals(ctx, G, x, y, w) {
  text(ctx, `Medals: ${G.save.medals.length} of 24 earned. Locked medals show live progress.`, x + 28, y + 92, 17, '#bcd8ea');
  MEDALS.forEach((m, i) => {
    const cx = x + 20 + (i % 4) * 214, cy = y + 112 + Math.floor(i / 4) * 68;
    const p = medalProgress(G.save, m), on = G.save.medals.includes(m.id);
    chip(ctx, cx, cy, 206, 60, on ? 'rgba(70,52,16,0.95)' : 'rgba(12,32,50,0.9)');
    icon(ctx, m.icon, cx + 22, cy + 20, 20, on ? '#ffd94a' : '#7a94a8');
    text(ctx, m.name, cx + 40, cy + 20, 14.5, on ? '#fff' : '#c4d8e6', 'left', 800);
    icon(ctx, on ? 'check' : 'lock', cx + 188, cy + 20, 15, on ? '#7ae89a' : '#7a94a8');
    text(ctx, m.desc, cx + 14, cy + 38, 11.5, '#a8c8dc');
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(cx + 14, cy + 48, 128, 7, 4); ctx.fill();
    ctx.fillStyle = on ? '#ffd94a' : '#7ae8ff';
    ctx.beginPath(); ctx.roundRect(cx + 14, cy + 48, 128 * p.value / p.target, 7, 4); ctx.fill();
    text(ctx, `${p.value}/${p.target}`, cx + 192, cy + 52, 11.5, '#ffe9a8', 'right', 800);
  });
}

function panelLedger(ctx, G, x, y, w) {
  const total = G.save.ledger.reduce((a, c) => a + c.value, 0);
  text(ctx, `Day ledger: ${G.save.ledger.length} fish in the crate, worth ${total} coins.`, x + 28, y + 92, 17, '#bcd8ea');
  if (!G.save.ledger.length) text(ctx, 'The crate is empty. Ring the bell and fill it.', x + 28, y + 150, 19, '#8aa4b8');
  G.save.ledger.slice(-9).forEach((c, i) => {
    const sp = SPECIES[c.sp], cy = y + 122 + i * 42;
    chip(ctx, x + 28, cy, w - 56, 36, 'rgba(16,44,66,0.85)');
    drawFish(ctx, sp, x + 92, cy + 18, Math.min(0.55, 76 / sp.size), 1, 0, 1, { wiggle: 0 });
    text(ctx, sp.name, x + 170, cy + 19, 17, '#fff', 'left', 700);
    const tagCol = { common: '#3a6a8a', fine: '#2e9e5b', rare: '#7a5ac4', legendary: '#b8862a' }[sp.rarity];
    ctx.beginPath(); ctx.roundRect(x + 424, cy + 6, 118, 24, 12);
    ctx.fillStyle = tagCol; ctx.fill();
    icon(ctx, 'star', x + 442, cy + 18, 14, '#fff3c8');
    text(ctx, RARITY[sp.rarity].name, x + 456, cy + 19, 13.5, '#fff', 'left', 800);
    { const gr = GRADES.find(g => g.id === c.grade) || gradeOf(sp, c.kg);
      const gw = gr.id === 'TROPHY' ? 104 : 52;
      ctx.beginPath(); ctx.roundRect(x + 548, cy + 6, gw, 24, 12);
      ctx.fillStyle = gr.id === 'TROPHY' ? 'rgba(146,96,20,0.97)' : 'rgba(22,58,84,0.95)'; ctx.fill();
      if (gr.id === 'TROPHY') { ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 1.4; ctx.stroke(); }
      icon(ctx, gr.icon, x + 548 + 16, cy + 18, 15, '#ffd94a');
      text(ctx, gr.label, x + 548 + gw / 2 + 8, cy + 19, 13, '#fff3c8', 'center', 800);
    }
    text(ctx, `${c.kg.toFixed(2)} kg`, x + 668, cy + 19, 15, '#a8c8dc');
    icon(ctx, 'coin', x + w - 150, cy + 18, 18, '#ffd94a');
    text(ctx, `${c.value}`, x + w - 132, cy + 19, 17, '#ffe9a8', 'left', 800);
  });
  if (G.save.ledger.length) button(ctx, G, x + w - 300, y + 470, 272, 48, 'sell-all', `Sell all for ${total} coins`, { icon: 'coin', fill: 'rgba(146,96,20,0.95)' });
}

function panelHelp(ctx, G, x, y, w) {
  const lines = [
    ['The idea', 'Your lure is a brass bell. Ring it underwater: the sonar ring reveals fish'],
    ['', 'and each species answers differently. Read the icons, then hook the bite.'],
    ['Cast', 'Mouse aims, Click / Space casts. Arrow keys nudge the aim.'],
    ['Ring', 'Click / Space rings the bell. Heart = curious, bolt = bold, moon = lazy.'],
    ['', 'Eye = shy: it flees the ring, so go quiet and creep close. Ring with intent.'],
    ['Hook', 'On BITE!, press Space / Click fast. Under 0.35s is a PERFECT hook: combo up.'],
    ['Reel', 'HOLD Space / mouse to reel. Keep tension in the GREEN band. Surges are'],
    ['', 'telegraphed 0.6s: SURGE one bolt, BIG SURGE two. Release or snap.'],
    ['', 'Past 15s the fish tires (TIRING): surges weaken, line comes easier.'],
    ['Feint', 'Rare fish fake a warn, then surge for real. FEINT means reel again.'],
    ['World', '8 spots, 48 species, 4 phases, 8 currents. The current pushes your bell'],
    ['', 'and the fish. 20 gear: rods, bells, baits each change a rule.'],
    ['Grades', 'Every catch grades S / M / L / TROPHY by weight. Trophy pays +35% and'],
    ['', 'crowns the journal. The tide chart forecasts the next phase current.'],
    ['Medals', '24 medals track the long game; the Daily Tide pays once a day.'],
    ['Keys', '1-8 spots · Space ring/hook/reel · Tab + Enter buttons · M mute'],
    ['', 'Esc pause/close · H help · Arrows aim and steer the bell'],
  ];
  lines.forEach(([k, v], i) => {
    text(ctx, k, x + 40, y + 110 + i * 25.2, 16.5, '#ffd97a', 'left', 800);
    text(ctx, v, x + 150, y + 110 + i * 25.2, 16.5, '#eaf6ff');
  });
}

function titleScreen(ctx, G) {
  ctx.fillStyle = 'rgba(4,14,24,0.38)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'TIDEBELL', W / 2, 128, 92, '#fff', 'center', 900);
  text(ctx, 'Ring the deep. Read the surge.', W / 2, 182, 26, '#ffe9a8', 'center', 700);
  chip(ctx, W / 2 - 470, 212, 940, 50, 'rgba(8,24,38,0.85)');
  text(ctx, '48 species = 8 spots x 6  ·  8 currents  ·  4 grades  ·  20 gear (8 rods + 4 bells + 8 baits)  ·  24 orders  ·  24 medals', W / 2, 238, 16.5, '#eaf6ff', 'center', 800);
  dailyChip(ctx, G, W / 2 - 320, 272, 640);
  button(ctx, G, W / 2 - 130, 324, 260, 58, 'play', 'Start fishing', { icon: 'bell', size: 21, fill: 'rgba(146,96,20,0.96)' });
  text(ctx, 'Click / Space: cast + ring + hook · Hold: reel · M mute · H help', W / 2, 410, 16, 'rgba(255,255,255,0.85)', 'center', 600);
  {
    const tip = TIPS[Math.floor(G.time / 4.5) % TIPS.length];
    ctx.font = `700 16px ${FONT}`;
    const tw = ctx.measureText(tip).width + 64;
    chip(ctx, W / 2 - tw / 2, 436, tw, 40, 'rgba(8,24,38,0.85)');
    icon(ctx, 'bell', W / 2 - tw / 2 + 26, 456, 19, '#ffd94a');
    text(ctx, tip, W / 2 + 14, 457, 16, '#ffe9a8', 'center', 700);
  }
}

function pauseScreen(ctx, G) {
  ctx.fillStyle = 'rgba(4,14,24,0.6)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'PAUSED', W / 2, 280, 54, '#fff', 'center', 900);
  button(ctx, G, W / 2 - 120, 330, 240, 52, 'resume', 'Resume', { size: 19, fill: 'rgba(146,96,20,0.95)' });
  button(ctx, G, W / 2 - 120, 396, 240, 52, 'mute', G.save.muted ? 'Unmute (M)' : 'Mute (M)', { size: 17 });
  text(ctx, 'Esc resumes', W / 2, 480, 15, '#bcd8ea', 'center', 600);
}
