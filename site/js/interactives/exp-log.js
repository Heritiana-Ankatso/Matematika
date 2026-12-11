// Workshop « Fonctions exponentielle et logarithme » (Malagasy Terminale C chapter 10 and D chapter 7). Three ways in:
// exp as the function equal to its own derivative (the tangent at A has slope eᵃ and cuts the x-axis at a − 1; Euler's
// method with step h gives (1 + h)^(1/h) at 1); ln as the reciprocal of exp (the point B on y = ln x, its mirror A on
// y = eˣ about y = x, slopes b and 1/b); the bases a^x = e^(x ln a) and log_a. Then a guided activity and a self-check
// (QCM). mount(host).
import * as X from './exp-model.js';
import { el, plane, grid, label, snap, clamp, draggable, frame, guide, qcm, n, eqn } from './kit.js';

const VIEW = { x0: -4, x1: 7, y0: -3, y1: 7, scale: 38 };
const MODES = [
  ['exp', 'f′ = f et f(0) = 1'],
  ['ln', 'ln, réciproque de exp'],
  ['base', 'Les fonctions aˣ et logₐ'],
];
const STEPS = [1, 0.5, 0.25, 0.1, 0.01];
const BASES = [
  { t: 'a = 2', a: 2 }, { t: 'a = e', a: Math.E }, { t: 'a = 10', a: 10 }, { t: 'a = 1/2', a: 0.5 }, { t: 'a = 1/e', a: 1 / Math.E },
];
const defaults = () => ({ mode: 'exp', a: 0.5, h: 0.5, euler: true, b: 2, base: 2, lnTangents: true });
const near = (x, y, eps = 1e-6) => Math.abs(x - y) < eps;
// "e" for e itself, "1/e", else the decimal
const baseText = (a) => (near(a, Math.E) ? 'e' : near(a, 1 / Math.E) ? '1/e' : near(a, 0.5) ? '1/2' : n(a));
// the base as it stands before an exponent or after ln: (1/2)ˣ, ln(1/2)
const baseP = (a) => { const t = baseText(a); return t.includes('/') ? `(${t})` : t; };
const signed = (c) => (c < 0 ? ` − ${n(-c)}` : ` + ${n(c)}`);

