// Practice items for the laboratory and the gallery (batch 4). Pure: no DOM, no clock, no randomness.
//
//   labItems()                 every item (numeric readings, orderings, matchings, constructions)
//   itemsOfExperiment(id)      the items of one laboratory experiment (`#lab/<id>`)
//   itemsOfExhibit(id)         the items of one gallery exhibit (`#gallery/<id>`)
//   SOURCES                    where each item comes from: { lab, mission? } or { gallery }
//
// Each item states itself fully in text (the data, the question, the form of the answer, the unit and the rounding); the
// figure of the experiment only helps. The expected answers are computed here from the maths of the experiment (its pure
// model where there is one) and are recomputed by a second method in tests/practice-lab.test.mjs. Every item passes
// `clarityIssues` with an empty list (same test). A reading with a tolerance tells it in the statement ("à 0,01 près").
import * as FW from '../lab/models/ferris-wheel.js';
import { secretaryProbability, montyExact, benfordProbability } from '../lab/models/inference.js';
import * as ST from '../lab/models/statistics.js';
import { constructItems } from './lab-construct.js';

const P = (fr, en) => ({ fr, en });
/** A plain decimal text of x rounded to k places (never an exponent). */
const D = (x, k = 6) => { const s = x.toFixed(k); return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s; };
const comma = (s) => String(s).replace('.', ',');
const near = (tol, unit) => P(`Écris un nombre (décimal ou fraction) ; une valeur à ${comma(tol)} près${unit ? ` (en ${unit})` : ''} est acceptée.`,
  `Write a number (decimal or fraction); a value within ${tol}${unit ? ` (in ${unit})` : ''} is accepted.`);
const whole = P('Écris un nombre entier, par exemple 12.', 'Write a whole number, for example 12.');
const exactFrac = P('Écris un nombre entier, une fraction ou un décimal exact, par exemple 3/4 ou 0,75.', 'Write a whole number, a fraction or an exact decimal, for example 3/4 or 0.75.');

export const SOURCES = {};
const items = [];
function add(item, source) { items.push(item); SOURCES[item.id] = source; }
function num(id, source, { stem, format, expl, answer, tol, unit, data }) {
  const item = { id, kind: 'number', source: source.lab ? 'lab' : 'gallery', answer: String(answer), stem, format, expl };
  if (tol != null) item.tol = String(tol);
  if (unit) item.unit = unit;
  if (data) item.data = data;
  add(item, source);
}

