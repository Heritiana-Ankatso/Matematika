// Design v8, the threshold (home under ?v8): "Quatre mondes, une seule passion." Four doors, each in its world's look and
// ground with a solid frame in its accent; a click anywhere on a door enters (docs/DESIGN_V8.md section 4). On a phone
// the four doors share the first screen as four bands (name left, live drawing right). Each door draws itself (a
// platonic solid growing and truncated inside a fixed limit, a graph contracted to its quotient by its modules, a
// parabola written in pen, the Olympiad problems as squares by level); the drawings run through visible-loop.js: nothing
// is drawn off screen or in a hidden tab, and under reduced motion each shows its final state.
import { animationLoop } from '../visible-loop.js';
import { OLYMPIAD_LEVELS } from '../world-lines.js';
import { topBar, sayer } from './kit.js';

const P = (fr, en) => [fr, en];
const LEVEL_ORDER = ['mg', 'pan', 'intl'];

// The way into En classe, always one click from the home page: it resumes the last class and chapter when there is one.
const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function teacherDoor(say, classroom, before = '') {
  const where = classroom?.label ? `<span class="v8-teacher-where">${esc(classroom.label)}</span>` : '';
  const text = classroom?.label ? say(P('Reprendre en classe', 'Resume in class')) : say(P('Je suis professeur : en classe', 'I teach: in class'));
  return `<div class="v8-teacher">${before}<a class="v8-teacher-alt v8-teacher-link-alt" href="#teacher" data-set-entry="teacher"><b>${text}</b>${where}<span aria-hidden="true">→</span></a><a class="v8-teacher-alt" href="#prepare" data-set-entry="teacher">${say(P('Préparer', 'Prepare'))}</a></div>`;
}
// The student's door: back to the chapter opened last, or to the notebooks on a first visit.
function studentDoor(say, student) {
  const text = student ? say(P('Continuer mon chapitre', 'Continue my chapter')) : say(P('Je suis élève : ma classe', 'I am a student: my class'));
  return `<a class="v8-teacher-link v8-student-link" href="${student ? `#chapter/${esc(student.id)}` : '#resources'}"><b>${text}</b>${student ? `<span class="v8-teacher-where">${esc(student.label)}</span>` : ''}<span aria-hidden="true">→</span></a>`;
}
export function thresholdPage({ t, lang, siteName, classroom = null, student = null }) {
  const say = sayer(lang);
  const doors = [
    { id: 'musee', hash: '#musee', name: say(P('Le musée', 'The museum')), line: say(P('Curiosités, chronologies des grands esprits, histoires vraies.', 'Curiosities, timelines of great minds, true stories.')), short: say(P('Curiosités, grands esprits, histoires', 'Curiosities, great minds, stories')) },
    { id: 'univ', hash: '#university', name: say(P('Université', 'University')), line: say(P('Aux confins du savoir · la carte des mathématiques', 'At the edge of knowledge · the map of mathematics')), short: say(P('La carte des mathématiques', 'The map of mathematics')) },
    { id: 'lycee', hash: '#resources', name: say(P('Le lycée', 'The lycée')), line: say(P('Bâtir les bases : lycée malgache, lycée français, international.', 'Building the ground: Malagasy, French and international lycée.')), short: say(P('Malgache, français, international', 'Malagasy, French, international')) },
    { id: 'olymp', hash: '#olympiad', name: say(P('Olympiades', 'Olympiads')), line: say(P('Des problèmes du niveau national à l’international, et leurs solutions.', 'Problems from national to international level, with their solutions.')), short: say(P('Trois niveaux de problèmes', 'Three levels of problems')) },
  ];
  return `<div class="v8">${topBar({ t, world: '', siteName, lang })}<main id="main" tabindex="-1" class="v8-threshold"><div class="v8-wrap v8-th-head"><h1>${say(P('Quatre mondes, une seule passion.', 'Four worlds, one passion.'))}</h1><p>${say(P('Contempler les merveilles des mathématiques, approcher les confins du savoir, bâtir les bases, ou se mesurer aux meilleurs.', 'Contemplate the marvels of mathematics, approach the edge of knowledge, build the ground, or measure yourself against the best.'))}</p>${teacherDoor(say, classroom, studentDoor(say, student))}</div>`
    + `<nav class="v8-wrap v8-doors" aria-label="${say(P('Les quatre mondes', 'The four worlds'))}">${doors.map((d) => `<a class="v8-door v8-world-${d.id}" href="${d.hash}" data-door="${d.id}"><span class="v8-door-vis"><canvas data-door-art="${d.id}" aria-hidden="true"></canvas></span><span class="v8-door-txt"><span class="v8-door-name">${d.name}</span><span class="v8-door-line">${d.line}</span><span class="v8-door-short">${d.short}</span></span></a>`).join('')}</nav></main></div>`;
}

