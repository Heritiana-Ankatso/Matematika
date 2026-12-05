// Pure maths of the experiment `screening`: a screening test drawn as areas in the unit square. The population is the square; the
// left column of width P(M) holds the sick people, the right column the others; in each column the shaded top is the share
// that tests positive: P_M(+) (the sensitivity) on the left, P_{M̄}(+) (the false positive rate) on the right. The state holds
// whole percentages {p, se, fp}, so every probability is a multiple of 1/10000. No DOM.
export const LIMITS = { p: [1, 99], se: [0, 100], fp: [0, 100] };
export function model(s) {
  const pM = s.p / 100, se = s.se / 100, fp = s.fp / 100;
  const sickPos = (s.p * s.se) / 10000, wellPos = ((100 - s.p) * s.fp) / 10000;   // P(M ∩ +), P(M̄ ∩ +)
  const pos = sickPos + wellPos;                                                 // P(+), law of total probability
  const sickNeg = (s.p * (100 - s.se)) / 10000, wellNeg = ((100 - s.p) * (100 - s.fp)) / 10000;
  return {
    pM, se, fp, sickPos, wellPos, sickNeg, wellNeg, pos,
    sickGivenPos: pos > 0 ? sickPos / pos : null,            // P_+(M)
    wellGivenNeg: sickNeg + wellNeg > 0 ? wellNeg / (sickNeg + wellNeg) : null,   // P_−(M̄)
  };
}
export const quantities = {
  positive: (s) => model(s).pos,
  sickGivenPos: (s) => model(s).sickGivenPos,
};
export const quantity = (name, s) => quantities[name](s);