// ---------------------------------------------------------------- laboratory: numeric readings
num('lab-quadratic-vertex', { lab: 'quadratic', mission: 'read' }, {
  stem: P('La fonction \\(f\\) est définie par \\(f(x)=2x^2-8x+6\\). Quelle est l’ordonnée \\(\\beta\\) du sommet de sa parabole, c’est-à-dire la valeur minimale de \\(f\\) ?',
    'The function \\(f\\) is defined by \\(f(x)=2x^2-8x+6\\). What is the ordinate \\(\\beta\\) of the vertex of its parabola, that is the minimum value of \\(f\\)?'),
  format: P('Écris un nombre entier (il peut être négatif).', 'Write a whole number (it may be negative).'),
  answer: (() => { const a = 2, b = -8, c = 6, al = -b / (2 * a); return a * al * al + b * al + c; })(),
  expl: P('\\(\\alpha=-b/(2a)=2\\) et \\(\\beta=f(2)=8-16+6=-2\\).', '\\(\\alpha=-b/(2a)=2\\) and \\(\\beta=f(2)=8-16+6=-2\\).'),
});
num('lab-trig-sin150', { lab: 'trig', mission: 'read' }, {
  stem: P('Dans le cercle trigonométrique, un point correspond à un angle de \\(150^\\circ\\) (soit \\(5\\pi/6\\) radians). Quelle est la valeur de \\(\\sin 150^\\circ\\) ?',
    'On the unit circle, a point corresponds to an angle of \\(150^\\circ\\) (that is \\(5\\pi/6\\) radians). What is the value of \\(\\sin 150^\\circ\\)?'),
  format: exactFrac, answer: '1/2',
  expl: P('\\(\\sin 150^\\circ=\\sin(180^\\circ-30^\\circ)=\\sin 30^\\circ=\\tfrac12\\).', '\\(\\sin 150^\\circ=\\sin(180^\\circ-30^\\circ)=\\sin 30^\\circ=\\tfrac12\\).'),
});
num('lab-sequences-geom', { lab: 'sequences', mission: 'formula' }, {
  stem: P('La suite géométrique \\((u_n)\\) a pour premier terme \\(u_0=3\\) et pour raison \\(q=2\\). Que vaut \\(u_5\\), sachant que \\(u_n=u_0\\times q^n\\) ?',
    'The geometric sequence \\((u_n)\\) has first term \\(u_0=3\\) and common ratio \\(q=2\\). What is \\(u_5\\), given that \\(u_n=u_0\\times q^n\\)?'),
  format: whole, answer: 3 * 2 ** 5,
  expl: P('\\(u_5=3\\times2^5=3\\times32=96\\).', '\\(u_5=3\\times2^5=3\\times32=96\\).'),
});
num('lab-derivative-slope', { lab: 'derivative', mission: 'slope' }, {
  stem: P('Pour la fonction \\(f(x)=x^2\\), le taux d’accroissement entre \\(x=3\\) et \\(x=3+h\\) vaut \\(\\dfrac{f(3+h)-f(3)}{h}\\). Quelle est la pente de la tangente à la parabole au point d’abscisse \\(3\\), c’est-à-dire la valeur de \\(f\'(3)\\) ?',
    'For the function \\(f(x)=x^2\\), the rate of change between \\(x=3\\) and \\(x=3+h\\) is \\(\\dfrac{f(3+h)-f(3)}{h}\\). What is the slope of the tangent to the parabola at the point of abscissa \\(3\\), that is the value of \\(f\'(3)\\)?'),
  format: whole, answer: 6,
  expl: P('\\(\\dfrac{(3+h)^2-9}{h}=6+h\\), qui tend vers \\(6\\) quand \\(h\\) tend vers \\(0\\).', '\\(\\dfrac{(3+h)^2-9}{h}=6+h\\), which tends to \\(6\\) as \\(h\\) tends to \\(0\\).'),
});
num('lab-integral-area', { lab: 'integral', mission: 'area' }, {
  stem: P('Quelle est l’aire exacte du domaine compris entre l’axe des abscisses, la courbe de \\(y=x^2\\) et les droites \\(x=1\\) et \\(x=2\\), c’est-à-dire \\(\\displaystyle\\int_1^2 x^2\\,dx\\) ? On donne \\(\\int_a^b x^2\\,dx=\\dfrac{b^3-a^3}{3}\\).',
    'What is the exact area of the region between the x-axis, the curve \\(y=x^2\\) and the lines \\(x=1\\) and \\(x=2\\), that is \\(\\displaystyle\\int_1^2 x^2\\,dx\\)? You are given \\(\\int_a^b x^2\\,dx=\\dfrac{b^3-a^3}{3}\\).'),
  format: P('Écris une fraction ou un décimal ; une valeur à 0,005 près est acceptée.', 'Write a fraction or a decimal; a value within 0.005 is accepted.'),
  answer: '7/3', tol: '0.005',
  expl: P('\\(\\dfrac{2^3-1^3}{3}=\\dfrac73\\approx2{,}333\\).', '\\(\\dfrac{2^3-1^3}{3}=\\dfrac73\\approx2.333\\).'),
});
num('lab-vectors-det', { lab: 'vectors', mission: 'read' }, {
  stem: P('Dans un repère orthonormé, les vecteurs \\(\\vec u\\) et \\(\\vec v\\) ont pour coordonnées \\(\\vec u(2\\,;\\,-1)\\) et \\(\\vec v(1\\,;\\,3)\\). Calcule le déterminant \\(\\det(\\vec u,\\vec v)=u_xv_y-u_yv_x\\).',
    'In an orthonormal frame, the vectors \\(\\vec u\\) and \\(\\vec v\\) have coordinates \\(\\vec u(2\\,;\\,-1)\\) and \\(\\vec v(1\\,;\\,3)\\). Compute the determinant \\(\\det(\\vec u,\\vec v)=u_xv_y-u_yv_x\\).'),
  format: whole, answer: 2 * 3 - (-1) * 1,
  expl: P('\\(2\\times3-(-1)\\times1=6+1=7\\).', '\\(2\\times3-(-1)\\times1=6+1=7\\).'),
});
num('lab-statistics-q3', { lab: 'statistics', mission: 'read' }, {
  stem: P('Une série statistique compte les sept valeurs \\(1;\\ 2;\\ 4;\\ 5;\\ 7;\\ 8;\\ 12\\). On utilise la convention du lycée : le troisième quartile \\(Q_3\\) est la plus petite valeur de la série telle qu’au moins \\(75\\,\\%\\) des valeurs lui soient inférieures ou égales. Quelle est la valeur de \\(Q_3\\) ?',
    'A data set has the seven values \\(1;\\ 2;\\ 4;\\ 5;\\ 7;\\ 8;\\ 12\\). Use the French lycée convention: the third quartile \\(Q_3\\) is the smallest value of the set such that at least \\(75\\,\\%\\) of the values are less than or equal to it. What is the value of \\(Q_3\\)?'),
  format: whole, answer: ST.quantile([1, 2, 4, 5, 7, 8, 12], 0.75),
  expl: P('\\(0{,}75\\times7=5{,}25\\), on arrondit au rang \\(6\\) : \\(Q_3\\) est la sixième valeur, \\(8\\).', '\\(0.75\\times7=5.25\\), rounded up to rank \\(6\\): \\(Q_3\\) is the sixth value, \\(8\\).'),
});
num('lab-complex-modulus', { lab: 'complex', mission: 'read' }, {
  stem: P('On donne les nombres complexes \\(z=1{,}5+2\\mathrm{i}\\) et \\(t=2\\mathrm{i}\\). Quel est le module du produit, \\(|z\\times t|\\) ?',
    'Given the complex numbers \\(z=1.5+2\\mathrm{i}\\) and \\(t=2\\mathrm{i}\\), what is the modulus of the product, \\(|z\\times t|\\)?'),
  format: whole, answer: Math.hypot(1.5, 2) * 2,
  expl: P('\\(|z|=\\sqrt{1{,}5^2+2^2}=2{,}5\\), \\(|t|=2\\), donc \\(|zt|=|z||t|=5\\).', '\\(|z|=\\sqrt{1.5^2+2^2}=2.5\\), \\(|t|=2\\), so \\(|zt|=|z||t|=5\\).'),
});
num('lab-line-intercept', { lab: 'line', mission: 'read' }, {
  stem: P('Dans un repère orthonormé, la droite \\((AB)\\) passe par \\(A(-1\\,;\\,4)\\) et \\(B(3\\,;\\,-2)\\). Quelle est son ordonnée à l’origine \\(p\\), sachant que \\(y=mx+p\\) ?',
    'In an orthonormal frame, the line \\((AB)\\) goes through \\(A(-1\\,;\\,4)\\) and \\(B(3\\,;\\,-2)\\). What is its y-intercept \\(p\\), given that \\(y=mx+p\\)?'),
  format: exactFrac, answer: (() => { const m = (-2 - 4) / (3 + 1); return 4 - m * -1; })(),
  expl: P('\\(m=\\dfrac{-2-4}{3-(-1)}=-\\dfrac32\\) et \\(p=y_A-mx_A=4-\\tfrac32=\\tfrac52\\).', '\\(m=\\dfrac{-2-4}{3-(-1)}=-\\dfrac32\\) and \\(p=y_A-mx_A=4-\\tfrac32=\\tfrac52\\).'),
});
num('lab-exponential-u5', { lab: 'exponential', mission: 'sequence' }, {
  stem: P('La suite \\((u_n)\\) est définie par \\(u_n=1{,}5\\times2^n\\) pour tout entier \\(n\\ge0\\). Calcule \\(u_5\\).', 'The sequence \\((u_n)\\) is defined by \\(u_n=1.5\\times2^n\\) for every integer \\(n\\ge0\\). Compute \\(u_5\\).'),
  format: whole, answer: 1.5 * 2 ** 5,
  expl: P('\\(u_5=1{,}5\\times32=48\\).', '\\(u_5=1.5\\times32=48\\).'),
});
num('lab-cobweb-fixed', { lab: 'cobweb', mission: 'fixed' }, {
  stem: P('Soit \\(f(x)=0{,}75x+1{,}5\\). Un point fixe \\(\\ell\\) de \\(f\\) est une solution de \\(f(\\ell)=\\ell\\). Quelle est la valeur de \\(\\ell\\) ?',
    'Let \\(f(x)=0.75x+1.5\\). A fixed point \\(\\ell\\) of \\(f\\) is a solution of \\(f(\\ell)=\\ell\\). What is the value of \\(\\ell\\)?'),
  format: whole, answer: 1.5 / (1 - 0.75),
  expl: P('\\(0{,}75\\ell+1{,}5=\\ell\\) donne \\(0{,}25\\ell=1{,}5\\), donc \\(\\ell=6\\).', '\\(0.75\\ell+1.5=\\ell\\) gives \\(0.25\\ell=1.5\\), so \\(\\ell=6\\).'),
});
num('lab-matrix-det', { lab: 'matrix', mission: 'read' }, {
  stem: P('La matrice \\(M=\\begin{pmatrix}2&1\\\\-1&2\\end{pmatrix}\\) a pour colonnes \\((2\\,;\\,-1)\\) et \\((1\\,;\\,2)\\). Calcule son déterminant \\(ad-bc\\), avec \\(a=2\\), \\(b=1\\), \\(c=-1\\), \\(d=2\\).',
    'The matrix \\(M=\\begin{pmatrix}2&1\\\\-1&2\\end{pmatrix}\\) has columns \\((2\\,;\\,-1)\\) and \\((1\\,;\\,2)\\). Compute its determinant \\(ad-bc\\), with \\(a=2\\), \\(b=1\\), \\(c=-1\\), \\(d=2\\).'),
  format: whole, answer: 2 * 2 - 1 * -1,
  expl: P('\\(2\\times2-1\\times(-1)=4+1=5\\).', '\\(2\\times2-1\\times(-1)=4+1=5\\).'),
});
num('lab-space-lines-t', { lab: 'space-lines', mission: 'meet' }, {
  stem: P('Dans l’espace muni d’un repère orthonormé, la droite \\(d\\) est l’ensemble des points \\(M(t)=(-2+2t\\,;\\,-1+t\\,;\\,t)\\) et le plan \\(\\mathcal P\\) a pour équation \\(x+y+2z-7=0\\). Pour quelle valeur de \\(t\\) le point \\(M(t)\\) appartient-il au plan ?',
    'In space with an orthonormal frame, the line \\(d\\) is the set of points \\(M(t)=(-2+2t\\,;\\,-1+t\\,;\\,t)\\) and the plane \\(\\mathcal P\\) has equation \\(x+y+2z-7=0\\). For which value of \\(t\\) does the point \\(M(t)\\) lie in the plane?'),
  format: whole, answer: 2,
  expl: P('\\((-2+2t)+(-1+t)+2t-7=5t-10=0\\), donc \\(t=2\\).', '\\((-2+2t)+(-1+t)+2t-7=5t-10=0\\), so \\(t=2\\).'),
});
num('lab-tiles-hole', { lab: 'tiles', mission: 'det' }, {
  stem: P('Dans un repère orthonormé, le bord du triangle suit le vecteur \\(\\vec u(8\\,;\\,3)\\) et celui du trapèze suit \\(\\vec v(5\\,;\\,2)\\). Calcule \\(\\det(\\vec u,\\vec v)=8\\times2-3\\times5\\), l’aire du trou laissé entre les deux pièces, en unités d’aire.',
    'In an orthonormal frame, the edge of the triangle follows the vector \\(\\vec u(8\\,;\\,3)\\) and that of the trapezium follows \\(\\vec v(5\\,;\\,2)\\). Compute \\(\\det(\\vec u,\\vec v)=8\\times2-3\\times5\\), the area of the hole left between the two pieces, in square units.'),
  format: whole, answer: 8 * 2 - 3 * 5,
  expl: P('\\(16-15=1\\) unité d’aire.', '\\(16-15=1\\) square unit.'),
});
num('lab-euler-primes', { lab: 'euler-primes', mission: 'square' }, {
  stem: P('On pose \\(f(n)=n^2+n+41\\). Le nombre \\(f(40)=40^2+40+41\\) est le carré d’un entier. Quel est cet entier ?',
    'Let \\(f(n)=n^2+n+41\\). The number \\(f(40)=40^2+40+41\\) is the square of an integer. What is that integer?'),
  format: whole, answer: Math.round(Math.sqrt(40 * 40 + 40 + 41)),
  expl: P('\\(f(40)=1\\,600+40+41=1\\,681=41^2\\).', '\\(f(40)=1{,}600+40+41=1{,}681=41^2\\).'),
});
num('lab-fermat-k', { lab: 'fermat', mission: 'euler' }, {
  stem: P('Euler savait que tout diviseur premier de \\(2^{32}+1\\) s’écrit \\(64k+1\\) avec \\(k\\) entier. Le nombre \\(641\\) est un tel diviseur. Quelle est la valeur de l’entier \\(k\\) tel que \\(641=64k+1\\) ?',
    'Euler knew that every prime divisor of \\(2^{32}+1\\) has the form \\(64k+1\\) with \\(k\\) an integer. The number \\(641\\) is such a divisor. What is the value of the integer \\(k\\) such that \\(641=64k+1\\)?'),
  format: whole, answer: (641 - 1) / 64,
  expl: P('\\(64k=640\\), donc \\(k=10\\).', '\\(64k=640\\), so \\(k=10\\).'),
});
num('lab-circle-regions-7', { lab: 'circle-regions', mission: 'seven' }, {
  stem: P('On place \\(7\\) points sur un cercle, en position générale (jamais trois cordes concourantes), et on trace les \\(21\\) cordes. Elles se coupent en \\(35\\) points à l’intérieur du cercle (un par choix de \\(4\\) points). Chaque corde ajoute une région, plus une région par croisement. Combien de régions le disque est-il découpé en tout, en partant de \\(1\\) région sans corde ?',
    'Seven points are placed on a circle in general position (no three chords concurrent), and the \\(21\\) chords are drawn. They cross at \\(35\\) points inside the circle (one for each choice of \\(4\\) points). Each chord adds one region, plus one region per crossing. How many regions is the disc cut into in total, starting from \\(1\\) region with no chord?'),
  format: whole, answer: 1 + 21 + 35,
  expl: P('\\(1+21+35=57\\) régions.', '\\(1+21+35=57\\) regions.'),
});
num('lab-buffon-theory', { lab: 'buffon', mission: 'theory' }, {
  stem: P('Dans l’expérience de Buffon, une aiguille de longueur \\(L=0{,}5\\) tombe sur un parquet dont les lames sont séparées par une distance \\(d=1\\). Comme \\(L\\le d\\), la probabilité qu’elle coupe une ligne est \\(\\dfrac{2L}{\\pi d}\\). Calcule cette probabilité.',
    'In Buffon’s experiment a needle of length \\(L=0.5\\) falls on a floor whose lines are a distance \\(d=1\\) apart. Since \\(L\\le d\\), the probability that it crosses a line is \\(\\dfrac{2L}{\\pi d}\\). Compute this probability.'),
  format: near('0,001', ''), answer: D(2 * 0.5 / (Math.PI * 1)), tol: '0.001',
  expl: P('\\(\\dfrac{2\\times0{,}5}{\\pi}=\\dfrac1\\pi\\approx0{,}3183\\).', '\\(\\dfrac{2\\times0.5}{\\pi}=\\dfrac1\\pi\\approx0.3183\\).'),
});
num('lab-bertrand-midpoint', { lab: 'bertrand', mission: 'midpoint' }, {
  stem: P('On choisit une corde d’un cercle de rayon \\(1\\) en prenant son milieu au hasard, uniformément dans le disque. La corde est plus longue que \\(\\sqrt3\\) exactement quand son milieu est à une distance du centre inférieure à \\(\\tfrac12\\). Quelle est la probabilité de cet événement ?',
    'A chord of a circle of radius \\(1\\) is chosen by taking its midpoint at random, uniformly in the disc. The chord is longer than \\(\\sqrt3\\) exactly when its midpoint is at a distance from the centre less than \\(\\tfrac12\\). What is the probability of this event?'),
  format: exactFrac, answer: '1/4',
  expl: P('Rapport des aires : \\(\\dfrac{\\pi(1/2)^2}{\\pi\\times1^2}=\\dfrac14\\).', 'Ratio of areas: \\(\\dfrac{\\pi(1/2)^2}{\\pi\\times1^2}=\\dfrac14\\).'),
});
num('lab-fair-division-own', { lab: 'fair-division', mission: 'read' }, {
  stem: P('Une personne A évalue trois tiers d’un gâteau avec les poids \\(2\\), \\(3\\) et \\(1\\) (dans l’ordre). La valeur d’un morceau pour A est la part de son poids dans le total des poids. Quelle est la valeur, pour A, du premier tiers (poids \\(2\\)) ?',
    'A person A values three thirds of a cake with the weights \\(2\\), \\(3\\) and \\(1\\) (in order). The value of a piece for A is the share of its weight in the total of the weights. What is the value, for A, of the first third (weight \\(2\\))?'),
  format: exactFrac, answer: '1/3',
  expl: P('Total \\(2+3+1=6\\), donc \\(\\dfrac26=\\dfrac13\\).', 'Total \\(2+3+1=6\\), so \\(\\dfrac26=\\dfrac13\\).'),
});
num('lab-secretary-4-1', { lab: 'secretary', mission: 'read' }, {
  stem: P('Quatre candidats arrivent dans un ordre aléatoire. On refuse le premier, puis on choisit le premier candidat meilleur que tous ceux déjà vus (\\(n=4\\) candidats, \\(r=1\\) refus initial). Quelle est la probabilité de choisir le meilleur des quatre ? La formule est \\(\\dfrac rn\\sum_{j=r}^{n-1}\\dfrac1j\\).',
    'Four candidates arrive in random order. The first is rejected, then the first candidate better than all those already seen is chosen (\\(n=4\\) candidates, \\(r=1\\) initial rejection). What is the probability of choosing the best of the four? The formula is \\(\\dfrac rn\\sum_{j=r}^{n-1}\\dfrac1j\\).'),
  format: P('Écris une fraction ou un décimal ; une valeur à 0,001 près est acceptée.', 'Write a fraction or a decimal; a value within 0.001 is accepted.'),
  answer: '11/24', tol: '0.001',
  expl: P('\\(\\dfrac14\\left(1+\\dfrac12+\\dfrac13\\right)=\\dfrac14\\times\\dfrac{11}6=\\dfrac{11}{24}\\approx0{,}458\\).', '\\(\\dfrac14\\left(1+\\dfrac12+\\dfrac13\\right)=\\dfrac14\\times\\dfrac{11}6=\\dfrac{11}{24}\\approx0.458\\).'),
});
num('lab-benford-1', { lab: 'benford', mission: 'read' }, {
  stem: P('La loi de Benford donne au premier chiffre \\(d\\) la probabilité \\(\\log_{10}\\!\\left(1+\\dfrac1d\\right)\\). Quelle est la probabilité que le premier chiffre soit \\(1\\) ?',
    'Benford’s law gives the first digit \\(d\\) the probability \\(\\log_{10}\\!\\left(1+\\dfrac1d\\right)\\). What is the probability that the first digit is \\(1\\)?'),
  format: near('0,001', ''), answer: D(benfordProbability(1)), tol: '0.001',
  expl: P('\\(\\log_{10}2\\approx0{,}301\\).', '\\(\\log_{10}2\\approx0.301\\).'),
});
num('lab-baker-se', { lab: 'baker', mission: 'read' }, {
  stem: P('Une boulangère pèse \\(n=100\\) pains dont les masses ont un écart type \\(\\sigma=20\\) g, sans erreur de mesure. L’erreur standard de la moyenne vaut \\(\\dfrac{\\sigma}{\\sqrt n}\\). Combien vaut-elle, en grammes ?',
    'A baker weighs \\(n=100\\) loaves whose masses have standard deviation \\(\\sigma=20\\) g, with no measurement error. The standard error of the mean is \\(\\dfrac{\\sigma}{\\sqrt n}\\). What is it, in grams?'),
  format: whole, unit: 'g', answer: 20 / Math.sqrt(100),
  expl: P('\\(\\dfrac{20}{\\sqrt{100}}=\\dfrac{20}{10}=2\\) g.', '\\(\\dfrac{20}{\\sqrt{100}}=\\dfrac{20}{10}=2\\) g.'),
});
num('lab-birthdays-2', { lab: 'birthdays', mission: 'read' }, {
  stem: P('Deux personnes ont chacune leur anniversaire un jour choisi au hasard parmi \\(365\\) jours équiprobables. Quelle est la probabilité qu’elles aient le même jour ?',
    'Two people each have a birthday on a day chosen at random from \\(365\\) equally likely days. What is the probability that they share the same day?'),
  format: near('0,0001', ''), answer: '1/365', tol: '0.0001',
  expl: P('\\(\\dfrac1{365}\\approx0{,}00274\\).', '\\(\\dfrac1{365}\\approx0.00274\\).'),
});
num('lab-monty-switch', { lab: 'monty', mission: 'read' }, {
  stem: P('Dans le problème de Monty Hall, il y a trois portes dont une cache la voiture. Tu choisis une porte, l’animateur, qui sait où est la voiture, ouvre une autre porte vide, puis tu changes de porte. Quelle est la probabilité de gagner la voiture ?',
    'In the Monty Hall problem there are three doors and one hides the car. You choose a door, the host, who knows where the car is, opens another empty door, then you switch doors. What is the probability of winning the car?'),
  format: exactFrac, answer: '2/3',
  expl: P('Tu gagnes en changeant exactement quand ton premier choix était faux : \\(\\dfrac23\\).', 'Switching wins exactly when your first choice was wrong: \\(\\dfrac23\\).'),
});
num('lab-monte-carlo-pi', { lab: 'monte-carlo-pi', mission: 'spread' }, {
  stem: P('On estime \\(\\pi\\) avec \\(N=1\\,000\\) points tirés au hasard dans un carré de côté \\(1\\), par \\(4H/N\\) où \\(H\\) compte les points dans le quart de disque. L’écart type de cette estimation vaut \\(4\\sqrt{\\dfrac{p(1-p)}{N}}\\) avec \\(p=\\dfrac\\pi4\\). Calcule-le.',
    'We estimate \\(\\pi\\) with \\(N=1{,}000\\) random points in a square of side \\(1\\), by \\(4H/N\\) where \\(H\\) counts the points in the quarter disc. The standard deviation of this estimate is \\(4\\sqrt{\\dfrac{p(1-p)}{N}}\\) with \\(p=\\dfrac\\pi4\\). Compute it.'),
  format: near('0,0005', ''), answer: D(4 * Math.sqrt((Math.PI / 4) * (1 - Math.PI / 4) / 1000)), tol: '0.0005',
  expl: P('\\(4\\sqrt{0{,}7854\\times0{,}2146/1\\,000}\\approx0{,}0519\\).', '\\(4\\sqrt{0.7854\\times0.2146/1{,}000}\\approx0.0519\\).'),
});
num('lab-monte-carlo-lake', { lab: 'monte-carlo-lake', mission: 'spread' }, {
  stem: P('Un lac carré de \\(36\\ \\text{km}^2\\) est dans un carré de \\(100\\ \\text{km}^2\\). On tire \\(N=1\\,000\\) points au hasard dans le grand carré. L’écart type de l’estimation de l’aire du lac vaut \\(100\\sqrt{\\dfrac{p(1-p)}{N}}\\) avec \\(p=0{,}36\\), en km². Calcule-le.',
    'A square lake of \\(36\\ \\text{km}^2\\) lies in a square of \\(100\\ \\text{km}^2\\). \\(N=1{,}000\\) points are drawn at random in the large square. The standard deviation of the estimate of the lake’s area is \\(100\\sqrt{\\dfrac{p(1-p)}{N}}\\) with \\(p=0.36\\), in km². Compute it.'),
  format: near('0,005', 'km²'), unit: 'km²', answer: D(100 * Math.sqrt(0.36 * 0.64 / 1000)), tol: '0.005',
  expl: P('\\(100\\sqrt{0{,}36\\times0{,}64/1\\,000}\\approx1{,}518\\) km².', '\\(100\\sqrt{0.36\\times0.64/1{,}000}\\approx1.518\\) km².'),
});
num('lab-monte-carlo-walk', { lab: 'monte-carlo-walk', mission: 'read' }, {
  stem: P('Un jeu part de \\(0\\) et gagne ou perd \\(1\\) point à chaque tour avec la même probabilité \\(\\tfrac12\\). Il s’arrête dès que le score atteint \\(+10\\) ou \\(-2\\). Quelle est la probabilité de s’arrêter sur \\(+10\\) ? (La formule de la ruine du joueur donne \\(\\dfrac{0-(-2)}{10-(-2)}\\).)',
    'A game starts at \\(0\\) and wins or loses \\(1\\) point each round with the same probability \\(\\tfrac12\\). It stops as soon as the score reaches \\(+10\\) or \\(-2\\). What is the probability of stopping at \\(+10\\)? (The gambler’s ruin formula gives \\(\\dfrac{0-(-2)}{10-(-2)}\\).)'),
  format: P('Écris une fraction ou un décimal ; une valeur à 0,005 près est acceptée.', 'Write a fraction or a decimal; a value within 0.005 is accepted.'),
  answer: '1/6', tol: '0.005',
  expl: P('\\(\\dfrac{2}{12}=\\dfrac16\\approx0{,}17\\).', '\\(\\dfrac{2}{12}=\\dfrac16\\approx0.17\\).'),
});
num('lab-double-pendulum-energy', { lab: 'double-pendulum', mission: 'energy' }, {
  stem: P('Deux masses \\(m_1=m_2=1\\) kg sont suspendues au repos, vers le bas, par deux tiges de longueurs \\(l_1=l_2=1\\) m, avec \\(g=9{,}81\\) m/s². Le zéro de l’énergie potentielle est au pivot. L’énergie vaut \\(E=-(m_1l_1+m_2(l_1+l_2))\\,g\\). Calcule \\(E\\), en joules.',
    'Two masses \\(m_1=m_2=1\\) kg hang at rest, downwards, on two rods of lengths \\(l_1=l_2=1\\) m, with \\(g=9.81\\) m/s². The zero of potential energy is at the pivot. The energy is \\(E=-(m_1l_1+m_2(l_1+l_2))\\,g\\). Compute \\(E\\), in joules.'),
  format: P('Écris un décimal exact, par exemple -12,5 ; l’unité J est facultative.', 'Write an exact decimal, for example -12.5; the unit J is optional.'),
  unit: 'J', answer: D(-(1 * 1 + 1 * (1 + 1)) * 9.81, 2),
  expl: P('\\(-(1+2)\\times9{,}81=-29{,}43\\) J.', '\\(-(1+2)\\times9.81=-29.43\\) J.'),
});
num('lab-logistic-fixed', { lab: 'logistic', mission: 'fixed' }, {
  stem: P('La suite logistique est définie par \\(u_{n+1}=r\\,u_n(1-u_n)\\) avec \\(r=2{,}5\\). Un point fixe non nul \\(x\\) vérifie \\(x=2{,}5x(1-x)\\) et \\(x\\ne0\\). Quelle est sa valeur ?',
    'The logistic sequence is defined by \\(u_{n+1}=r\\,u_n(1-u_n)\\) with \\(r=2.5\\). A non-zero fixed point \\(x\\) satisfies \\(x=2.5x(1-x)\\) and \\(x\\ne0\\). What is its value?'),
  format: exactFrac, answer: D(1 - 1 / 2.5, 6),
  expl: P('On simplifie par \\(x\\) : \\(1=2{,}5(1-x)\\), donc \\(x=1-\\dfrac1{2{,}5}=0{,}6\\).', 'Divide by \\(x\\): \\(1=2.5(1-x)\\), so \\(x=1-\\dfrac1{2.5}=0.6\\).'),
});
num('lab-ferris-height', { lab: 'ferris-wheel', mission: 'height' }, {
  stem: P('La hauteur d’un point d’une roue est modélisée par \\(h(t)=75-60\\cos\\!\\left(\\dfrac{\\pi t}{15}\\right)\\), en mètres, où \\(t\\) est le temps en minutes depuis le départ au point le plus bas. Quelle est la hauteur du point au bout de \\(5\\) minutes, en mètres (m) ?',
    'The height of a point on a wheel is modelled by \\(h(t)=75-60\\cos\\!\\left(\\dfrac{\\pi t}{15}\\right)\\), in metres, where \\(t\\) is the time in minutes since the start at the lowest point. What is the height of the point after \\(5\\) minutes, in metres (m)?'),
  format: whole, unit: 'm', answer: D(FW.height(5), 6),
  expl: P('\\(h(5)=75-60\\cos\\tfrac\\pi3=75-30=45\\) m.', '\\(h(5)=75-60\\cos\\tfrac\\pi3=75-30=45\\) m.'),
});
num('lab-ferris-above', { lab: 'ferris-wheel', mission: 'above' }, {
  stem: P('Avec le même modèle \\(h(t)=75-60\\cos\\!\\left(\\dfrac{\\pi t}{15}\\right)\\) (mètres, \\(t\\) en minutes, un tour en \\(30\\) minutes), la hauteur atteint \\(120\\) m aux instants \\(t_1=\\dfrac{15}{\\pi}\\arccos\\!\\left(-\\dfrac34\\right)\\) et \\(t_2=30-t_1\\). Pendant un tour, combien de temps la hauteur est-elle supérieure ou égale à \\(120\\) m, en minutes ?',
    'With the same model \\(h(t)=75-60\\cos\\!\\left(\\dfrac{\\pi t}{15}\\right)\\) (metres, \\(t\\) in minutes, one revolution in \\(30\\) minutes), the height reaches \\(120\\) m at the times \\(t_1=\\dfrac{15}{\\pi}\\arccos\\!\\left(-\\dfrac34\\right)\\) and \\(t_2=30-t_1\\). During one revolution, for how long is the height at least \\(120\\) m, in minutes?'),
  format: near('0,005', 'min'), unit: 'min', answer: D(FW.timeAtOrAbove(), 6), tol: '0.005',
  expl: P('\\(t_2-t_1=30-2t_1\\approx6{,}90\\) min.', '\\(t_2-t_1=30-2t_1\\approx6.90\\) min.'),
});
num('lab-ferris-first', { lab: 'ferris-wheel', mission: 'first' }, {
  stem: P('Le modèle est \\(h(t)=75-60\\cos\\!\\left(\\dfrac{\\pi t}{15}\\right)\\) (mètres, \\(t\\) en minutes, départ au point le plus bas). À quel instant \\(t\\) entre \\(0\\) et \\(15\\) minutes la hauteur vaut-elle \\(120\\) m pour la première fois ? Résous \\(75-60\\cos\\!\\left(\\dfrac{\\pi t}{15}\\right)=120\\).',
    'The model is \\(h(t)=75-60\\cos\\!\\left(\\dfrac{\\pi t}{15}\\right)\\) (metres, \\(t\\) in minutes, start at the lowest point). At what time \\(t\\) between \\(0\\) and \\(15\\) minutes is the height \\(120\\) m for the first time? Solve \\(75-60\\cos\\!\\left(\\dfrac{\\pi t}{15}\\right)=120\\).'),
  format: near('0,005', 'min'), unit: 'min', answer: D(FW.firstCrossing()), tol: '0.005',
  expl: P('\\(\\cos\\tfrac{\\pi t}{15}=-\\tfrac34\\), donc \\(t=\\tfrac{15}{\\pi}\\arccos(-\\tfrac34)\\approx11{,}55\\) min.', '\\(\\cos\\tfrac{\\pi t}{15}=-\\tfrac34\\), so \\(t=\\tfrac{15}{\\pi}\\arccos(-\\tfrac34)\\approx11.55\\) min.'),
});
num('lab-eratosthenes-stadia', { lab: 'eratosthenes', mission: 'circumference' }, {
  stem: P('Syène et Alexandrie sont à \\(5\\,000\\) stades l’une de l’autre, sur le même méridien. Au même instant, la différence des angles du Soleil vaut \\(7{,}2^\\circ\\), égale à l’angle au centre de la Terre entre les deux villes. Quelle est la longueur du tour de la Terre, en stades ?',
    'Syene and Alexandria are \\(5{,}000\\) stadia apart on the same meridian. At the same moment the difference of the Sun’s angles is \\(7.2^\\circ\\), equal to the angle at the centre of the Earth between the two cities. What is the length of the Earth’s circumference, in stadia?'),
  format: whole, answer: 5000 * 360 / 7.2,
  expl: P('\\(7{,}2^\\circ\\) est \\(\\tfrac1{50}\\) de \\(360^\\circ\\), donc le tour vaut \\(50\\times5\\,000=250\\,000\\) stades.', '\\(7.2^\\circ\\) is \\(\\tfrac1{50}\\) of \\(360^\\circ\\), so the circumference is \\(50\\times5{,}000=250{,}000\\) stadia.'),
});
num('lab-eratosthenes-km', { lab: 'eratosthenes', mission: 'km' }, {
  stem: P('Aujourd’hui, deux villes sur le même méridien sont à \\(800\\) km l’une de l’autre et la différence d’ombre à midi, le même jour, correspond à un angle au centre de \\(7{,}2^\\circ\\). Quelle longueur du tour de la Terre en déduit-on, en kilomètres ?',
    'Today two cities on the same meridian are \\(800\\) km apart and the difference of shadow at noon on the same day corresponds to an angle at the centre of \\(7.2^\\circ\\). What length of the Earth’s circumference does that give, in kilometres?'),
  format: whole, unit: 'km', answer: 800 * 360 / 7.2,
  expl: P('\\(800\\times\\dfrac{360}{7{,}2}=800\\times50=40\\,000\\) km.', '\\(800\\times\\dfrac{360}{7.2}=800\\times50=40{,}000\\) km.'),
});

