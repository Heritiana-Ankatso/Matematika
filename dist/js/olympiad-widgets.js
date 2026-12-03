// Small interactive figures of the Olympiad strategies (site/js/olympiad.js): nearest neighbours (extremal principle),
// the inscribed angle (angle chasing), rectangle and square of the same perimeter (inequalities), the river crossing
// (reflections), Viviani's distances (areas) and the pirate's treasure (vectors and complex numbers). Every figure is
// dragged with the mouse or a finger, and arrow keys move the selected handle (H picks the next one). Pure geometry in
// the model functions, which tests/olympiad.test.mjs checks without a DOM.
import { canvasIn, palette } from './object-kit.js';

// ---- models (pure)
export function nearest(points) {
  // index of the nearest other point, for each point (distances assumed distinct)
  return points.map((p, i) => { let best = -1, d = Infinity; points.forEach((q, j) => { if (j === i) return; const e = Math.hypot(p[0] - q[0], p[1] - q[1]); if (e < d) { d = e; best = j; } }); return best; });
}
export function untargeted(points) { const t = nearest(points), hit = new Set(t); return points.map((_, i) => i).filter((i) => !hit.has(i)); }
export const angleAt = (m, a, b) => { const u = [a[0] - m[0], a[1] - m[1]], v = [b[0] - m[0], b[1] - m[1]]; return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))))); };
// the walk A, M on the river (the line y = river), B; A and B on the same side; the shortest walk goes through the
// point where the reflection A' of A, joined to B, crosses the river
export function riverWalk(A, B, mx, river) {
  const A2 = [A[0], 2 * river - A[1]], len = Math.hypot(mx - A[0], river - A[1]) + Math.hypot(B[0] - mx, B[1] - river);
  const best = Math.hypot(B[0] - A2[0], B[1] - A2[1]), bestX = A2[0] + ((river - A2[1]) / (B[1] - A2[1])) * (B[0] - A2[0]);
  return { A2, len, best, bestX };
}
// the distances from P to the three sides of a triangle (signed: positive inside), and the triangle's heights
export function sideDistances(P, T) {
  return T.map((U, i) => {
    const V = T[(i + 1) % 3], W = T[(i + 2) % 3], L = Math.hypot(V[0] - U[0], V[1] - U[1]);
    const cross = (X) => ((V[0] - U[0]) * (X[1] - U[1]) - (V[1] - U[1]) * (X[0] - U[0])) / L;
    return cross(P) * Math.sign(cross(W));
  });
}
// the pirate's treasure (complex numbers as [x, y], y up): turn left at R, right at K; the post p cancels out
export function treasure(p, r, k) {
  const s1 = [r[0] - (r[1] - p[1]), r[1] + (r[0] - p[0])], s2 = [k[0] + (k[1] - p[1]), k[1] - (k[0] - p[0])];
  return { s1, s2, t: [(s1[0] + s2[0]) / 2, (s1[1] + s2[1]) / 2] };
}
export const rectangle = (perimeter, width) => { const h = perimeter / 2 - width; return { w: width, h, area: width * h, square: (perimeter / 4) ** 2 }; };

const fmt = (x, d, en) => { const s = (Math.round(x * 10 ** d) / 10 ** d).toFixed(d); return en ? s : s.replace('.', ','); };
const deg = (r) => (r * 180) / Math.PI;

