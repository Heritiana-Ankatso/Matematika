// The games of the Olympiad strategy « Jeux et stratégies gagnantes » (site/js/games-model.js, games-arena.js): the
// exact solver agrees with every theorem the strategy states and proves (Bachet and its misère version, take 1, 3 or 4,
// powers of 4, the divisor game, the multiplication game, Bouton's theorem for Nim, the race to the corner, Wythoff and
// the golden ratio, Chomp in two rows and by strategy stealing, the travelling token), every answer printed in the
// solutions is recomputed, the computer levels behave as described, and every problem's game opens in the arena.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, LEVELS, gameById, settle, wins, winningMoves, computerMove, xor, wythoffPairs, multiplyLoser, phi } from '../site/js/games-model.js';
import { STRATEGIES } from '../site/js/olympiad-content.js';

const W = (id, q, pos) => { const g = gameById(id), s = settle(g, q); return wins(g, s, pos === undefined ? g.start(s) : pos); };
const firstMoves = (id, q) => { const g = gameById(id), s = settle(g, q); return winningMoves(g, s, g.start(s)).map((m) => m.id).sort(); };

test('every game is complete in both languages, with valid defaults and legal moves', () => {
  assert.equal(new Set(GAMES.map((g) => g.id)).size, GAMES.length);
  for (const g of GAMES) {
    for (const x of [g.title, g.rule, ...g.params.map((p) => p.label)]) assert.ok(x.length === 2 && x.every((s) => s.trim() && !/[–—]/.test(s)), g.id);
    const q = settle(g, {}), ms = g.moves(g.start(q), q);
    assert.ok(ms.length > 0, `${g.id}: no move at the start`);
    assert.equal(new Set(ms.map((m) => m.id)).size, ms.length, `${g.id}: duplicate move ids`);
    for (const m of ms) assert.ok(m.label.length === 2, g.id);
  }
  // parameters are clamped and defaulted
  assert.deepEqual(settle(gameById('bachet'), { n: 999, k: 'x' }), { n: 60, k: 3 });
  assert.equal(settle(gameById('walk'), { from: 'nowhere' }).from, 'corner');
});

test('piles: Bachet, misère, take 1, 3 or 4, powers of 4, divisors', () => {
  for (let k = 2; k <= 9; k++) for (let n = 0; n <= 60; n++) {
    assert.equal(W('bachet', { n, k }, n), n % (k + 1) !== 0, `bachet ${n} ${k}`);
    if (n >= 1) assert.equal(W('misere', { n, k }, n), n % (k + 1) !== 1, `misère ${n} ${k}`);
  }
  for (let n = 0; n <= 60; n++) assert.equal(W('sub134', { n }, n), ![0, 2].includes(n % 7), `1,3,4: ${n}`);
  assert.deepEqual([...Array(15).keys()].filter((n) => !W('sub134', { n: 14 }, n)), [0, 2, 7, 9, 14]);
  for (let n = 0; n <= 80; n++) assert.equal(W('powers4', { n }, n), ![0, 2].includes(n % 5), `powers of 4: ${n}`);
  for (let n = 1; n <= 200; n++) assert.equal(W('divisors', { n }, n), n % 2 === 0, `divisors: ${n}`);
  // the solved example: 21 matches, take one
  assert.deepEqual(firstMoves('bachet', { n: 21, k: 3 }), ['take:1']);
  // 2026 with 1, 3 or 4 (the solution's two moves), checked on the residue since the pile is capped in the arena
  assert.equal(2026 % 7, 3);
  assert.deepEqual(firstMoves('sub134', { n: 59 }).sort(), ['take:1', 'take:3']);   // 59 = 7 × 8 + 3
});

test('the multiplication game: the criterion for every N up to 5000, and 4, 5 or 6 for N = 1000', () => {
  for (let N = 2; N <= 5000; N++) assert.equal(W('multiply', { N }), !multiplyLoser(N), `N = ${N}`);
  assert.deepEqual(firstMoves('multiply', { N: 1000 }), ['times:4', 'times:5', 'times:6']);
});

test('Nim: Bouton’s theorem on three heaps up to 15, and the answers of the problem', () => {
  const g = gameById('nim'), q = settle(g, { a: 15, b: 15, c: 15 });
  for (let a = 0; a <= 15; a++) for (let b = 0; b <= 15; b++) for (let c = 0; c <= 15; c++) assert.equal(wins(g, q, [a, b, c]), xor(a, b, c) !== 0, `${a},${b},${c}`);
  assert.ok(!W('nim', { a: 3, b: 5, c: 6 }));
  assert.deepEqual(firstMoves('nim', { a: 4, b: 5, c: 6 }), ['h0:3', 'h1:2', 'h2:1']);
  assert.deepEqual(firstMoves('nim', { a: 7, b: 9, c: 11 }), ['h0:2']);
});

