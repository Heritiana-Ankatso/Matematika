// Combinatorial games of the Olympiad strategy « Jeux et stratégies gagnantes » (site/js/olympiad-content.js, id
// games): the rules of each game, an exact solver (every position is losing or winning for the player to move) and the
// computer opponent at three levels. Pure: no DOM; site/js/games-arena.js draws the boards and tests/games.test.mjs
// checks every rule against the theorem the strategy states (Bachet, Bouton, Wythoff, Chomp, the travelling token...).
//
// A game: { id, kind, title, rule, params, start(q), moves(pos, q), key(pos), winWhenStuck?(pos, q) }.
// moves() lists { id, to, label } (label: [fr, en]); a player with no move loses (normal play), except where
// winWhenStuck says otherwise (misère: no match left means the other player took the last one).
const P = (fr, en) => [fr, en];
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const num = (key, fr, en, min, max, def) => ({ key, label: P(fr, en), min, max, def });

// a pile of matches from which the move removes one of the amounts allowed (misère: taking the last one loses)
const take = (allowed) => (n, q) => allowed(q).filter((j) => j <= n).map((j) => ({ id: `take:${j}`, to: n - j, label: P(`retirer ${j}`, `take ${j}`) }));
const pile = (id, title, rule, params, allowed, extra = {}) => ({
  id, kind: 'pile', title, rule, params, start: (q) => q.n, moves: take(allowed), key: String, ...extra,
});

const powersOf4 = (n) => { const out = []; for (let p = 1; p <= n; p *= 4) out.push(p); return out; };
const divisorsBelow = (n) => range(1, Math.max(0, n - 1)).filter((d) => n % d === 0);