// A pseudo-random sequence with a fixed seed: the same drawing on every visit.
const lcg = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const token = (el, name) => getComputedStyle(el).getPropertyValue(name).trim();

function fit(cv) {
  const W = Math.max(1, cv.clientWidth), H = Math.max(1, cv.clientHeight), r = Math.min(globalThis.devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
  const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0);
  return [c, W, H];
}

// Each drawing: (canvas, colours) -> frame(seconds, still) returning false once nothing moves any more.
const DRAW = {
  // Musée: a rotating platonic solid that keeps growing inside a fixed outer limit, so it is truncated as it grows: the
  // dodecahedron is cut by the fixed icosahedron (truncated dodecahedron, icosidodecahedron, truncated icosahedron) until
  // it is the icosahedron, which then grows inside a fixed dodecahedron back to the dodecahedron. The solid is the
  // intersection of the two families of face planes; the scene is self-similar, so the growth never ends.
  musee(cv, col) {
    const f = (1 + Math.sqrt(5)) / 2, g = 1 / f, unit = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
    const perms = (pts) => pts.flatMap(([x, y, z]) => [[x, y, z], [y, z, x], [z, x, y]]);
    const signs = (pts) => pts.flatMap((p) => { let out = [[]]; p.forEach((x) => { out = out.flatMap((q) => (x ? [[...q, x], [...q, -x]] : [[...q, 0]])); }); return out; });
    const dN = perms(signs([[0, 1, f]])).map(unit); // dodecahedron faces = icosahedron vertices
    const iN = [...signs([[1, 1, 1]]), ...perms(signs([[g, 0, f]]))].map(unit); // icosahedron faces = dodecahedron vertices
    const rho = 1 / Math.max(...iN.map((w) => dN[0][0] * w[0] + dN[0][1] * w[1] + dN[0][2] * w[2])); // circumradius / inradius
    const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    // faces of the convex solid { x : n.x <= d for every plane }: a large square in each plane, clipped by all the others
    const solid = (planes) => planes.map(([n, d, kind], k) => {
      const t0 = unit(cross(n, Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), t1 = cross(n, t0), L = 6 * d;
      let poly = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => n.map((x, i) => x * d + (t0[i] * p + t1[i] * q) * L));
      for (let j = 0; j < planes.length && poly.length > 2; j++) {
        if (j === k) continue;
        const [m, e] = planes[j], out = [];
        poly.forEach((P, i) => {
          const Q = poly[(i + 1) % poly.length], sp = dot(m, P) - e, sq = dot(m, Q) - e;
          if (sp <= 0) out.push(P);
          if ((sp < 0) !== (sq < 0) && sp !== sq) { const r = sp / (sp - sq); out.push(P.map((x, i2) => x + (Q[i2] - x) * r)); }
        });
        poly = out;
      }
      return poly.length > 2 ? { n, kind, poly } : null;
    }).filter((F) => F && Math.abs(F.poly.reduce((A, P, i) => { const Q = F.poly[(i + 1) % F.poly.length]; return A + dot(cross(P, Q), F.n); }, 0)) > 1e-6);
    const ease = (x) => { const y = Math.min(1, Math.max(0, (x - 0.18) / 0.64)); return y * y * (3 - 2 * y); };
    return (s, still) => {
      const [c, W, H] = fit(cv), R = Math.min(W, H) * 0.42, cx = W / 2, cy = H / 2;
      const HALF = 6, u = still ? 0.42 : s / HALF, half = Math.floor(u) % 2, e = ease(u - Math.floor(u));
      // half 0: the icosahedron (inradius 1) is fixed and the dodecahedron grows from touching it to beyond it;
      // half 1: the dodecahedron (inradius rho) is fixed and the icosahedron grows; the camera backs away by rho each half
      const a = half ? rho : Math.pow(rho, 2 * e - 1), b = half ? Math.pow(rho, 2 * e) : 1, zoom = 1 / Math.pow(rho, half + e);
      const faces = solid([...dN.map((n) => [n, a, 'd']), ...iN.map((n) => [n, b, 'i'])]);
      const th = still ? 0.6 : s * 0.35, ph = 0.45 + (still ? 0 : 0.18 * Math.sin(s * 0.21));
      const rot = ([x, y, z]) => { const x1 = x * Math.cos(th) + z * Math.sin(th), z1 = -x * Math.sin(th) + z * Math.cos(th); return [x1, y * Math.cos(ph) - z1 * Math.sin(ph), y * Math.sin(ph) + z1 * Math.cos(ph)]; };
      const light = unit([-0.5, -0.7, 0.9]);
      c.clearRect(0, 0, W, H);
      // the fixed outer limit
      c.strokeStyle = col.accent; c.globalAlpha = 0.22; c.lineWidth = 1; c.setLineDash([2, 5]);
      c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke(); c.setLineDash([]);
      faces.map((F) => ({ ...F, n: rot(F.n), pts: F.poly.map((P) => rot(P)) })).filter((F) => F.n[2] > 0).sort((A, B) => A.n[2] - B.n[2]).forEach((F) => {
        const lum = 0.35 + 0.65 * Math.max(0, dot(F.n, light));
        c.beginPath(); F.pts.forEach(([x, y], i) => { const X = cx + x * zoom * R, Y = cy + y * zoom * R; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath();
        c.globalAlpha = 0.18 + 0.62 * lum; c.fillStyle = F.kind === 'd' ? col.accent : col.accent2; c.fill();
        c.globalAlpha = 0.9; c.strokeStyle = col.bg; c.lineWidth = 1.2; c.lineJoin = 'round'; c.stroke();
      });
      c.globalAlpha = 1;
      return !still;
    };
  },
  // Université: a graph whose modules light up one by one colour, then contract: every module becomes one vertex and the
  // bundles of edges between two modules (a module sees the rest of the graph all or nothing) merge into one edge, the
  // quotient graph (here the path P4, a prime graph); then the graph unfolds again
  univ(cv, col) {
    // four modules: a triangle, two independent vertices, an edge, a path on three vertices; quotient P4
    const MODS = [
      { at: [0.17, 0.68], pts: [[0, -1], [-0.87, 0.5], [0.87, 0.5]], edges: [[0, 1], [1, 2], [0, 2]] },
      { at: [0.39, 0.32], pts: [[-0.75, -0.45], [0.75, 0.45]], edges: [] },
      { at: [0.61, 0.68], pts: [[-0.6, 0.75], [0.6, -0.75]], edges: [[0, 1]] },
      { at: [0.83, 0.32], pts: [[-0.95, 0.15], [0, -0.35], [0.95, 0.15]], edges: [[0, 1], [1, 2]] },
    ];
    const QUOT = [[0, 1], [1, 2], [2, 3]], hues = [col.accent, col.accent2, col.warn, col.ink];
    const ramp = (x, a, b) => { const y = Math.min(1, Math.max(0, (x - a) / (b - a))); return y * y * (3 - 2 * y); };
    return (s, still) => {
      const [c, W, H] = fit(cv), T = 11, p = still ? 2.6 : s % T, tall = H > W * 1.15;
      const h = ramp(p, 1.2, 2.4) - ramp(p, 9.4, 10.6), k = ramp(p, 3.4, 5.4) - ramp(p, 7.4, 9.4);
      const spread = tall ? Math.min(H / 4.6, W / 3.4) * 0.42 : Math.min(W / 4.6, H / 3.4) * 0.42, rv = Math.max(2.4, Math.min(W, H) * 0.028);
      const centre = ({ at: [x, y] }) => (tall ? [W * (1 - y), H * x] : [W * x, H * y]);
      const pos = MODS.map((m) => { const [X, Y] = centre(m); return m.pts.map(([dx, dy]) => [X + dx * spread * (1 - k), Y + dy * spread * (1 - k)]); });
      c.clearRect(0, 0, W, H); c.lineCap = 'round';
      // the modules, as soft discs that shrink with them
      MODS.forEach((m, i) => { const [X, Y] = centre(m); c.globalAlpha = 0.14 * h; c.fillStyle = hues[i]; c.beginPath(); c.arc(X, Y, spread * (1 - k) * 1.55 + rv * 2.4 * k + rv, 0, 7); c.fill(); c.globalAlpha = 0.55 * h; c.strokeStyle = hues[i]; c.lineWidth = 1; c.stroke(); });
      // edges between modules: every vertex of one module to every vertex of the other; they merge into one edge
      c.strokeStyle = col.ink; c.lineWidth = 0.8 + 1.6 * k; c.globalAlpha = 0.32 + 0.5 * k; c.beginPath();
      QUOT.forEach(([i, j]) => pos[i].forEach(([x, y]) => pos[j].forEach(([X, Y]) => { c.moveTo(x, y); c.lineTo(X, Y); })));
      c.stroke();
      // edges inside a module, which vanish in the quotient
      MODS.forEach((m, i) => { c.strokeStyle = h > 0.5 ? hues[i] : col.ink; c.globalAlpha = 0.85 * (1 - k); c.lineWidth = 1.4; c.beginPath(); m.edges.forEach(([u, v]) => { c.moveTo(...pos[i][u]); c.lineTo(...pos[i][v]); }); c.stroke(); });
      // vertices: neutral, then in the colour of their module; in the quotient one larger vertex per module
      MODS.forEach((m, i) => pos[i].forEach(([x, y]) => {
        const r = rv * (1 + 1.3 * k);
        c.globalAlpha = 1; c.fillStyle = col.bg; c.beginPath(); c.arc(x, y, r + 1.5, 0, 7); c.fill();
        c.fillStyle = col.ink; c.globalAlpha = 1 - h; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
        c.fillStyle = hues[i]; c.globalAlpha = h; c.shadowColor = hues[i]; c.shadowBlur = 8 * k; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.shadowBlur = 0;
      }));
      c.globalAlpha = 1;
      return !still;
    };
  },
  // Lycée: a parabola written by a ballpoint, its vertex in red pen
  lycee(cv, col) {
    return (s, still) => {
      const [c, W, H] = fit(cv), X = (x) => W * 0.55 + x * W * 0.11, Y = (y) => H * 0.82 - y * H * 0.15;
      const p = still ? 1 : Math.min(1, (s / 1.8) % 2.6);
      c.clearRect(0, 0, W, H); c.strokeStyle = col.ink; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath();
      for (let x = -2.6, first = true; x <= -2.6 + 5.2 * p; x += 0.04, first = false) { const y = x * x * 0.75; first ? c.moveTo(X(x), Y(y)) : c.lineTo(X(x), Y(y)); }
      c.stroke();
      c.fillStyle = col.accent; c.strokeStyle = col.bg; c.lineWidth = 2.5; c.beginPath(); c.arc(X(0), Y(0), 8, 0, 7); c.fill(); c.stroke();
      return !still;
    };
  },
  // Olympiades: the problems as sharp squares, one look per level (national filled red, pan-African filled, international
  // outlined), counted from the Olympiad content
  olymp(cv, col) {
    const levels = [...OLYMPIAD_LEVELS].sort((a, b) => LEVEL_ORDER.indexOf(a) - LEVEL_ORDER.indexOf(b));
    let start = null;
    return (s, still) => {
      const [c, W, H] = fit(cv);
      if (start === null) start = s;
      const cols = 10, rows = Math.ceil(levels.length / cols), gap = 6;
      const sz = Math.max(2, Math.min((W * 0.78 - gap * (cols - 1)) / cols, (H * 0.8 - gap * (rows - 1)) / rows));
      const x0 = (W - cols * sz - (cols - 1) * gap) / 2, y0 = (H - rows * sz - (rows - 1) * gap) / 2, shown = still ? Infinity : (s - start) * 45;
      c.clearRect(0, 0, W, H);
      levels.forEach((l, k) => {
        if (k >= shown) return;
        const x = x0 + (k % cols) * (sz + gap), y = y0 + Math.floor(k / cols) * (sz + gap);
        c.globalAlpha = Math.min(1, (shown - k) / 6);
        if (l === 'mg') { c.fillStyle = col.accent; c.fillRect(x, y, sz, sz); }
        else if (l === 'pan') { c.fillStyle = col.ink; c.fillRect(x, y, sz, sz); }
        else { c.strokeStyle = col.ink; c.lineWidth = 1.5; c.strokeRect(x + 0.75, y + 0.75, sz - 1.5, sz - 1.5); }
      });
      c.globalAlpha = 1;
      return shown < levels.length + 6;
    };
  },
};

export function bindThreshold(root, { reduced = () => false } = {}) {
  const stops = [];
  root.querySelectorAll('[data-door-art]').forEach((cv) => {
    const door = cv.closest('.v8-door');
    const col = { bg: token(door, '--w-bg'), ink: token(door, '--w-ink'), accent: token(door, '--w-accent'), accent2: token(door, '--w-accent2'), warn: token(door, '--w-warn') };
    const frame = DRAW[cv.dataset.doorArt](cv, col);
    const still = () => reduced() || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // under reduced motion the final state is drawn once and the loop sleeps
    const loop = animationLoop(cv, (dt, s) => (frame(s, still()) && !still() ? undefined : false), { reduced: still, scope: door });
    stops.push(loop.stop);
  });
  return () => stops.forEach((stop) => stop());
}