// ---------------------------------------------------------------- gallery: numeric readings
num('gal-voronoi-border', { gallery: 'voronoi' }, {
  stem: P('Dans un repère orthonormé, deux graines sont en \\(A(0\\,;\\,0)\\) et \\(B(6\\,;\\,0)\\). Leur frontière est l’ensemble des points à égale distance de \\(A\\) et de \\(B\\). À quelle abscisse \\(x\\) cette frontière coupe-t-elle l’axe des abscisses ?',
    'In an orthonormal frame, two seeds are at \\(A(0\\,;\\,0)\\) and \\(B(6\\,;\\,0)\\). Their border is the set of points equally far from \\(A\\) and \\(B\\). At which abscissa \\(x\\) does this border cross the x-axis?'),
  format: whole, answer: 3,
  expl: P('\\(x^2+y^2=(x-6)^2+y^2\\) donne \\(12x=36\\), donc \\(x=3\\).', '\\(x^2+y^2=(x-6)^2+y^2\\) gives \\(12x=36\\), so \\(x=3\\).'),
});
num('gal-fastest-slide-speed', { gallery: 'fastest-slide' }, {
  stem: P('Avec \\(g=10\\) m/s², une bille part du repos et descend de \\(5\\) m sans frottement. Sa vitesse finale vérifie \\(v^2=2gh\\). Quelle vitesse atteint-elle, en m/s ?',
    'With \\(g=10\\) m/s², a bead starts from rest and drops \\(5\\) m without friction. Its final speed satisfies \\(v^2=2gh\\). What speed does it reach, in m/s?'),
  format: whole, unit: 'm/s', answer: Math.sqrt(2 * 10 * 5),
  expl: P('\\(v^2=2\\times10\\times5=100\\), donc \\(v=10\\) m/s.', '\\(v^2=2\\times10\\times5=100\\), so \\(v=10\\) m/s.'),
});
num('gal-knots-trefoil', { gallery: 'knots' }, {
  stem: P('Le nœud de trèfle admet \\(9\\) colorations de ses arcs avec trois couleurs (règle de Fox), dont \\(3\\) n’utilisent qu’une seule couleur. Combien de colorations utilisent plus d’une couleur ?',
    'The trefoil knot has \\(9\\) three-colourings of its arcs (Fox’s rule), of which \\(3\\) use a single colour. How many colourings use more than one colour?'),
  format: whole, answer: 9 - 3,
  expl: P('\\(9-3=6\\) ; le cercle non noué n’en a aucune, ce qui distingue le trèfle.', '\\(9-3=6\\); the unknot has none, which tells the trefoil apart.'),
});
num('gal-four-colours-wheel', { gallery: 'four-colours' }, {
  stem: P('Une carte en roue a un pays central qui touche tous les pays d’un anneau de \\(5\\) pays, chacun voisin des deux pays voisins dans l’anneau. Deux pays voisins ne peuvent pas avoir la même couleur. Combien de couleurs faut-il au minimum ?',
    'A wheel map has a central country touching every country of a ring of \\(5\\) countries, each next to its two neighbours in the ring. Two neighbouring countries cannot have the same colour. What is the least number of colours needed?'),
  format: whole, answer: 4,
  expl: P('L’anneau de \\(5\\) pays impose \\(3\\) couleurs (un cycle impair), et le centre en exige une quatrième.', 'A ring of \\(5\\) countries needs \\(3\\) colours (an odd cycle), and the centre needs a fourth.'),
});
num('gal-sofa-hammersley', { gallery: 'moving-sofa' }, {
  stem: P('Le canapé de Hammersley, dans un couloir de largeur \\(1\\), a pour aire \\(A=\\dfrac\\pi2+\\dfrac2\\pi\\) (deux quarts de disque de rayon \\(1\\), plus un rectangle de \\(\\tfrac4\\pi\\) sur \\(1\\) privé d’un demi-disque de rayon \\(\\tfrac2\\pi\\)). Calcule cette aire, en unités d’aire.',
    'Hammersley’s sofa, in a corridor of width \\(1\\), has area \\(A=\\dfrac\\pi2+\\dfrac2\\pi\\) (two quarter discs of radius \\(1\\), plus a \\(\\tfrac4\\pi\\) by \\(1\\) rectangle minus a half disc of radius \\(\\tfrac2\\pi\\)). Compute this area, in square units.'),
  format: near('0,001', ''), answer: D(Math.PI / 2 + 2 / Math.PI), tol: '0.001',
  expl: P('\\(\\dfrac\\pi2+\\dfrac2\\pi\\approx1{,}5708+0{,}6366=2{,}2074\\).', '\\(\\dfrac\\pi2+\\dfrac2\\pi\\approx1.5708+0.6366=2.2074\\).'),
});
num('gal-viviani-sum', { gallery: 'viviani' }, {
  stem: P('Un triangle équilatéral a pour côté \\(4\\). D’après le théorème de Viviani, pour tout point intérieur, la somme de ses distances aux trois côtés est égale à la hauteur du triangle. Quelle est cette somme ?',
    'An equilateral triangle has side \\(4\\). By Viviani’s theorem, for every interior point the sum of its distances to the three sides equals the height of the triangle. What is that sum?'),
  format: near('0,001', ''), answer: D(Math.sqrt(3) / 2 * 4), tol: '0.001',
  expl: P('La hauteur vaut \\(\\dfrac{\\sqrt3}2\\times4=2\\sqrt3\\approx3{,}464\\).', 'The height is \\(\\dfrac{\\sqrt3}2\\times4=2\\sqrt3\\approx3.464\\).'),
});
num('gal-cavalieri-hemisphere', { gallery: 'cavalieri' }, {
  stem: P('Par le principe de Cavalieri, une demi-sphère de rayon \\(R\\) a le même volume qu’un cylindre de rayon \\(R\\) et de hauteur \\(R\\) privé d’un cône de même base et de même hauteur, soit \\(\\pi R^3-\\tfrac13\\pi R^3\\). Quel est ce volume pour \\(R=3\\) ?',
    'By Cavalieri’s principle, a hemisphere of radius \\(R\\) has the same volume as a cylinder of radius \\(R\\) and height \\(R\\) with a cone of the same base and height removed, that is \\(\\pi R^3-\\tfrac13\\pi R^3\\). What is this volume for \\(R=3\\)?'),
  format: near('0,001', ''), answer: D((2 / 3) * Math.PI * 27), tol: '0.001',
  expl: P('\\(\\tfrac23\\pi\\times27=18\\pi\\approx56{,}549\\).', '\\(\\tfrac23\\pi\\times27=18\\pi\\approx56.549\\).'),
});
num('gal-selfsimilar-sierpinski', { gallery: 'self-similar' }, {
  stem: P('Le triangle de Sierpiński est formé de \\(3\\) copies de lui-même réduites d’un rapport \\(\\tfrac12\\). Sa dimension de similarité \\(D\\) vérifie \\(3\\times\\left(\\tfrac12\\right)^D=1\\), soit \\(D=\\dfrac{\\ln3}{\\ln2}\\). Calcule \\(D\\).',
    'The Sierpinski triangle is made of \\(3\\) copies of itself scaled by a ratio \\(\\tfrac12\\). Its similarity dimension \\(D\\) satisfies \\(3\\times\\left(\\tfrac12\\right)^D=1\\), that is \\(D=\\dfrac{\\ln3}{\\ln2}\\). Compute \\(D\\).'),
  format: near('0,001', ''), answer: D(Math.log(3) / Math.log(2)), tol: '0.001',
  expl: P('\\(\\dfrac{\\ln3}{\\ln2}\\approx1{,}585\\).', '\\(\\dfrac{\\ln3}{\\ln2}\\approx1.585\\).'),
});

