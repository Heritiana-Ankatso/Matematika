// Animated solution of the sum and product puzzle, a pure function of (step, progress): the map of all pairs (x, y), then the
// pairs kept by each sentence of the dialogue. Sam (who knows the sum) and Paula (who knows the product) stand on either
// side of the map and say their sentence in a bubble as the pairs it rules out fade away. See common/player.js.
import { P, ez, mid } from "../common/helpers.js";
import { colour, svgEl, makeCtx } from "../common/kit.js";
import { makePerson, posePerson } from "../common/person.js";
import { makeBubble, poseBubble } from "../common/bubble.js";
import { spSteps, spSolution } from "./maths.js";

export const diagram = {
  size: [520, 300],
  steps: (q) => { const st = spSteps(q.N), s = spSolution(q.N); return [
    P(`Tous les couples 1 < x < y avec x + y ≤ ${q.N} : ${st[0].length} points.`, `All pairs 1 < x < y with x + y ≤ ${q.N}: ${st[0].length} dots.`),
    P(`Paula ne sait pas : son produit a plusieurs décompositions. Il reste ${st[1].length} couples.`, `Paula doesn’t know: her product has several splits. ${st[1].length} pairs remain.`),
    P(`Sam savait : toutes les décompositions de sa somme ont un produit ambigu. Il reste ${st[2].length} couples, sur quelques sommes seulement.`, `Sam knew: every split of his sum has an ambiguous product. ${st[2].length} pairs remain, on a few sums only.`),
    P(`Paula sait maintenant : parmi ses décompositions, une seule a une somme permise. Il reste ${st[3].length} couples.`, `Paula now knows: among her splits only one has an allowed sum. ${st[3].length} pairs remain.`),
    s ? P(`Sam sait aussi : sa somme n’a plus qu’une décomposition, (${s[0]} ; ${s[1]}). Les nombres sont ${s[0]} et ${s[1]}.`, `Sam knows too: his sum has a single split left, (${s[0]}, ${s[1]}). The numbers are ${s[0]} and ${s[1]}.`) : P("Aucun couple ne survit : le dialogue est impossible avec cette borne. Réponse 0.", "No pair survives: the dialogue is impossible with this bound. Answer 0."),
  ]; },
};

// who speaks at each step (0 Sam, 1 Paula) and what they say
const SAYS = [null, [1, ["Je ne connais pas les nombres.", "I don’t know the numbers."]], [0, ["Je savais que tu ne savais pas.", "I knew you didn’t."]], [1, ["Alors maintenant, je sais !", "Then now I know!"]], [0, ["Moi aussi !", "So do I!"]]];
const MAP = { x0: 112, x1: 408, y0: 270, y1: 36 };