export const QUESTIONS = [
  { id: 'def', q: 'La fonction exponentielle est l’unique fonction f dérivable sur ℝ telle que :', choices: ['f′ = f et f(0) = 1', 'f′ = f et f(0) = 0', 'f′(x) = 1/x et f(1) = 0', 'f(a + b) = f(a) + f(b)'], answer: 0, why: 'C’est la définition du cours : f′ = f et f(0) = 1. La condition f(0) = 0 donnerait la fonction nulle, et f′(x) = 1/x, f(1) = 0 définit ln.' },
  { id: 'tangent0', q: 'La tangente à la courbe de exp au point d’abscisse 0 a pour équation :', choices: ['y = x + 1', 'y = x', 'y = ex', 'y = 1'], answer: 0, why: 'y = exp′(0)(x − 0) + exp(0) = x + 1, car exp′(0) = e⁰ = 1.' },
  { id: 'subtangent', q: 'La tangente à la courbe de exp au point A d’abscisse a coupe l’axe des abscisses au point d’abscisse :', choices: ['a − 1', 'a + 1', '−1', 'eᵃ'], answer: 0, why: 'La tangente est y = eᵃ(x − a) + eᵃ = eᵃ(x − a + 1), nulle pour x = a − 1. La distance entre ce point et le pied de A vaut toujours 1.' },
  { id: 'euler', q: 'Méthode d’Euler pour y′ = y, y(0) = 1, avec le pas h = 1/n : la valeur approchée en 1 est', choices: ['(1 + 1/n)ⁿ', '1 + 1/n', 'n(1 + 1/n)', 'eⁿ'], answer: 0, why: 'Chaque pas multiplie y par (1 + h) ; il faut n pas pour aller de 0 à 1, d’où (1 + 1/n)ⁿ, qui tend vers e.' },
  { id: 'algebra', q: 'e² × e⁻³ ÷ e⁻¹ est égal à :', choices: ['1', 'e', 'e⁻²', 'e⁶'], answer: 0, why: 'eᵃ × eᵇ = eᵃ⁺ᵇ et eᵃ ÷ eᵇ = eᵃ⁻ᵇ : on obtient e^(2 − 3 + 1) = e⁰ = 1.' },
  { id: 'ln-values', q: 'ln(e²) − ln 1 vaut :', choices: ['2', 'e²', '1', '2e'], answer: 0, why: 'ln(e²) = 2 car ln est la réciproque de exp, et ln 1 = 0.' },
  { id: 'solve', q: 'L’équation e²ˣ = 5 a pour solution :', choices: ['x = (ln 5)/2', 'x = ln(5/2)', 'x = 2 ln 5', 'x = √5'], answer: 0, why: 'e²ˣ = 5 ⇔ 2x = ln 5 ⇔ x = (ln 5)/2, car exp est une bijection de ℝ sur ]0, +∞[.' },
  { id: 'sign', q: 'ln x < 0 lorsque :', choices: ['0 < x < 1', 'x < 0', 'x > 1', 'x < e'], answer: 0, why: 'ln est strictement croissante sur ]0, +∞[ et ln 1 = 0 ; ln x n’est pas défini pour x ≤ 0.' },
  { id: 'exp-deriv', q: 'La dérivée de x ↦ e³ˣ⁻¹ est :', choices: ['x ↦ 3e³ˣ⁻¹', 'x ↦ e³ˣ⁻¹', 'x ↦ (3x − 1)e³ˣ⁻²', 'x ↦ 3e³ˣ'], answer: 0, why: '(eᵘ)′ = u′eᵘ avec u(x) = 3x − 1, u′(x) = 3.' },
  { id: 'ln-deriv', q: 'La dérivée de x ↦ ln(x² + 1) est :', choices: ['x ↦ 2x/(x² + 1)', 'x ↦ 1/(x² + 1)', 'x ↦ 2x ln(x² + 1)', 'x ↦ 1/(2x)'], answer: 0, why: '(ln u)′ = u′/u avec u(x) = x² + 1 > 0, u′(x) = 2x.' },
  { id: 'mirror', q: 'Dans un repère orthonormé, les courbes de exp et de ln sont symétriques par rapport à :', choices: ['la droite d’équation y = x', 'l’axe des ordonnées', 'l’origine O', 'la droite d’équation y = 1'], answer: 0, why: 'ln est la réciproque de exp : M(a ; b) est sur la courbe de exp exactement quand M′(b ; a) est sur celle de ln.' },
  { id: 'limit', q: 'lim x³e⁻ˣ quand x tend vers +∞ vaut :', choices: ['0', '+∞', '1', 'elle n’existe pas'], answer: 0, why: 'Croissances comparées : eˣ l’emporte sur toute puissance de x, donc x³/eˣ tend vers 0.' },
  { id: 'base', q: 'Pour tout réel x, 2ˣ est égal à :', choices: ['e^(x ln 2)', 'e^(2 ln x)', '2eˣ', 'x ln 2'], answer: 0, why: 'Par définition aˣ = e^(x ln a) pour a > 0. Sa dérivée est donc ln 2 · 2ˣ.' },
  { id: 'log2', q: 'log₂ 8 vaut :', choices: ['3', '4', 'ln 8', '1/3'], answer: 0, why: 'log₂ 8 = ln 8 / ln 2 = 3 ln 2 / ln 2 = 3, car 2³ = 8.' },
  { id: 'decreasing', q: 'Pour 0 < a < 1, la fonction x ↦ logₐ x est :', choices: ['strictement décroissante', 'strictement croissante', 'constante', 'non définie'], answer: 0, why: 'logₐ x = ln x / ln a avec ln a < 0 : on multiplie ln, croissante, par un nombre négatif.' },
];