export const GAMES = [
  pile('bachet', P('Bachet : retirer de 1 à k', 'Bachet: take 1 to k'),
    P('Un tas de n allumettes. À son tour, on en retire de 1 à k. Celui qui prend la dernière gagne.', 'A pile of n matches. On your turn, take 1 to k of them. Whoever takes the last one wins.'),
    [num('n', 'Allumettes', 'Matches', 1, 60, 21), num('k', 'Retrait maximal k', 'Most taken, k', 2, 9, 3)], (q) => range(1, q.k)),
  pile('misere', P('Bachet misère : le dernier perd', 'Misère Bachet: the last one loses'),
    P('Même jeu, mais celui qui prend la dernière allumette perd.', 'Same game, but whoever takes the last match loses.'),
    [num('n', 'Allumettes', 'Matches', 1, 60, 21), num('k', 'Retrait maximal k', 'Most taken, k', 2, 9, 3)], (q) => range(1, q.k),
    { winWhenStuck: (n) => n === 0 }),
  pile('sub134', P('Retirer 1, 3 ou 4', 'Take 1, 3 or 4'),
    P('Un tas de n allumettes. À son tour, on en retire 1, 3 ou 4. Celui qui prend la dernière gagne.', 'A pile of n matches. On your turn, take 1, 3 or 4 of them. Whoever takes the last one wins.'),
    [num('n', 'Allumettes', 'Matches', 1, 60, 23)], () => [1, 3, 4]),
  pile('powers4', P('Retirer une puissance de 4', 'Take a power of 4'),
    P('Un tas de n allumettes. À son tour, on en retire 1, 4, 16 ou 64. Celui qui prend la dernière gagne.', 'A pile of n matches. On your turn, take 1, 4, 16 or 64 of them. Whoever takes the last one wins.'),
    [num('n', 'Allumettes', 'Matches', 1, 80, 31)], (q) => powersOf4(q.n)),
  {
    id: 'divisors', kind: 'number', title: P('Le jeu des diviseurs', 'The divisor game'),
    rule: P('Un entier n est au tableau. À son tour, on choisit un diviseur d < n de n et on remplace n par n-d. Celui qui ne peut plus jouer perd.', 'An integer n is on the board. On your turn, pick a divisor d<n of n and replace n by n-d. Whoever cannot move loses.'),
    params: [num('n', 'Nombre de départ', 'Starting number', 1, 200, 36)], start: (q) => q.n, key: String,
    moves: (n) => divisorsBelow(n).map((d) => ({ id: `minus:${d}`, to: n - d, label: P(`soustraire ${d}`, `subtract ${d}`) })),
  },
  {
    id: 'multiply', kind: 'number', title: P('Le jeu multiplicatif', 'The multiplication game'),
    rule: P('On part de 1. À son tour, on multiplie le nombre par un entier de 2 à 9. Le premier qui atteint ou dépasse N gagne.', 'Start from 1. On your turn, multiply the number by an integer from 2 to 9. The first to reach or pass N wins.'),
    params: [num('N', 'Cible N', 'Target N', 2, 5000, 1000)], start: () => 1, key: String,
    // a number that reached N is a finished game: the player to move there has lost
    moves: (v, q) => (v >= q.N ? [] : range(2, 9).map((d) => ({ id: `times:${d}`, to: v * d, label: P(`multiplier par ${d}`, `multiply by ${d}`) }))),
  },
  {
    id: 'nim', kind: 'heaps', title: P('Nim à trois tas', 'Three-heap Nim'),
    rule: P('Trois tas de jetons. À son tour, on retire au moins un jeton, dans un seul tas. Celui qui prend le dernier jeton gagne.', 'Three heaps of counters. On your turn, take at least one counter, from one heap only. Whoever takes the last counter wins.'),
    params: [num('a', 'Tas 1', 'Heap 1', 0, 15, 4), num('b', 'Tas 2', 'Heap 2', 0, 15, 5), num('c', 'Tas 3', 'Heap 3', 0, 15, 6)],
    start: (q) => [q.a, q.b, q.c], key: (h) => h.join(','),
    moves: (h) => h.flatMap((x, i) => range(0, x - 1).map((v) => ({ id: `h${i}:${v}`, to: h.map((y, j) => (j === i ? v : y)), label: P(`tas ${i + 1} : laisser ${v}`, `heap ${i + 1}: leave ${v}`) }))),
  },
  {
    id: 'rook', kind: 'grid', title: P('Course vers le coin', 'Race to the corner'),
    rule: P('Un pion sur un quadrillage. À son tour, on l’avance d’autant de cases qu’on veut, vers la droite ou vers le haut (pas les deux). Celui qui l’amène dans le coin marqué gagne.', 'A pawn on a grid. On your turn, move it any number of squares, right or up (not both). Whoever brings it to the marked corner wins.'),
    params: [num('x', 'Cases à droite', 'Squares to the right', 0, 11, 7), num('y', 'Cases vers le haut', 'Squares up', 0, 11, 7)],
    start: (q) => [q.x, q.y], key: (p) => p.join(','),
    moves: ([x, y]) => [...range(0, x - 1).map((v) => [v, y]), ...range(0, y - 1).map((v) => [x, v])].map(cellMove),
  },
  {
    id: 'wythoff', kind: 'grid', title: P('Le jeu de Wythoff', 'Wythoff’s game'),
    rule: P('Une dame d’échecs sur un quadrillage. À son tour, on l’avance vers la droite, vers le haut ou en diagonale vers le haut et la droite, d’autant de cases qu’on veut. Celui qui l’amène dans le coin gagne. (C’est le jeu à deux tas où l’on peut aussi retirer le même nombre de jetons des deux tas.)', 'A chess queen on a grid. On your turn, move it right, up, or diagonally up and right, any number of squares. Whoever brings it to the corner wins. (This is the two-heap game where you may also take the same number of counters from both heaps.)'),
    params: [num('x', 'Cases à droite', 'Squares to the right', 0, 14, 9), num('y', 'Cases vers le haut', 'Squares up', 0, 14, 12)],
    start: (q) => [q.x, q.y], key: (p) => p.join(','),
    moves: ([x, y]) => [...range(0, x - 1).map((v) => [v, y]), ...range(0, y - 1).map((v) => [x, v]), ...range(1, Math.min(x, y)).map((d) => [x - d, y - d])].map(cellMove),
  },
  {
    id: 'chomp', kind: 'chomp', title: P('Chomp, la tablette empoisonnée', 'Chomp, the poisoned bar'),
    rule: P('Une tablette de chocolat dont le carré en bas à gauche est empoisonné. À son tour, on choisit un carré et on le mange avec tous ceux qui sont au-dessus et à droite. On n’a pas le droit de manger le carré empoisonné : celui qui ne peut plus jouer perd.', 'A chocolate bar whose bottom left square is poisoned. On your turn, pick a square and eat it with every square above it and to its right. The poisoned square may not be eaten: whoever cannot move loses.'),
    params: [num('m', 'Lignes', 'Rows', 1, 6, 4), num('n', 'Colonnes', 'Columns', 1, 9, 7)],
    // rows bottom to top, each by its length (a staircase: lengths never grow going up)
    start: (q) => Array(q.m).fill(q.n), key: (L) => L.join(','),
    moves: (L) => L.flatMap((len, r) => range(0, len - 1).filter((c) => r || c).map((c) => ({ id: `${r},${c}`, to: L.map((l, s) => (s >= r ? Math.min(l, c) : l)), label: P(`manger la case ligne ${r + 1}, colonne ${c + 1}`, `eat the square in row ${r + 1}, column ${c + 1}`) }))),
  },
  {
    id: 'walk', kind: 'walk', title: P('Le jeton voyageur', 'The travelling token'),
    rule: P('Un jeton sur un quadrillage. À son tour, on le déplace sur une case voisine par un côté, jamais encore visitée (la case de départ compte comme visitée). Celui qui ne peut plus bouger perd.', 'A token on a grid. On your turn, move it to a square sharing a side, never visited before (the starting square counts as visited). Whoever cannot move loses.'),
    params: [num('m', 'Lignes', 'Rows', 2, 4, 3), num('n', 'Colonnes', 'Columns', 2, 5, 3),
      { key: 'from', label: P('Départ', 'Start'), choices: [['corner', P('un coin', 'a corner')], ['next', P('à côté d’un coin', 'next to a corner')], ['centre', P('au centre', 'in the middle')]], def: 'corner' }],
    start: (q) => { const c = q.from === 'next' ? [0, 1] : q.from === 'centre' ? [Math.floor((q.m - 1) / 2), Math.floor((q.n - 1) / 2)] : [0, 0]; const at = c[0] * q.n + c[1]; return { at, seen: 2 ** at }; },
    key: (p) => `${p.at}:${p.seen}`,
    moves: (p, q) => {
      const r = Math.floor(p.at / q.n), c = p.at % q.n;
      return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([i, j]) => i >= 0 && j >= 0 && i < q.m && j < q.n)
        .map(([i, j]) => i * q.n + j).filter((k) => !(Math.floor(p.seen / 2 ** k) % 2))
        .map((k) => ({ id: `${Math.floor(k / q.n)},${k % q.n}`, to: { at: k, seen: p.seen + 2 ** k }, label: P(`aller ligne ${Math.floor(k / q.n) + 1}, colonne ${k % q.n + 1}`, `go to row ${Math.floor(k / q.n) + 1}, column ${k % q.n + 1}`) }));
    },
  },
];