// ---------------------------------------------------------------- ordering
const step = (id, text) => ({ id, text });
function order(id, source, { stem, format, expl, steps, constraints }) {
  const item = { id, kind: 'order', source: source.lab ? 'lab' : 'gallery', stem, format, expl, items: steps };
  if (constraints) item.constraints = constraints;
  add(item, source);
}
order('lab-order-eratosthenes', { lab: 'eratosthenes' }, {
  stem: P('Pour estimer le tour de la Terre à la manière d’Ératosthène, on dispose de quatre étapes, proposées dans le désordre : deux mesures (la distance entre les deux villes et l’angle au centre de la Terre entre elles) et deux calculs. Remets-les dans un ordre possible : les deux mesures sont indépendantes, mais un calcul ne peut venir qu’après les données qu’il utilise.',
    'To estimate the Earth’s circumference as Eratosthenes did, there are four steps, given in a mixed order: two measurements (the distance between the two cities and the angle at the centre of the Earth between them) and two calculations. Put them in a possible order: the two measurements are independent, but a calculation can only come after the data it uses.'),
  format: P('Place la première étape en haut avec les boutons Monter et Descendre ; plusieurs ordres sont acceptés quand deux étapes sont indépendantes.', 'Put the first step at the top using the Move up and Move down buttons; several orders are accepted when two steps are independent.'),
  steps: [step('d', P('Mesurer la distance entre les villes : 5 000 stades', 'Measure the distance between the cities: 5,000 stadia')), step('a', P('Mesurer l’angle au centre : 7,2°', 'Measure the angle at the centre: 7.2°')),
    step('f', P('Calculer la fraction du cercle : 7,2/360 = 1/50', 'Work out the fraction of the circle: 7.2/360 = 1/50')), step('c', P('En déduire le tour : 50 × 5 000 = 250 000 stades', 'Deduce the circumference: 50 × 5,000 = 250,000 stadia'))],
  constraints: [['a', 'f'], ['f', 'c'], ['d', 'c']],
  expl: P('La fraction ne dépend que de l’angle, le tour dépend de la fraction et de la distance : la distance peut être mesurée avant ou après l’angle.', 'The fraction depends only on the angle; the circumference depends on the fraction and the distance, so the distance can be measured before or after the angle.'),
});
order('lab-order-quadratic', { lab: 'quadratic' }, {
  stem: P('Pour mettre \\(f(x)=2x^2-8x+6\\) sous forme canonique, on écrit cinq lignes. Remets-les dans l’ordre où on les écrit.', 'To put \\(f(x)=2x^2-8x+6\\) into vertex form, five lines are written. Put them in the order they are written.'),
  format: P('Place la première ligne en haut, avec les boutons Monter et Descendre.', 'Put the first line at the top, using the Move up and Move down buttons.'),
  steps: [step('l1', '\\(f(x)=2x^2-8x+6\\)'), step('l2', '\\(f(x)=2(x^2-4x)+6\\)'), step('l3', '\\(f(x)=2\\left((x-2)^2-4\\right)+6\\)'), step('l4', '\\(f(x)=2(x-2)^2-8+6\\)'), step('l5', '\\(f(x)=2(x-2)^2-2\\)')],
  expl: P('On factorise \\(2\\), on complète le carré \\(x^2-4x=(x-2)^2-4\\), on développe, puis on réduit : le sommet est \\((2\\,;\\,-2)\\).', 'Factor out \\(2\\), complete the square \\(x^2-4x=(x-2)^2-4\\), expand, then reduce: the vertex is \\((2\\,;\\,-2)\\).'),
});
order('lab-order-ferris', { lab: 'ferris-wheel', mission: 'first' }, {
  stem: P('Pour trouver à quel instant \\(h(t)=75-60\\cos\\!\\left(\\dfrac{\\pi t}{15}\\right)\\) vaut \\(120\\), on écrit cinq lignes. Remets-les dans l’ordre où on les écrit.', 'To find when \\(h(t)=75-60\\cos\\!\\left(\\dfrac{\\pi t}{15}\\right)\\) equals \\(120\\), five lines are written. Put them in the order they are written.'),
  format: P('Place la première ligne en haut, avec les boutons Monter et Descendre.', 'Put the first line at the top, using the Move up and Move down buttons.'),
  steps: [step('e1', '\\(75-60\\cos\\!\\left(\\tfrac{\\pi t}{15}\\right)=120\\)'), step('e2', '\\(-60\\cos\\!\\left(\\tfrac{\\pi t}{15}\\right)=45\\)'), step('e3', '\\(\\cos\\!\\left(\\tfrac{\\pi t}{15}\\right)=-\\tfrac34\\)'),
    step('e4', '\\(\\tfrac{\\pi t}{15}=\\arccos\\!\\left(-\\tfrac34\\right)\\)'), step('e5', '\\(t=\\tfrac{15}{\\pi}\\arccos\\!\\left(-\\tfrac34\\right)\\approx11{,}55\\)')],
  expl: P('On isole le cosinus (soustraire \\(75\\), diviser par \\(-60\\)), puis on applique \\(\\arccos\\) et on isole \\(t\\).', 'Isolate the cosine (subtract \\(75\\), divide by \\(-60\\)), then apply \\(\\arccos\\) and isolate \\(t\\).'),
});
order('lab-order-monte-carlo-pi', { lab: 'monte-carlo-pi' }, {
  stem: P('Pour estimer \\(\\pi\\) par la méthode de Monte-Carlo, on tire \\(N\\) points au hasard dans un carré de côté \\(1\\), on compte les points \\(H\\) tombés dans le quart de disque de rayon \\(1\\) et on calcule \\(4H/N\\). Les cinq étapes de la méthode sont proposées dans le désordre. Remets-les dans un ordre possible : choisir \\(N\\) et tracer le carré avec le quart de disque sont deux étapes indépendantes, qui peuvent venir dans n’importe quel ordre.',
    'To estimate \\(\\pi\\) by the Monte Carlo method, \\(N\\) random points are drawn in a square of side \\(1\\), the points \\(H\\) that fall in the quarter disc of radius \\(1\\) are counted and \\(4H/N\\) is computed. The five steps of the method are given in a mixed order. Put them in a possible order: choosing \\(N\\) and drawing the square with the quarter disc are two independent steps, which may come in either order.'),
  format: P('Place la première étape en haut avec les boutons Monter et Descendre ; deux ordres sont possibles pour les deux étapes indépendantes.', 'Put the first step at the top using the Move up and Move down buttons; two orders are possible for the two independent steps.'),
  steps: [step('n', P('Choisir le nombre de points N', 'Choose the number of points N')), step('fig', P('Tracer le carré de côté 1 et le quart de disque de rayon 1', 'Draw the square of side 1 and the quarter disc of radius 1')),
    step('draw', P('Tirer N points au hasard dans le carré', 'Draw N random points in the square')), step('count', P('Compter les points H dans le quart de disque', 'Count the points H in the quarter disc')), step('est', P('Calculer l’estimation 4H/N', 'Compute the estimate 4H/N'))],
  constraints: [['n', 'draw'], ['fig', 'draw'], ['draw', 'count'], ['count', 'est']],
  expl: P('Le tirage a besoin de \\(N\\) et du carré ; le comptage a besoin des points ; l’estimation a besoin de \\(H\\).', 'The draw needs \\(N\\) and the square; the count needs the points; the estimate needs \\(H\\).'),
});
order('lab-order-derivative', { lab: 'derivative', mission: 'slope' }, {
  stem: P('Pour trouver la pente de la tangente à \\(f(x)=x^2\\) en \\(x=3\\), on écrit quatre lignes. Remets-les dans l’ordre où on les écrit.', 'To find the slope of the tangent to \\(f(x)=x^2\\) at \\(x=3\\), four lines are written. Put them in the order they are written.'),
  format: P('Place la première ligne en haut, avec les boutons Monter et Descendre.', 'Put the first line at the top, using the Move up and Move down buttons.'),
  steps: [step('s1', '\\(\\dfrac{f(3+h)-f(3)}{h}=\\dfrac{(3+h)^2-9}{h}\\)'), step('s2', '\\(\\dfrac{9+6h+h^2-9}{h}\\)'), step('s3', '\\(\\dfrac{6h+h^2}{h}=6+h\\)'), step('s4', '\\(f\'(3)=\\lim_{h\\to0}(6+h)=6\\)')],
  expl: P('On écrit le taux, on développe, on simplifie par \\(h\\) (non nul), puis on fait tendre \\(h\\) vers \\(0\\).', 'Write the rate, expand, divide by \\(h\\) (non-zero), then let \\(h\\) tend to \\(0\\).'),
});
order('gal-order-cavalieri', { gallery: 'cavalieri' }, {
  stem: P('Pour obtenir le volume d’une demi-sphère de rayon \\(R\\) par le principe de Cavalieri, on la compare au cylindre de rayon \\(R\\) et de hauteur \\(R\\) privé d’un cône de même base et de même hauteur. À la hauteur \\(z\\), la tranche de la demi-sphère a pour aire \\(\\pi(R^2-z^2)\\) et la couronne du cylindre privé du cône a pour aire \\(\\pi R^2-\\pi z^2\\). Les quatre étapes du raisonnement sont proposées dans le désordre : remets-les dans l’ordre.',
    'To get the volume of a hemisphere of radius \\(R\\) by Cavalieri’s principle, it is compared with the cylinder of radius \\(R\\) and height \\(R\\) with a cone of the same base and height removed. At height \\(z\\), the hemisphere’s slice has area \\(\\pi(R^2-z^2)\\) and the ring of the cylinder minus the cone has area \\(\\pi R^2-\\pi z^2\\). The four steps of the reasoning are given in a mixed order: put them in order.'),
  format: P('Place la première étape en haut, avec les boutons Monter et Descendre.', 'Put the first step at the top, using the Move up and Move down buttons.'),
  steps: [step('c1', P('Écrire les deux aires de tranche à la hauteur z', 'Write the two slice areas at height z')), step('c2', P('Constater qu’elles sont égales pour chaque z', 'Notice they are equal for every z')),
    step('c3', P('Conclure que les deux volumes sont égaux', 'Conclude that the two volumes are equal')), step('c4', P('En déduire le volume de la demi-sphère : \\(\\pi R^3-\\tfrac13\\pi R^3=\\tfrac23\\pi R^3\\)', 'Deduce the volume of the hemisphere: \\(\\pi R^3-\\tfrac13\\pi R^3=\\tfrac23\\pi R^3\\)'))],
  expl: P('Le principe de Cavalieri passe de l’égalité des tranches à l’égalité des volumes ; le calcul vient ensuite.', 'Cavalieri’s principle goes from equal slices to equal volumes; the calculation comes last.'),
});