test('grids: the race to the corner is the diagonal; Wythoff’s losing positions are the golden pairs', () => {
  const r = gameById('rook'), rq = settle(r, { x: 11, y: 11 });
  for (let x = 0; x <= 11; x++) for (let y = 0; y <= 11; y++) assert.equal(wins(r, rq, [x, y]), x !== y);
  const w = gameById('wythoff'), wq = settle(w, { x: 14, y: 14 });
  const golden = new Set(wythoffPairs(14).flatMap(([a, b]) => [`${a},${b}`, `${b},${a}`]));
  for (let x = 0; x <= 14; x++) for (let y = 0; y <= 14; y++) assert.equal(wins(w, wq, [x, y]), !golden.has(`${x},${y}`), `${x},${y}`);
  // (a) of the problem, and the gap b_n - a_n = n
  assert.deepEqual(wythoffPairs(6), [[0, 0], [1, 2], [3, 5], [4, 7], [6, 10], [8, 13], [9, 15]]);
  wythoffPairs(300).forEach(([a, b], n) => assert.equal(b - a, n));
  // (b) every integer from 1 to 2000 appears exactly once among the floors of n phi and n phi squared
  const seen = new Map(); wythoffPairs(1300).slice(1).forEach(([a, b]) => [a, b].forEach((v) => seen.set(v, (seen.get(v) || 0) + 1)));
  for (let N = 1; N <= 2000; N++) assert.equal(seen.get(N), 1, `N = ${N}`);
  // (d): (100, 162) is losing, and from (100, 160) the only winning move takes 3 from both heaps
  assert.equal(Math.floor(62 * phi), 100); assert.equal(Math.floor(62 * phi * phi), 162);
  assert.ok(!wins(w, settle(w, {}), [100, 162]));
  const big = { ...settle(w, {}), x: 100, y: 160 };   // beyond the arena's bounds, solved directly
  assert.deepEqual(winningMoves(w, big, [100, 160]).map((m) => m.id), ['97,157']);
});

test('Chomp: the first player wins every rectangle; two rows lose exactly when b = t + 1; the square answer works', () => {
  const g = gameById('chomp');
  for (let m = 1; m <= 6; m++) for (let n = 1; n <= 9; n++) if (m * n > 1) assert.ok(W('chomp', { m, n }), `${m} × ${n}`);
  const q2 = settle(g, { m: 2, n: 9 });
  for (let b = 1; b <= 9; b++) for (let t = 0; t <= b; t++) assert.equal(wins(g, q2, [b, t]), b !== t + 1, `(${b}, ${t})`);
  // the square n × n: eating row 2, column 2 leaves an L with equal arms, a losing position for the opponent
  for (let n = 2; n <= 6; n++) {
    const q = settle(g, { m: n, n }), L = [n, ...Array(n - 1).fill(1)];
    assert.ok(winningMoves(g, q, g.start(q)).some((mv) => mv.id === '1,1' && mv.to.join() === L.join()), `square ${n}`);
  }
});

test('the travelling token: domino pairing decides every case of the problem', () => {
  for (let m = 2; m <= 4; m++) for (let n = 2; n <= 5; n++) {
    if ((m * n) % 2 === 0) for (const from of ['corner', 'next', 'centre']) assert.ok(W('walk', { m, n, from }), `${m} × ${n} from ${from}`);
    else { assert.ok(!W('walk', { m, n, from: 'corner' }), `${m} × ${n} corner`); assert.ok(W('walk', { m, n, from: 'next' }), `${m} × ${n} next`); }
  }
});

test('the computer: perfect always wins a winning position, the beginner sometimes errs, every move is legal', () => {
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const g of GAMES) {
    const q = settle(g, {});
    // perfect against perfect from a winning start: the player to move wins
    let pos = g.start(q), mover = 0, guard = 0;
    const startWins = wins(g, q, pos);
    while (g.moves(pos, q).length && guard++ < 500) {
      const m = computerMove(g, q, pos, 'perfect', rnd);
      assert.ok(g.moves(pos, q).some((x) => x.id === m.id), `${g.id}: illegal move`);
      pos = m.to; mover = 1 - mover;
    }
    const loser = g.winWhenStuck?.(pos, q) ? 1 - mover : mover;
    assert.equal(loser === 1, startWins, `${g.id}: perfect play did not keep the win`);
  }
  // from a winning Bachet position, the beginner leaves a winning position to its opponent at least once in 200 tries
  const b = gameById('bachet'), bq = settle(b, {});
  const misses = Array.from({ length: 200 }, () => wins(b, bq, computerMove(b, bq, 21, 'beginner', rnd).to)).filter(Boolean).length;
  assert.ok(misses > 0 && misses < 200, `beginner misses ${misses}`);
  assert.equal(LEVELS.length, 3);
  assert.equal(computerMove(b, bq, 0, 'perfect'), null);
});

test('the strategy « Jeux » opens a playable game from each of its problems, and the arena renders', async () => {
  const s = STRATEGIES.find((x) => x.id === 'games');
  assert.equal(s.widget, 'games');
  for (const p of s.problems) {
    assert.ok(p.game && gameById(p.game.id), `${p.title[0]}: no game`);
    const g = gameById(p.game.id), q = settle(g, p.game.q);
    for (const [k, v] of Object.entries(p.game.q || {})) assert.equal(q[k], v, `${p.title[0]}: parameter ${k} out of bounds`);
  }
  const { olympiadPage } = await import('../site/js/olympiad.js');
  for (const L of [0, 1]) {
    const html = olympiadPage('games', (x) => x[L]);
    assert.ok(html.includes('data-olymp-games'));
    assert.equal((html.match(/data-play-game=/g) || []).length, s.problems.length);
  }
});