function cellMove([x, y]) { return { id: `${x},${y}`, to: [x, y], label: P(`aller en (${x}, ${y})`, `go to (${x}, ${y})`) }; }

export const gameById = (id) => GAMES.find((g) => g.id === id);

// the parameters of a game, completed with defaults and kept inside their bounds
export function settle(game, given = {}) {
  const q = {};
  for (const p of game.params) {
    const v = given[p.key];
    if (p.choices) q[p.key] = p.choices.some(([k]) => k === v) ? v : p.def;
    else { const x = Math.round(Number(v)); q[p.key] = Number.isFinite(x) && v !== '' && v !== null && v !== undefined ? Math.max(p.min, Math.min(p.max, x)) : p.def; }
  }
  return q;
}

// ---- the solver: memoised by game and parameters
const memo = new Map();
const table = (game, q) => { const k = `${game.id}|${JSON.stringify(q)}`; if (!memo.has(k)) { if (memo.size > 40) memo.clear(); memo.set(k, new Map()); } return memo.get(k); };

// true when the player to move from pos wins with perfect play
export function wins(game, q, pos) {
  const t = table(game, q);
  const go = (p) => {
    const k = game.key(p);
    if (t.has(k)) return t.get(k);
    const ms = game.moves(p, q);
    const w = ms.length ? ms.some((m) => !go(m.to)) : !!game.winWhenStuck?.(p, q);
    t.set(k, w); return w;
  };
  return go(pos);
}

// the moves that leave the opponent in a losing position
export const winningMoves = (game, q, pos) => game.moves(pos, q).filter((m) => !wins(game, q, m.to));

export const LEVELS = [
  { id: 'perfect', label: P('Parfait', 'Perfect'), skill: 1, note: P('joue toujours un coup gagnant quand il en existe un', 'always plays a winning move when there is one') },
  { id: 'fallible', label: P('Faillible', 'Fallible'), skill: 0.6, note: P('joue juste trois fois sur cinq, au hasard sinon', 'plays right three times out of five, at random otherwise') },
  { id: 'beginner', label: P('Débutant', 'Beginner'), skill: 0, note: P('joue au hasard', 'plays at random') },
];

// the computer's move: a winning move with probability skill (when one exists), otherwise any legal move
export function computerMove(game, q, pos, level = 'perfect', rnd = Math.random) {
  const ms = game.moves(pos, q); if (!ms.length) return null;
  const skill = (LEVELS.find((l) => l.id === level) || LEVELS[0]).skill;
  const good = ms.filter((m) => !wins(game, q, m.to));
  const pool = good.length && rnd() < skill ? good : ms;
  return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))];
}

// ---- what the theorems of the strategy say (checked against the solver in tests/games.test.mjs)
export const phi = (1 + Math.sqrt(5)) / 2;
export const xor = (...h) => h.reduce((a, b) => a ^ b, 0);
export const wythoffPairs = (count) => range(0, count).map((n) => [Math.floor(n * phi), Math.floor(n * phi * phi)]);
export const multiplyLoser = (N) => { for (let p = 1; p < N; p *= 18) if (9 * p < N && N <= 18 * p) return true; return false; };