// ---------------------------------------------------------------- matching
function match(id, source, { stem, format, expl, pairs }) {
  add({ id, kind: 'match', source: source.lab ? 'lab' : 'gallery', stem, format, expl, pairs: pairs.map(([l, r], i) => ({ id: `p${i + 1}`, left: l, right: r })) }, source);
}
const pick = P('Pour chaque ligne, choisis la bonne réponse dans la liste.', 'For each line, choose the right answer in the list.');
match('lab-match-trig-cos', { lab: 'trig' }, {
  stem: P('Associe chaque angle à la valeur de son cosinus.', 'Match each angle with the value of its cosine.'), format: pick,
  pairs: [['\\(\\cos0^\\circ\\)', '\\(1\\)'], ['\\(\\cos60^\\circ\\)', '\\(\\tfrac12\\)'], ['\\(\\cos90^\\circ\\)', '\\(0\\)'], ['\\(\\cos120^\\circ\\)', '\\(-\\tfrac12\\)'], ['\\(\\cos180^\\circ\\)', '\\(-1\\)']],
  expl: P('Sur le cercle trigonométrique, le cosinus est l’abscisse du point : \\(1\\), \\(\\tfrac12\\), \\(0\\), \\(-\\tfrac12\\), \\(-1\\).', 'On the unit circle the cosine is the x-coordinate of the point: \\(1\\), \\(\\tfrac12\\), \\(0\\), \\(-\\tfrac12\\), \\(-1\\).'),
});
match('lab-match-quadratic-vertex', { lab: 'quadratic' }, {
  stem: P('Associe chaque fonction, écrite sous forme canonique, au sommet de sa parabole.', 'Match each function, written in vertex form, with the vertex of its parabola.'), format: pick,
  pairs: [['\\(f(x)=(x-1)^2+2\\)', '\\((1\\,;\\,2)\\)'], ['\\(f(x)=2(x+3)^2-1\\)', '\\((-3\\,;\\,-1)\\)'], ['\\(f(x)=-(x-4)^2+5\\)', '\\((4\\,;\\,5)\\)'], ['\\(f(x)=3x^2-7\\)', '\\((0\\,;\\,-7)\\)']],
  expl: P('La forme \\(a(x-\\alpha)^2+\\beta\\) a pour sommet \\((\\alpha\\,;\\,\\beta)\\).', 'The form \\(a(x-\\alpha)^2+\\beta\\) has vertex \\((\\alpha\\,;\\,\\beta)\\).'),
});
{
  const dim = (n, k) => `\\(D\\approx${comma(D(Math.log(n) / Math.log(k), 3))}\\)`;
  const dimEn = (n, k) => `\\(D\\approx${D(Math.log(n) / Math.log(k), 3)}\\)`;
  match('gal-match-fractal-dimension', { gallery: 'self-similar' }, {
    stem: P('La dimension de similarité d’une figure faite de \\(N\\) copies réduites d’un rapport \\(1/k\\) est \\(D=\\ln N/\\ln k\\). Associe chaque figure à sa dimension, arrondie au millième : l’ensemble de Cantor (\\(2\\) copies, rapport \\(1/3\\)), la courbe de Koch (\\(4\\) copies, rapport \\(1/3\\)), le triangle de Sierpiński (\\(3\\) copies, rapport \\(1/2\\)) et l’éponge de Menger (\\(20\\) copies, rapport \\(1/3\\)).',
      'The similarity dimension of a figure made of \\(N\\) copies scaled by \\(1/k\\) is \\(D=\\ln N/\\ln k\\). Match each figure with its dimension, rounded to the nearest thousandth: the Cantor set (\\(2\\) copies, ratio \\(1/3\\)), the Koch curve (\\(4\\) copies, ratio \\(1/3\\)), the Sierpinski triangle (\\(3\\) copies, ratio \\(1/2\\)) and the Menger sponge (\\(20\\) copies, ratio \\(1/3\\)).'),
    format: pick,
    pairs: [[P('Ensemble de Cantor', 'Cantor set'), P(dim(2, 3), dimEn(2, 3))], [P('Courbe de Koch', 'Koch curve'), P(dim(4, 3), dimEn(4, 3))], [P('Triangle de Sierpiński', 'Sierpinski triangle'), P(dim(3, 2), dimEn(3, 2))], [P('Éponge de Menger', 'Menger sponge'), P(dim(20, 3), dimEn(20, 3))]],
    expl: P('On applique \\(D=\\ln N/\\ln k\\) à chaque figure.', 'Apply \\(D=\\ln N/\\ln k\\) to each figure.'),
  });
}
match('gal-match-platonic-faces', { gallery: 'platonic' }, {
  stem: P('Associe chaque solide de Platon au nombre de ses faces.', 'Match each Platonic solid with its number of faces.'), format: pick,
  pairs: [[P('Tétraèdre', 'Tetrahedron'), P('4 faces', '4 faces')], [P('Cube', 'Cube'), P('6 faces', '6 faces')], [P('Octaèdre', 'Octahedron'), P('8 faces', '8 faces')], [P('Dodécaèdre', 'Dodecahedron'), P('12 faces', '12 faces')], [P('Icosaèdre', 'Icosahedron'), P('20 faces', '20 faces')]],
  expl: P('Les noms viennent du grec : tétra \\(4\\), octa \\(8\\), dodéca \\(12\\), icosa \\(20\\), et le cube a \\(6\\) faces carrées.', 'The names come from Greek: tetra \\(4\\), octa \\(8\\), dodeca \\(12\\), icosa \\(20\\), and the cube has \\(6\\) square faces.'),
});
match('lab-match-sequences', { lab: 'sequences' }, {
  stem: P('Associe chaque suite \\((u_n)\\) à la valeur de \\(u_3\\).', 'Match each sequence \\((u_n)\\) with the value of \\(u_3\\).'), format: pick,
  pairs: [['\\(u_n=3\\times2^n\\)', '\\(24\\)'], ['\\(u_n=3+2n\\)', '\\(9\\)'], ['\\(u_n=n^2+1\\)', '\\(10\\)'], ['\\(u_n=100\\times0{,}1^n\\)', '\\(0{,}1\\)']],
  expl: P('On remplace \\(n\\) par \\(3\\) : \\(3\\times8\\), \\(3+6\\), \\(9+1\\), \\(100\\times0{,}001\\).', 'Replace \\(n\\) by \\(3\\): \\(3\\times8\\), \\(3+6\\), \\(9+1\\), \\(100\\times0.001\\).'),
});
match('lab-match-matrix-det', { lab: 'matrix' }, {
  stem: P('Associe chaque matrice \\(\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}\\) à son déterminant \\(ad-bc\\).', 'Match each matrix \\(\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}\\) with its determinant \\(ad-bc\\).'), format: pick,
  pairs: [['\\(\\begin{pmatrix}2&1\\\\-1&2\\end{pmatrix}\\)', '\\(5\\)'], ['\\(\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}\\)', '\\(-2\\)'], ['\\(\\begin{pmatrix}3&0\\\\0&3\\end{pmatrix}\\)', '\\(9\\)'], ['\\(\\begin{pmatrix}1&2\\\\2&4\\end{pmatrix}\\)', '\\(0\\)']],
  expl: P('\\(4+1=5\\), \\(4-6=-2\\), \\(9-0=9\\), \\(4-4=0\\).', '\\(4+1=5\\), \\(4-6=-2\\), \\(9-0=9\\), \\(4-4=0\\).'),
});

// ---------------------------------------------------------------- constructions (checkers in construct.js, items built in lab-construct.js)
for (const [item, source] of constructItems()) add(item, source);

// ---------------------------------------------------------------- access
export const labItems = () => items.slice();
export const itemsOfExperiment = (id) => items.filter((i) => SOURCES[i.id].lab === id);
/** A gallery exhibit that mounts a laboratory experiment (`<id>-gallery`) shows that experiment's items too. */
export const itemsOfExhibit = (id) => items.filter((i) => SOURCES[i.id].gallery === id || SOURCES[i.id].lab === String(id).replace(/-gallery$/, ''));