export function mount(host) {
  const body = frame(host, {
    title: 'Atelier : exponentielle et logarithme',
    intro: 'Fais glisser le point sur la courbe : la tangente, son équation et sa pente suivent. Compare la courbe de exp à la méthode d’Euler, celle de ln à son symétrique, puis change de base.',
  });
  let st = defaults();
  body.innerHTML = `
    <div class="ix-tabs" role="tablist" aria-label="Partie de l’atelier">${MODES.map(([m, t]) => `<button type="button" role="tab" data-mode="${m}" aria-selected="${m === st.mode}">${t}</button>`).join('')}</div>
    <div class="ix-grid2">
      <div class="ix-fig">
        <svg class="ix-plane" role="img" aria-label="Repère avec les courbes des fonctions exponentielle et logarithme"></svg>
        <p class="ix-legend" data-legend></p>
      </div>
      <div class="ix-controls"><div data-ctl></div><div data-out></div></div>
    </div>
    <div class="ix-below"><div data-guide></div><div data-qcm></div></div>`;
  const svg = body.querySelector('svg'), ctl = body.querySelector('[data-ctl]'), out = body.querySelector('[data-out]');
  const pl = plane(svg, VIEW);
  const gGrid = el('g', {}, svg), gCurves = el('g', {}, svg), gLines = el('g', {}, svg), gLab = el('g', {}, svg), gHandles = el('g', {}, svg);
  grid(gGrid, pl);

  // the point A on y = eˣ (mode exp) and the point B on y = ln x (mode ln) move along their curve
  const handles = [
    { id: 'A', label: 'Point A sur la courbe de exp', step: 0.1, at: () => [st.a, X.exp(st.a)], set: (p) => { st.a = clamp(snap(p[0], 0.1), -3.5, 1.9); }, hidden: () => st.mode !== 'exp', valuetext: () => `a = ${n(st.a)}` },
    { id: 'B', label: 'Point B sur la courbe de ln', cls: 'is-img', step: 0.25, at: () => [st.b, X.ln(st.b)], set: (p) => { st.b = clamp(snap(p[0], 0.25), 0.25, 6.75); }, hidden: () => st.mode !== 'ln', valuetext: () => `b = ${n(st.b)}` },
  ];
  // a keyboard step moves along the curve: only the abscissa counts
  const drag = draggable(svg, pl, gHandles, handles, () => update());

  function controls() {
    body.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mode === st.mode)));
    let h = '';
    if (st.mode === 'exp') {
      h += '<p class="ix-small">Fais glisser A sur la courbe (ou flèches gauche et droite). La pente de la tangente en A est exp′(a) ; compare-la à l’ordonnée de A.</p>';
      h += `<div class="ix-checks"><label><input type="checkbox" data-t="euler" ${st.euler ? 'checked' : ''}> Méthode d’Euler à partir de (0 ; 1)</label></div>`;
      h += `<div class="ix-seg" role="group" aria-label="Pas h de la méthode d’Euler">${STEPS.map((s) => `<button type="button" data-h="${s}" aria-pressed="${near(st.h, s)}">h = ${n(s)}</button>`).join('')}</div>`;
    } else if (st.mode === 'ln') {
      h += '<p class="ix-small">Fais glisser B sur la courbe de ln. Son symétrique A par rapport à la droite y = x est sur la courbe de exp.</p>';
      h += `<div class="ix-checks"><label><input type="checkbox" data-t="lnTangents" ${st.lnTangents ? 'checked' : ''}> Tangentes en A et en B</label></div>`;
    } else {
      h += `<label class="ix-field"><span><span>Base a</span><output data-o="base"></output></span><input type="range" data-r="base" min="0.1" max="10" step="0.1" value="${st.base}"></label>`;
      h += `<div class="ix-chips">${BASES.map((b, i) => `<button type="button" data-base="${i}">${b.t}</button>`).join('')}</div>`;
    }
    h += '<p><button type="button" class="ix-btn is-quiet" data-reset>Revenir au départ</button></p>';
    ctl.innerHTML = h;
    const o = ctl.querySelector('[data-o="base"]'); if (o) o.textContent = baseText(st.base);
    const leg = body.querySelector('[data-legend]');
    leg.innerHTML = st.mode === 'exp' ? '<span class="ix-sw src"></span>y = eˣ <span class="ix-sw img"></span>Euler'
      : st.mode === 'ln' ? '<span class="ix-sw src"></span>y = eˣ <span class="ix-sw img"></span>y = ln x'
        : '<span class="ix-sw src"></span>y = aˣ <span class="ix-sw img"></span>y = logₐ x';
  }
  body.addEventListener('click', (e) => {
    const m = e.target.closest('[data-mode]');
    if (m) { st.mode = m.dataset.mode; controls(); update(); return; }
    const hb = e.target.closest('[data-h]');
    if (hb) { st.h = Number(hb.dataset.h); st.euler = true; controls(); update(); return; }
    const bb = e.target.closest('[data-base]');
    if (bb) { st.base = BASES[Number(bb.dataset.base)].a; controls(); update(); return; }
    if (e.target.closest('[data-reset]')) { const mode = st.mode; st = defaults(); st.mode = mode; controls(); update(); }
  });
  body.addEventListener('input', (e) => {
    const r = e.target.dataset?.r, t = e.target.dataset?.t;
    if (r) { st[r] = Number(e.target.value); const o = ctl.querySelector(`[data-o="${r}"]`); if (o) o.textContent = baseText(st[r]); }
    else if (t) st[t] = e.target.checked;
    else return;
    update();
  });

  // ------------------------------------------------ drawing
  const seg = (p, q, cls) => { const [x1, y1] = pl.P(p), [x2, y2] = pl.P(q); el('line', { x1, y1, x2, y2, class: cls }, gLines); };
  const dot = (p, cls, r = 4) => { const [x, y] = pl.P(p); el('circle', { cx: x, cy: y, r, class: cls }, gLines); };
  const curve = (f, cls) => X.sample(f, VIEW.x0, VIEW.x1, VIEW.y0, VIEW.y1).forEach((c) => el('polyline', { points: c.map((p) => pl.P(p).map((v) => v.toFixed(2)).join(',')).join(' '), class: cls }, gCurves));
  // a line y = m x + p across the view
  const line = (m, p, cls) => seg([VIEW.x0, m * VIEW.x0 + p], [VIEW.x1, m * VIEW.x1 + p], cls);
  const bisector = () => seg([VIEW.y0, VIEW.y0], [VIEW.y1, VIEW.y1], 'ix-axisline is-second');

  function draw() {
    [gCurves, gLines, gLab].forEach((g) => g.replaceChildren());
    if (st.mode === 'exp') {
      curve(X.exp, 'ix-curve');
      label(gLab, pl, [1.85, 6.4], 'y = eˣ', '', -60, 0);
      if (st.euler) {
        const E = X.euler(st.h, VIEW.x0, 2);
        el('polyline', { points: E.map((p) => pl.P(p).map((v) => v.toFixed(2)).join(',')).join(' '), class: 'ix-curve is-euler' }, gCurves);
        if (st.h >= 0.25) E.forEach((p) => { if (p[1] <= VIEW.y1) dot(p, 'ix-pt is-img', 3); });
        dot([1, X.eulerAtOne(st.h)], 'ix-pt is-img', 5);
      }
      const t = X.expTangent(st.a), A = [st.a, X.exp(st.a)], T = [t.root, 0], H = [st.a, 0];
      line(t.slope, t.intercept, 'ix-tangent');
      seg(A, H, 'ix-link'); seg(T, H, 'ix-sub');
      dot(T, 'ix-centre'); label(gLab, pl, T, 'T', 'is-c', -6, 18); label(gLab, pl, H, 'H', '', 2, 18); label(gLab, pl, A, 'A', '', -16, -8);
    } else if (st.mode === 'ln') {
      bisector(); label(gLab, pl, [5.6, 5.6], 'y = x', '', 4, 14);
      curve(X.exp, 'ix-curve'); curve(X.ln, 'ix-curve is-two');
      label(gLab, pl, [1.85, 6.4], 'y = eˣ', '', -60, 0); label(gLab, pl, [6.5, X.ln(6.5)], 'y = ln x', 'is-img', -40, -12);
      const B = [st.b, X.ln(st.b)], A = X.mirror(B);
      seg(A, B, 'ix-link');
      if (st.lnTangents) { const tb = X.lnTangent(st.b), ta = X.expTangent(A[0]); line(tb.slope, tb.intercept, 'ix-tangent is-img'); line(ta.slope, ta.intercept, 'ix-tangent'); }
      dot(A, 'ix-pt', 6); label(gLab, pl, A, 'A', '', -16, -8); label(gLab, pl, B, 'B', 'is-img', 10, 16);
    } else {
      bisector();
      const a = st.base;
      if (near(a, 1, 1e-9)) curve(() => 1, 'ix-curve');
      else {
        curve((x) => X.powBase(a, x), 'ix-curve'); curve((x) => X.logBase(a, x), 'ix-curve is-two');
        dot([0, 1], 'ix-pt'); dot([1, 0], 'ix-pt is-img');
        if (a <= VIEW.y1) { dot([1, a], 'ix-pt'); label(gLab, pl, [1, a], `(1 ; ${baseText(a)})`, 'is-c', 8, -6); }
        if (a <= VIEW.x1) { dot([a, 1], 'ix-pt is-img'); label(gLab, pl, [a, 1], `(${baseText(a)} ; 1)`, 'is-img', 6, 18); }
      }
    }
    drag.draw();
  }

  // ------------------------------------------------ reading
  const table = (rows) => `<table class="ix-table"><tbody>${rows.map(([h, v]) => `<tr><th scope="row">${h}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;
  function readout() {
    const rows = [];
    if (st.mode === 'exp') {
      const a = st.a, t = X.expTangent(a), ea = X.exp(a);
      rows.push(['Point A', `A(${n(a)} ; e<sup>${n(a)}</sup>), e<sup>${n(a)}</sup> ${eqn(ea, 3)}`]);
      rows.push(['Pente en A', `exp′(${n(a)}) = e<sup>${n(a)}</sup> ${eqn(ea, 3)} : la pente est égale à l’ordonnée, car exp′ = exp`]);
      rows.push(['Tangente', near(a, 1) ? 'y = e<sup>1</sup> x, soit y = ex : elle passe par O' : `y = e<sup>${n(a)}</sup>(x${signed(1 - a)})${near(a, 0) ? ', soit y = x + 1' : ''}`]);
      rows.push(['Point T', `T(${n(t.root)} ; 0), et TH = 1 quel que soit a`]);
      if (st.euler) {
        const v = X.eulerAtOne(st.h), m = Math.round(1 / st.h);
        rows.push(['Euler en x = 1', `pas h = ${n(st.h)}, ${m} pas : (1 + ${n(st.h)})<sup>${m}</sup> ${eqn(v, 4)}, à comparer à e ${eqn(Math.E, 4)} (écart ${eqn(Math.E - v, 4)})`]);
        if (st.h >= 1) rows.push(['À gauche de 0', 'avec h = 1, le premier pas en arrière donne y = (1 − 1) × 1 = 0 : la méthode ne vaut que pour un petit pas']);
      }
      out.innerHTML = `<p class="ix-formula">exp′ = exp, exp(0) = 1</p>${table(rows)}`;
      return;
    }
    if (st.mode === 'ln') {
      const b = st.b, lb = X.ln(b);
      rows.push(['Point B', `B(${n(b)} ; ln ${n(b)}), ln ${n(b)} ${eqn(lb, 3)}`]);
      rows.push(['Point A', `A(ln ${n(b)} ; ${n(b)}), symétrique de B par rapport à y = x : e<sup>ln ${n(b)}</sup> = ${n(b)}`]);
      rows.push(['Pente en A', `exp′(ln ${n(b)}) = ${n(b)}`]);
      rows.push(['Pente en B', `ln′(${n(b)}) = 1/${n(b)} ${eqn(1 / b, 3)}`]);
      rows.push(['Produit des pentes', `${n(b)} × 1/${n(b)} = 1 : la symétrie échange les deux tangentes, d’où (ln x)′ = 1/x`]);
      rows.push(['Signe', near(b, 1) ? 'ln 1 = 0 : B est sur l’axe des abscisses' : b < 1 ? `0 &lt; ${n(b)} &lt; 1, donc ln ${n(b)} &lt; 0` : `${n(b)} > 1, donc ln ${n(b)} > 0`]);
      out.innerHTML = `<p class="ix-formula">y = ln x ⇔ x = eʸ (x > 0)</p>${table(rows)}`;
      return;
    }
    const a = st.base, A = baseText(a), P = baseP(a);
    if (near(a, 1, 1e-9)) {
      out.innerHTML = `<p class="ix-warn">Pour a = 1, aˣ = 1 pour tout x : la fonction est constante et log₁ n’est pas définie (ln 1 = 0). Choisis a ≠ 1.</p>`;
      return;
    }
    const la = X.ln(a);
    rows.push(['Définition', `${P}<sup>x</sup> = e<sup>x ln ${P}</sup>, ln ${P} ${eqn(la, 3)}`]);
    rows.push(['Sens de variation', la > 0 ? `a > 1 : ${P}<sup>x</sup> et log<sub>${A}</sub> sont strictement croissantes` : `0 &lt; a &lt; 1 : ${P}<sup>x</sup> et log<sub>${A}</sub> sont strictement décroissantes`]);
    rows.push(['Dérivée', `(${P}<sup>x</sup>)′ = ln ${P} · ${P}<sup>x</sup>`]);
    rows.push(['Logarithme', `log<sub>${A}</sub> x = ln x / ln ${P} ; log<sub>${A}</sub> 1 = 0, log<sub>${A}</sub> ${A} = 1`]);
    rows.push(['Exemples', `${P}<sup>3</sup> ${eqn(X.powBase(a, 3), 3)} ; log<sub>${A}</sub> 8 ${eqn(X.logBase(a, 8), 3)}`]);
    if (near(a, Math.E)) rows.push(['a = e', 'on retrouve exp et ln']);
    if (near(a, 10)) rows.push(['a = 10', 'log<sub>10</sub> est le logarithme décimal log']);
    if (a < 1) { const I = baseP(1 / a); rows.push(['Symétrie', `${P}<sup>x</sup> = ${I}<sup>−x</sup> : sa courbe est la symétrique de celle de ${I}<sup>x</sup> par rapport à l’axe des ordonnées`]); }
    out.innerHTML = `<p class="ix-formula">aˣ = e<sup>x ln a</sup> ; logₐ x = ln x / ln a</p>${table(rows)}`;
  }

  function update() { draw(); readout(); tasks.check(); }

  // ------------------------------------------------ guided activity and QCM
  const TASKS = [
    { title: 'Une pente de 1.', text: 'Dans « f′ = f », place A pour que la tangente en A ait une pente de 1.', go: () => { st.mode = 'exp'; st.a = 1.5; controls(); update(); }, goal: () => st.mode === 'exp' && near(st.a, 0), done: 'En a = 0, la pente vaut e⁰ = 1 : la tangente est y = x + 1. Comme exp′ = exp, la pente en A est toujours égale à l’ordonnée de A.', hint: 'La pente est égale à l’ordonnée eᵃ : cherche le point de la courbe à la hauteur 1.' },
    { title: 'Une tangente par l’origine.', text: 'Place A pour que la tangente en A passe par l’origine O.', go: () => { st.mode = 'exp'; st.a = -1; controls(); update(); }, goal: () => st.mode === 'exp' && near(st.a, 1), done: 'La tangente coupe l’axe des abscisses en T(a − 1 ; 0). Elle passe par O pour a = 1 : c’est y = ex.', hint: 'Regarde où est T par rapport à H : TH vaut toujours 1.' },
    { title: 'Euler s’approche de e.', text: 'Avec la méthode d’Euler, choisis un pas de plus en plus petit et regarde la valeur obtenue en x = 1.', go: () => { st.mode = 'exp'; st.euler = true; st.h = 1; controls(); update(); }, goal: () => st.mode === 'exp' && st.euler && near(st.h, 0.01), done: 'Avec h = 1/n, la valeur en 1 est (1 + 1/n)ⁿ : 2 ; 2,25 ; 2,4414 ; 2,5937 ; 2,7048. Elle tend vers e ≈ 2,7183.', hint: 'Le dernier bouton est h = 0,01.' },
    { title: 'Tangente parallèle à y = x.', text: 'Dans « ln, réciproque de exp », place B pour que la tangente en B soit parallèle à la droite y = x.', go: () => { st.mode = 'ln'; st.b = 4; st.lnTangents = true; controls(); update(); }, goal: () => st.mode === 'ln' && near(st.b, 1), done: 'ln′(b) = 1/b = 1 pour b = 1 : B(1 ; 0) et son symétrique A(0 ; 1), dont les tangentes y = x − 1 et y = x + 1 sont parallèles.', hint: 'La pente en B vaut 1/b.' },
    { title: 'Des pentes inverses.', text: 'Place B pour que la pente de la tangente en B soit 0,25. Que vaut la pente en A ?', go: () => { st.mode = 'ln'; st.b = 1; st.lnTangents = true; controls(); update(); }, goal: () => st.mode === 'ln' && near(st.b, 4), done: 'b = 4 : la pente en B est 1/4 et la pente en A(ln 4 ; 4) est e^(ln 4) = 4. Les tangentes sont symétriques par rapport à y = x, leurs pentes sont inverses.', hint: '1/b = 0,25 pour b = 4.' },
    { title: 'Retrouver la base.', text: 'Dans « Les fonctions aˣ et logₐ », trouve a pour que la courbe de y = aˣ passe par le point (3 ; 8).', go: () => { st.mode = 'base'; st.base = 3; controls(); update(); }, goal: () => st.mode === 'base' && near(st.base, 2), done: 'a³ = 8 donne a = 2 ; alors log₂ 8 = 3 : la courbe de log₂ passe par (8 ; 3), symétrique de (3 ; 8).', hint: 'Il faut a³ = 8.' },
    { title: 'Une base plus petite que 1.', text: 'Choisis a = 1/2. Compare les sens de variation avec ceux pour a = 2.', go: () => { st.mode = 'base'; st.base = 2; controls(); update(); }, goal: () => st.mode === 'base' && near(st.base, 0.5), done: 'ln(1/2) = −ln 2 < 0 : (1/2)ˣ = 2⁻ˣ et log<sub>1/2</sub> x = −log₂ x sont décroissantes. La courbe de (1/2)ˣ est la symétrique de celle de 2ˣ par rapport à l’axe des ordonnées.', hint: 'Le curseur à 0,5, ou le bouton « a = 1/2 ».' },
  ];
  const tasks = guide(body.querySelector('[data-guide]'), TASKS);
  qcm(body.querySelector('[data-qcm]'), QUESTIONS);

  controls();
  update();
  return { destroy() { host.replaceChildren(); }, state: () => st };
}