// ---- the figures
export function mountWidget(kind, host, lang) {
  const en = lang === 'en', T = (fr, e) => (en ? e : fr);
  const o = canvasIn(host, kind === 'amgm' ? 16 / 9 : 4 / 3, { navigation: false });
  const read = document.createElement('p'); read.className = 'olymp-readout'; read.setAttribute('aria-live', 'polite'); host.after(read);
  let handles = [], drag = -1, selected = 0;
  const state = {
    nearest: { pts: [[140, 120], [260, 90], [330, 230], [470, 150], [520, 320], [200, 330], [380, 380]] },
    inscribed: { t: 2.1, a: 3.6, b: 5.8 },     // angles on the circle of M, A, B
    amgm: { w: 7 },                             // perimeter 20
    river: { A: [170, 200], B: [500, 240], mx: 260 },
    viviani: { P: [300, 300] },
    treasure: { p: [300, 420], r: [260, 300], k: [400, 300] },   // canvas coordinates (y down)
  }[kind];
  const clampXY = (pt, x, y) => { pt[0] = Math.max(14, Math.min(o.W - 14, x)); pt[1] = Math.max(14, Math.min(o.H - 14, y)); };
  const C = { x: 320, y: 240, r: 170 };
  const onCircle = (t) => [C.x + C.r * Math.cos(t), C.y - C.r * Math.sin(t)];
  function draw() {
    const p = palette(), g = o.g; g.clearRect(0, 0, o.W, o.H); g.lineWidth = 2; g.font = '15px system-ui, sans-serif';
    const dot = (x, y, col, label) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); if (label) { g.fillStyle = p.ink; g.fillText(label, x + 10, y - 10); } };
    if (kind === 'nearest') {
      const pts = state.pts, t = nearest(pts), dry = new Set(untargeted(pts));
      pts.forEach((a, i) => { const b = pts[t[i]], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]) - 10;
        g.strokeStyle = t[t[i]] === i ? p.object : p.muted; g.beginPath(); g.moveTo(a[0], a[1]); const e = [a[0] + L * Math.cos(ang), a[1] + L * Math.sin(ang)]; g.lineTo(...e); g.stroke();
        g.beginPath(); g.moveTo(...e); g.lineTo(e[0] - 10 * Math.cos(ang - 0.4), e[1] - 10 * Math.sin(ang - 0.4)); g.lineTo(e[0] - 10 * Math.cos(ang + 0.4), e[1] - 10 * Math.sin(ang + 0.4)); g.closePath(); g.fillStyle = g.strokeStyle; g.fill(); });
      pts.forEach((a, i) => dot(a[0], a[1], dry.has(i) ? p.pos : p.ink));
      handles = pts.map((a) => ({ get: () => a, set: (x, y) => { a[0] = Math.max(10, Math.min(o.W - 10, x)); a[1] = Math.max(10, Math.min(o.H - 10, y)); } }));
      read.textContent = T(`${pts.length} personnes. Les flèches orange relient les paires qui se visent mutuellement ; en vert, ${dry.size} personne${dry.size > 1 ? 's' : ''} que personne ne vise.`,
        `${pts.length} people. Orange arrows join pairs that target each other; in green, ${dry.size} ${dry.size > 1 ? 'people' : 'person'} nobody targets.`);
    } else if (kind === 'inscribed') {
      const M = onCircle(state.t), A = onCircle(state.a), B = onCircle(state.b), O = [C.x, C.y];
      g.strokeStyle = p.line; g.beginPath(); g.arc(C.x, C.y, C.r, 0, 7); g.stroke();
      g.strokeStyle = p.object; g.beginPath(); g.moveTo(...A); g.lineTo(...M); g.lineTo(...B); g.stroke();
      g.strokeStyle = p.obj2; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(...A); g.lineTo(...O); g.lineTo(...B); g.stroke(); g.setLineDash([]);
      dot(...A, p.ink, 'A'); dot(...B, p.ink, 'B'); dot(...M, p.object, 'M'); dot(...O, p.obj2, 'O');
      const inscribed = deg(angleAt(M, A, B)), central = deg(angleAt(O, A, B));
      handles = [['t', M], ['a', A], ['b', B]].map(([k]) => ({ get: () => onCircle(state[k]), set: (x, y) => { state[k] = Math.atan2(C.y - y, x - C.x); } }));
      read.textContent = T(`Angle inscrit AMB : ${fmt(inscribed, 1, en)}°. Angle au centre AOB : ${fmt(central, 1, en)}°. Déplacez M : tant qu’il reste sur le même arc, l’angle ne bouge pas, et il vaut la moitié de l’angle au centre (ou son supplément de l’autre côté).`,
        `Inscribed angle AMB: ${fmt(inscribed, 1, en)}°. Central angle AOB: ${fmt(central, 1, en)}°. Move M: while it stays on the same arc the angle does not change, and it is half the central angle (or its supplement on the other side).`);
    } else if (kind === 'river') {
      const Y = o.H - 170, { A, B } = state, w = riverWalk(A, B, state.mx, Y), M = [state.mx, Y];
      g.fillStyle = p.obj2; g.globalAlpha = 0.15; g.fillRect(0, Y, o.W, o.H - Y); g.globalAlpha = 1;
      g.strokeStyle = p.obj2; g.beginPath(); g.moveTo(0, Y); g.lineTo(o.W, Y); g.stroke();
      g.strokeStyle = p.muted; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(...w.A2); g.lineTo(...B); g.moveTo(...A); g.lineTo(...w.A2); g.stroke(); g.setLineDash([]);
      g.strokeStyle = p.object; g.lineWidth = 3; g.beginPath(); g.moveTo(...A); g.lineTo(...M); g.lineTo(...B); g.stroke(); g.lineWidth = 2;
      g.strokeStyle = p.muted; g.beginPath(); g.moveTo(...M); g.lineTo(...w.A2); g.stroke();
      dot(...A, p.ink, 'A'); dot(...B, p.ink, 'B'); dot(...w.A2, p.muted, "A'"); dot(...M, p.object, 'M');
      handles = [
        { get: () => A, set: (x, y) => clampXY(A, x, Math.min(y, Y - 20)) },
        { get: () => B, set: (x, y) => clampXY(B, x, Math.min(y, Y - 20)) },
        { get: () => [state.mx, Y], set: (x) => { state.mx = Math.max(10, Math.min(o.W - 10, x)); } },
      ];
      read.textContent = T(`AM + MB = ${fmt(w.len / 40, 2, en)}. Le plus court possible : A'B = ${fmt(w.best / 40, 2, en)}, quand M est sur la droite (A'B). AM = A'M : le trajet par la rivière a la longueur de la ligne brisée A'MB.`,
        `AM + MB = ${fmt(w.len / 40, 2, en)}. The shortest possible: A'B = ${fmt(w.best / 40, 2, en)}, when M is on line A'B. AM = A'M: the walk via the river has the length of the broken line A'MB.`);
    } else if (kind === 'viviani') {
      const s = 380, Tr = [[o.W / 2 - s / 2, o.H - 50], [o.W / 2 + s / 2, o.H - 50], [o.W / 2, o.H - 50 - (s * Math.sqrt(3)) / 2]], P = state.P;
      g.strokeStyle = p.line; g.beginPath(); g.moveTo(...Tr[0]); g.lineTo(...Tr[1]); g.lineTo(...Tr[2]); g.closePath(); g.stroke();
      const d = sideDistances(P, Tr);
      Tr.forEach((U, i) => {
        const V = Tr[(i + 1) % 3], L = Math.hypot(V[0] - U[0], V[1] - U[1]), u = [(V[0] - U[0]) / L, (V[1] - U[1]) / L];
        const t = (P[0] - U[0]) * u[0] + (P[1] - U[1]) * u[1], F = [U[0] + t * u[0], U[1] + t * u[1]];
        g.strokeStyle = [p.object, p.obj2, p.pos][i]; g.lineWidth = 3; g.beginPath(); g.moveTo(...P); g.lineTo(...F); g.stroke(); g.lineWidth = 2;
      });
      dot(...P, p.ink, 'P');
      const h = (s * Math.sqrt(3)) / 2, inside = d.every((x) => x >= -0.5);
      handles = [{ get: () => P, set: (x, y) => clampXY(P, x, y) }];
      read.textContent = T(`Distances aux côtés : ${d.map((x) => fmt(Math.abs(x) / 40, 2, en)).join(' ; ')}. Somme ${inside ? '' : 'avec signes '}: ${fmt(d.reduce((a, b) => a + b, 0) / 40, 2, en)}, la hauteur du triangle : ${fmt(h / 40, 2, en)}.${inside ? '' : ' Hors du triangle, une distance compte négativement.'}`,
        `Distances to the sides: ${d.map((x) => fmt(Math.abs(x) / 40, 2, en)).join('; ')}. Sum${inside ? '' : ' with signs'}: ${fmt(d.reduce((a, b) => a + b, 0) / 40, 2, en)}, the height of the triangle: ${fmt(h / 40, 2, en)}.${inside ? '' : ' Outside the triangle, one distance counts as negative.'}`);
    } else if (kind === 'treasure') {
      const up = ([x, y]) => [x, o.H - y], { p: Pp, r: R, k: K } = state, tr = treasure(up(Pp), up(R), up(K));
      const S1 = up(tr.s1), S2 = up(tr.s2), Tt = up(tr.t);
      g.strokeStyle = p.muted; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(...Pp); g.lineTo(...R); g.lineTo(...S1); g.moveTo(...Pp); g.lineTo(...K); g.lineTo(...S2); g.stroke();
      g.strokeStyle = p.object; g.beginPath(); g.moveTo(...S1); g.lineTo(...S2); g.stroke(); g.setLineDash([]);
      dot(...Pp, p.muted, T('poteau P', 'post P')); dot(...R, p.pos, 'R'); dot(...K, p.pos, 'K'); dot(...S1, p.ink, ''); dot(...S2, p.ink, '');
      g.fillStyle = p.object; g.beginPath(); g.arc(...Tt, 10, 0, 7); g.fill(); g.fillStyle = p.ink; g.fillText(T('trésor', 'treasure'), Tt[0] + 12, Tt[1] + 18);
      handles = [Pp, R, K].map((pt) => ({ get: () => pt, set: (x, y) => clampXY(pt, x, y) }));
      read.textContent = T(`Déplacez le poteau P : les deux piquets bougent, le trésor ne bouge pas (${fmt(tr.t[0] / 40, 2, en)} ; ${fmt(tr.t[1] / 40, 2, en)}). Il ne dépend que de R et de K.`,
        `Move the post P: both stakes move, the treasure does not (${fmt(tr.t[0] / 40, 2, en)}, ${fmt(tr.t[1] / 40, 2, en)}). It depends only on R and K.`);
    } else {
      const P = 20, r = rectangle(P, state.w), k = 26, x0 = 60, y0 = o.H - 40;
      g.fillStyle = p.object; g.strokeStyle = p.object; g.globalAlpha = 0.2; g.fillRect(x0, y0 - r.h * k, r.w * k, r.h * k); g.globalAlpha = 1; g.strokeRect(x0, y0 - r.h * k, r.w * k, r.h * k);
      const s = P / 4, x1 = o.W - 60 - s * k; g.strokeStyle = p.obj2; g.setLineDash([6, 5]); g.strokeRect(x1, y0 - s * k, s * k, s * k); g.setLineDash([]);
      dot(x0 + r.w * k, y0 - r.h * k, p.object);
      g.fillStyle = p.ink; g.fillText(`${fmt(r.w, 1, en)} × ${fmt(r.h, 1, en)}`, x0, y0 + 24); g.fillText(T('carré 5 × 5', 'square 5 × 5'), x1, y0 + 24);
      handles = [{ get: () => [x0 + state.w * k, y0 - (P / 2 - state.w) * k], set: (x) => { state.w = Math.max(0.5, Math.min(9.5, Math.round(((x - x0) / k) * 10) / 10)); } }];
      read.textContent = T(`Périmètre 20. Rectangle ${fmt(r.w, 1, en)} sur ${fmt(r.h, 1, en)} : aire ${fmt(r.area, 2, en)}, au plus ${fmt(r.square, 0, en)}, l’aire du carré. Écart : ${fmt(r.square - r.area, 2, en)} = (largeur - 5)².`,
        `Perimeter 20. Rectangle ${fmt(r.w, 1, en)} by ${fmt(r.h, 1, en)}: area ${fmt(r.area, 2, en)}, at most ${fmt(r.square, 0, en)}, the square’s area. Gap: ${fmt(r.square - r.area, 2, en)} = (width - 5)².`);
    }
  }
  o.redraw = draw;
  const hit = ([x, y]) => handles.findIndex((h) => { const [a, b] = h.get(); return Math.hypot(a - x, b - y) < 22; });
  const down = (e) => { drag = hit(o.point(e)); if (drag >= 0) { selected = drag; o.cv.setPointerCapture(e.pointerId); e.preventDefault(); } };
  const move = (e) => { if (drag < 0) return; const [x, y] = o.point(e); handles[drag].set(x, y); draw(); };
  const up = () => { drag = -1; };
  const key = (e) => {
    if (e.key === 'h' || e.key === 'H') { selected = (selected + 1) % handles.length; e.preventDefault(); return; }
    const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (!d || !handles[selected]) return;
    const [x, y] = handles[selected].get(); handles[selected].set(x + d[0], y + d[1]); draw(); e.preventDefault();
  };
  o.cv.tabIndex = 0; o.cv.setAttribute('role', 'img');
  o.cv.setAttribute('aria-label', T('Figure interactive : faites glisser les points, ou H puis les flèches au clavier.', 'Interactive figure: drag the points, or H then the arrow keys.'));
  o.cv.addEventListener('pointerdown', down); o.cv.addEventListener('pointermove', move); o.cv.addEventListener('pointerup', up); o.cv.addEventListener('keydown', key);
  o.touchHit((pt) => hit(pt) >= 0);
  draw();
  return { destroy() { o.stopTouch?.(); read.remove(); host.innerHTML = ''; } };
}