export const scene = {
  mount(c, q) {
    svgEl("rect", { x: 0, y: 0, width: 520, height: 300, fill: "color-mix(in srgb, var(--object-ink) 5%, var(--surface))" }, c.svg);
    svgEl("rect", { x: MAP.x0 - 14, y: MAP.y1 - 16, width: MAP.x1 - MAP.x0 + 28, height: MAP.y0 - MAP.y1 + 30, rx: 8, fill: "var(--surface)", stroke: "var(--line-strong)" }, c.svg);
    const map = svgEl("g", {}, c.svg);
    const people = [makePerson(c.svg, { fill: `color-mix(in srgb, ${colour(1)} 70%, var(--surface))`, look: 1, size: 1.2 }), makePerson(c.svg, { fill: `color-mix(in srgb, ${colour(3)} 70%, var(--surface))`, look: 3, size: 1.2 })];
    const names = [c.text(48, 284, "Sam", { ...mid, class: "sol-small", "font-weight": 700 }), c.text(472, 284, "Paula", { ...mid, class: "sol-small", "font-weight": 700 })];
    const tags = [c.text(48, 297, c.t("la somme", "the sum"), { ...mid, "font-size": 9, fill: "var(--ink)" }), c.text(472, 297, c.t("le produit", "the product"), { ...mid, "font-size": 9, fill: "var(--ink)" })];
    const bubble = makeBubble(c.svg);
    return { map, people, names, tags, bubble, ctx: makeCtx(map, c.t("fr", "en")), L: c.t(0, 1) };
  },
  update(S, s, p, q) {
    S.map.replaceChildren();
    drawMap(S.ctx, s, p, q);
    const say = SAYS[s], at = [[48, 268], [472, 268]];
    S.people.forEach((P0, i) => {
      const talking = say && say[0] === i, listening = say && say[0] !== i;
      posePerson(P0, { x: at[i][0], y: at[i][1], facing: i ? -1 : 1, gaze: [1, -0.3], reach: talking ? 0.8 * Math.min(1, p * 4) : 0, reachAngle: -10, mood: talking ? (Math.sin(p * 40) > 0 ? "grin" : "o") : listening ? "o" : s === 4 && p > 0.7 ? "grin" : "smile", hop: s === 4 && p > 0.7 ? Math.min(1, (p - 0.7) / 0.3) : 0, breathe: 6 * p + i, blink: Math.abs(Math.sin(9 * p + i * 2)) > 0.997 ? 1 : 0 });
    });
    const appear = say ? Math.min(1, p * 8) * (1 - Math.max(0, (p - 0.85) / 0.15)) : 0;
    poseBubble(S.bubble, say ? { x: at[say[0]][0] + (say[0] ? -62 : 62), y: 172, text: say[1][S.L], appear } : { x: 0, y: 0, text: "", appear: 0 });
  },
};

// The map of the pairs still possible after each sentence (drawn into the scene's map group every frame).
function drawMap(c, s, p, q) {
    const N = q.N, st = spSteps(N), xmax = Math.floor((N - 1) / 2), ymax = N - 2;
    const PX = (v) => MAP.x0 + ((v - 2) / (xmax - 2 || 1)) * (MAP.x1 - MAP.x0), PY = (v) => MAP.y0 - ((v - 3) / (ymax - 3 || 1)) * (MAP.y0 - MAP.y1);
    const now = new Set(st[s].map(String)), prev = new Set(st[Math.max(0, s - 1)].map(String)), r = N > 120 ? 1.1 : 1.8;
    // the first two sets have thousands of pairs: draw their region (the triangle of the constraints), dots from step 2 on
    if (s <= 1) {
      c.path(`M${PX(2)},${PY(3)} L${PX(xmax)},${PY(N - xmax)} L${PX(2)},${PY(ymax)} Z`, { fill: `color-mix(in srgb, ${colour(0)} ${s ? 22 : 32}%, var(--surface))`, stroke: "var(--ink)", "stroke-width": 1.2 });
      c.text(PX(2) + 70, PY(ymax) + 60, `${st[s].length} ${c.t("couples", "pairs")}`, { class: "sol-line" });
    }
    for (const pt of s <= 1 ? [] : s === 2 ? st[2] : st[s - 1]) {
      const k = String(pt), on = now.has(k), was = prev.has(k);
      if (!was && !on) continue;
      const a = on ? 1 : 1 - ez(p);
      c.circ(PX(pt[0]), PY(pt[1]), on && s >= 3 ? r * 2.2 : r, { fill: on ? colour(0) : "var(--muted)", opacity: a });
    }
    c.text(MAP.x1 + 8, MAP.y0 + 4, "x", { ...mid, class: "sol-small" }); c.text(MAP.x0 - 6, MAP.y1 - 4, "y", { ...mid, class: "sol-small" });
    const sol = spSolution(N);
    if (s === 4 && sol) { c.circ(PX(sol[0]), PY(sol[1]), 9, { fill: "none", stroke: "var(--ink)", "stroke-width": 2 }); c.text(MAP.x1 - 40, MAP.y1 + 24, String(sol[0] * sol[1]), { ...mid, class: "sol-hot" }); }
    if (s === 4 && !sol) c.text(MAP.x1 - 40, MAP.y1 + 24, "0", { ...mid, class: "sol-hot" });
}
