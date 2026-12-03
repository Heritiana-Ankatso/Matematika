// The games arena of the Olympiad strategy « Jeux et stratégies gagnantes » (#olympiad/games): play one of the games
// of site/js/games-model.js against the computer, which plays perfectly, fallibly or at random; choose who starts,
// undo a move, and show the losing positions (the backward table, the cells of the board, the binary sum of Nim, the
// winning moves) to turn a lost game into a conjecture. Loaded on demand by site/js/olympiad.js; plain HTML controls
// (no canvas), so every move is a button reachable from the keyboard.
import { GAMES, LEVELS, gameById, settle, wins, winningMoves, computerMove, xor } from './games-model.js';

const E = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STRIP_MAX = 80;   // the backward table is drawn up to this many positions

export function mountGames(host, lang, opts = {}) {
  const en = lang === 'en', T = (fr, e) => (en ? e : fr), t = (p) => p[en ? 1 : 0];
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const s = { game: gameById(opts.game) || GAMES[0], q: null, pos: null, turn: 'me', first: 'me', level: 'perfect', reveal: false, log: [], timer: 0 };

  function newGame(given) {
    clearTimeout(s.timer);
    s.q = settle(s.game, given || s.q || {});
    s.pos = s.game.start(s.q); s.log = []; s.turn = s.first;
    draw(); if (s.turn === 'cpu') later();
  }
  const moves = () => s.game.moves(s.pos, s.q);
  const over = () => !moves().length;
  const winner = () => { const stuck = s.turn, wonStuck = !!s.game.winWhenStuck?.(s.pos, s.q); return wonStuck ? stuck : (stuck === 'me' ? 'cpu' : 'me'); };

  function play(m, who) {
    s.log.push({ who, label: m.label, before: s.pos }); s.pos = m.to; s.turn = who === 'me' ? 'cpu' : 'me';
    draw(); if (!over() && s.turn === 'cpu') later();
  }
  function later() { clearTimeout(s.timer); s.timer = setTimeout(() => { const m = computerMove(s.game, s.q, s.pos, s.level); if (m) play(m, 'cpu'); }, reduced ? 150 : 550); }
  function undo() {
    clearTimeout(s.timer);
    while (s.log.length) { const e = s.log.pop(); s.pos = e.before; if (e.who === 'me') break; }
    s.turn = 'me';
    // undoing to the start of a game the computer opened: it plays again
    if (!s.log.length && s.first === 'cpu') { draw(); later(); return; }
    draw();
  }

  // ---- markup
  const losing = (pos) => !wins(s.game, s.q, pos);
  const myTurn = () => s.turn === 'me' && !over();
  const goodIds = () => (s.reveal && !over() ? new Set(winningMoves(s.game, s.q, s.pos).map((m) => m.id)) : new Set());
  const moveBtn = (m, text, good, cls = 'btn secondary') => `<button type="button" class="${cls}${good.has(m.id) ? ' gm-good' : ''}" data-move="${E(m.id)}" aria-label="${E(t(m.label))}${good.has(m.id) ? E(T(' (coup gagnant)', ' (winning move)')) : ''}"${myTurn() ? '' : ' disabled'}>${text}</button>`;

  function setup() {
    const g = s.game;
    const field = (p) => p.choices
      ? `<label class="gm-field">${E(t(p.label))}<select data-param="${p.key}">${p.choices.map(([k, l]) => `<option value="${k}"${s.q[p.key] === k ? ' selected' : ''}>${E(t(l))}</option>`).join('')}</select></label>`
      : `<label class="gm-field">${E(t(p.label))}<input type="number" inputmode="numeric" data-param="${p.key}" min="${p.min}" max="${p.max}" value="${s.q[p.key]}"></label>`;
    const seg = (key, items) => items.map(([v, l]) => `<button type="button" class="seg" data-${key}="${v}" aria-pressed="${s[key] === v}">${E(l)}</button>`).join('');
    return `<div class="gm-setup">
<label class="gm-field gm-game">${T('Jeu', 'Game')}<select data-k="game">${GAMES.map((x) => `<option value="${x.id}"${x === g ? ' selected' : ''}>${E(t(x.title))}</option>`).join('')}</select></label>
${g.params.map(field).join('')}
<div class="gm-group" role="group" aria-label="${T('Qui commence', 'Who starts')}"><span>${T('Qui commence', 'Who starts')}</span>${seg('first', [['me', T('Vous', 'You')], ['cpu', T('L’ordinateur', 'The computer')]])}</div>
<div class="gm-group" role="group" aria-label="${T('Niveau de l’ordinateur', 'Computer level')}"><span>${T('L’ordinateur', 'The computer')}</span>${seg('level', LEVELS.map((l) => [l.id, t(l.label)]))}</div>
<label class="gm-check"><input type="checkbox" data-k="reveal"${s.reveal ? ' checked' : ''}> ${T('Montrer les positions perdantes', 'Show the losing positions')}</label>
<button type="button" class="btn primary" data-k="new">${T('Nouvelle partie', 'New game')}</button></div>`;
  }

  // the backward table of a one-number game: every position from 0 to the start, losing ones marked
  function strip(lo, hi) {
    if (!s.reveal || hi - lo > STRIP_MAX) return '';
    const cells = []; for (let v = lo; v <= hi; v++) cells.push(`<li class="${losing(v) ? 'gm-lose' : 'gm-win'}${v === s.pos ? ' gm-here' : ''}">${v}</li>`);
    return `<figure class="gm-table"><figcaption>${T('Table à rebours : en couleur, les positions perdantes pour celui qui doit jouer.', 'Backward table: coloured, the positions that lose for the player to move.')}</figcaption><ol>${cells.join('')}</ol></figure>`;
  }

  function board() {
    const g = s.game, ms = moves(), good = goodIds(), k = g.kind;
    if (k === 'pile') {
      return `<p class="gm-count"><strong>${s.pos}</strong> ${T(s.pos > 1 ? 'allumettes' : 'allumette', s.pos === 1 ? 'match' : 'matches')}</p><div class="gm-matches" aria-hidden="true">${'<i></i>'.repeat(s.pos)}</div>
<div class="gm-moves">${ms.map((m) => moveBtn(m, E(T('Retirer ', 'Take ') + (m.to === undefined ? '' : s.pos - m.to)), good)).join('')}</div>${strip(0, g.start(s.q))}`;
    }
    if (k === 'number') {
      const isMul = g.id === 'multiply';
      const label = (m) => (isMul ? `× ${m.to / s.pos}` : `− ${s.pos - m.to}`);
      return `<p class="gm-count"><strong>${s.pos}</strong>${isMul ? ` <span class="muted">${T('cible', 'target')} ${s.q.N}</span>` : ''}</p>
<div class="gm-moves">${ms.map((m) => moveBtn(m, E(label(m)), good)).join('')}</div>${isMul ? '' : strip(1, g.start(s.q))}`;
    }
    if (k === 'heaps') {
      const rows = s.pos.map((x, i) => `<div class="gm-heap"><span class="gm-heap-name">${T('Tas', 'Heap')} ${i + 1}</span><span class="gm-heap-n">${x}</span><span class="gm-tokens">${Array.from({ length: x }, (_, j) => moveBtn({ id: `h${i}:${j}`, label: [`tas ${i + 1} : laisser ${j}`, `heap ${i + 1}: leave ${j}`] }, '', good, 'gm-token')).join('')}</span>${s.reveal ? `<code class="gm-bin">${x.toString(2).padStart(4, '0')}</code>` : ''}</div>`).join('');
      const sum = xor(...s.pos);
      return `<p class="muted gm-help">${T('Cliquez un jeton : il part avec tous ceux qui sont à sa droite.', 'Click a counter: it goes with every counter to its right.')}</p>${rows}${s.reveal ? `<p class="gm-xor">${T('Somme sans retenue', 'Sum without carry')} <code>${sum.toString(2).padStart(4, '0')}</code> = ${sum}${sum ? '' : T(' : position perdante', ': losing position')}</p>` : ''}`;
    }
    if (k === 'grid') {
      // distances to the corner: the corner is drawn top right, the pawn moves right and up
      const [X, Y] = g.start(s.q), at = s.pos.join(','), byId = new Map(ms.map((m) => [m.id, m]));
      let html = '';
      for (let y = 0; y <= Y; y++) for (let c = 0; c <= X; c++) {
        const x = X - c, id = `${x},${y}`, m = byId.get(id), lose = s.reveal && losing([x, y]);
        const cls = `gm-cell${lose ? ' gm-lose' : ''}${id === at ? ' gm-here' : ''}${!x && !y ? ' gm-goal' : ''}`;
        html += m ? moveBtn(m, '', good, cls) : `<span class="${cls}">${id === at ? '●' : !x && !y ? '★' : ''}</span>`;
      }
      return `<div class="gm-board-grid" style="--cols:${X + 1}">${html}</div>`;
    }
    if (k === 'chomp') {
      const { m: R, n: C } = s.q, byId = new Map(ms.map((m) => [m.id, m]));
      let html = '';
      for (let r = R - 1; r >= 0; r--) for (let c = 0; c < C; c++) {
        const id = `${r},${c}`, there = c < s.pos[r], mv = byId.get(id);
        if (!there) html += '<span class="gm-cell gm-eaten"></span>';
        else if (!r && !c) html += `<span class="gm-cell gm-poison" title="${T('carré empoisonné', 'poisoned square')}">☠</span>`;
        else html += moveBtn(mv, '', good, 'gm-cell gm-choc');
      }
      return `<div class="gm-board-grid gm-chomp" style="--cols:${C}">${html}</div>`;
    }
    // the travelling token
    const { m: R, n: C } = s.q, byId = new Map(ms.map((m) => [m.id, m])), order = new Map();
    [...s.log.map((e) => e.before), s.pos].forEach((p, i) => order.set(p.at, i));
    let html = '';
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const k2 = r * C + c, mv = byId.get(`${r},${c}`), dark = (r + c) % 2 ? '' : ' gm-dark';
      if (mv) html += moveBtn(mv, '', good, `gm-cell${dark}`);
      else html += `<span class="gm-cell${dark}${k2 === s.pos.at ? ' gm-here' : ''}${order.has(k2) && k2 !== s.pos.at ? ' gm-seen' : ''}">${k2 === s.pos.at ? '●' : order.has(k2) ? order.get(k2) + 1 : ''}</span>`;
    }
    return `<div class="gm-board-grid gm-walk" style="--cols:${C}">${html}</div>`;
  }

  function status() {
    if (over()) {
      const w = winner();
      return w === 'me' ? T('Vous avez gagné. Pouvez-vous expliquer pourquoi ?', 'You won. Can you explain why?')
        : T('L’ordinateur a gagné. Rejouez, changez qui commence, ou montrez les positions perdantes.', 'The computer won. Play again, change who starts, or show the losing positions.');
    }
    const who = s.turn === 'me' ? T('À vous de jouer.', 'Your move.') : T('L’ordinateur joue…', 'The computer is playing…');
    if (!s.reveal) return who;
    return `${who} ${losing(s.pos) ? T('Position perdante pour celui qui doit jouer : tout coup laisse une position gagnante.', 'Losing position for the player to move: every move leaves a winning one.') : T('Position gagnante pour celui qui doit jouer : un coup marqué laisse une position perdante.', 'Winning position for the player to move: a marked move leaves a losing one.')}`;
  }

  function draw() {
    const focused = host.contains(document.activeElement) ? document.activeElement : null;
    const keep = focused && (focused.dataset.k ? `[data-k="${focused.dataset.k}"]` : focused.dataset.param ? `[data-param="${focused.dataset.param}"]` : focused.dataset.first ? `[data-first="${focused.dataset.first}"]` : focused.dataset.level ? `[data-level="${focused.dataset.level}"]` : focused.dataset.move ? 'move' : null);
    const lvl = LEVELS.find((l) => l.id === s.level);
    host.innerHTML = `<div class="gm-arena">${setup()}
<p class="gm-rule">${E(t(s.game.rule))} <span class="muted">${T(`Ordinateur ${E(t(lvl.label).toLowerCase())} : `, `${E(t(lvl.label))} computer: `)}${E(t(lvl.note))}.</span></p>
<div class="gm-board" data-kind="${s.game.kind}">${board()}</div>
<p class="gm-status" role="status">${E(status())}</p>
<div class="gm-actions"><button type="button" class="btn secondary" data-k="undo"${s.log.some((e) => e.who === 'me') ? '' : ' disabled'}>${T('Annuler mon dernier coup', 'Undo my last move')}</button>${over() ? `<button type="button" class="btn primary" data-k="again">${T('Rejouer', 'Play again')}</button>` : ''}</div>
${s.log.length ? `<details class="gm-log"><summary>${T('Déroulement de la partie', 'Moves so far')} (${s.log.length})</summary><ol>${s.log.map((e) => `<li>${e.who === 'me' ? T('Vous', 'You') : T('Ordinateur', 'Computer')} : ${E(t(e.label))}</li>`).join('')}</ol></details>` : ''}</div>`;
    if (keep) {
      const el = keep === 'move' ? host.querySelector('[data-move]:not(:disabled)') || host.querySelector('[data-k="again"]') || host.querySelector('.gm-status') : host.querySelector(keep);
      if (el) { if (el.classList.contains('gm-status')) el.tabIndex = -1; el.focus({ preventScroll: true }); }
    }
  }

  // ---- events (one listener each, on the host)
  const onClick = (e) => {
    const b = e.target.closest('button'); if (!b || !host.contains(b) || b.disabled) return;
    if (b.dataset.move) { const m = moves().find((x) => x.id === b.dataset.move); if (m && myTurn()) play(m, 'me'); return; }
    if (b.dataset.first) { s.first = b.dataset.first; newGame(); return; }
    if (b.dataset.level) { s.level = b.dataset.level; draw(); if (s.turn === 'cpu' && !over()) later(); return; }
    if (b.dataset.k === 'new' || b.dataset.k === 'again') newGame();
    else if (b.dataset.k === 'undo') undo();
  };
  const onChange = (e) => {
    const el = e.target;
    if (el.dataset.k === 'game') { s.game = gameById(el.value) || GAMES[0]; s.q = null; newGame({}); }
    else if (el.dataset.k === 'reveal') { s.reveal = el.checked; draw(); }
    else if (el.dataset.param) newGame({ ...s.q, [el.dataset.param]: el.value });
  };
  host.addEventListener('click', onClick); host.addEventListener('change', onChange);
  newGame(opts.q || {});

  return {
    // open a game from a problem of the strategy page
    select(id, q = {}) { const g = gameById(id); if (!g) return; s.game = g; s.q = null; newGame(q); },
    destroy() { clearTimeout(s.timer); host.removeEventListener('click', onClick); host.removeEventListener('change', onChange); host.innerHTML = ''; },
  };
}
