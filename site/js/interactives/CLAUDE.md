# site/js/interactives/: chapter workshops (manipulate and self-check)

A workshop is a rich interactive for one notion of a chapter: a figure to manipulate (drag on screen or with the arrow keys),
live readouts in the chapter's notation, a short guided activity whose steps tick themselves, and a self-check QCM answered on
the spot with the reason for each answer. It is self-contained: plain DOM and SVG, no canvas engine, no build step, styles
injected once from `kit.js` with the site's tokens (fallbacks for the Algèbre 1 lesson stylesheet). Workshops are not lab
experiments (`site/js/lab/`): no missions, no lab page.

Where they appear: the chapters listed in `registry.js` `WORKSHOPS`, in the section « Atelier : manipuler et s’évaluer » of the
copybook chapter page (`site/js/v8/copybook.js`) and in the « Manipuler » step of the old chapter view
(`site/js/chapter-sequence.js`), mounted lazily when scrolled near; and the `dihedral` widget of the Algèbre 1 lessons
(`site/js/algebra1-widgets.js`, `\widget{dihedral}` in `content/university/algebre-1/04-groupes.tex`).

## Files

| File | Holds |
|---|---|
| `kit.js` | shared toolkit: number writing (decimal comma, `=` only for an exact value, `√2`, angles as multiples of π, complex numbers `cx`), `parseReal` (accepts `−0,5`, `3/4`, `√3/2`), SVG plane and grid, draggable handles (pointer capture, focusable sliders, arrow keys), `qcm` (shuffled self-check with score and reasons), `guide` (tasks ticked automatically), `frame` and the injected CSS |
| `similitude-model.js` | pure maths of plane similitudes z′ = az + b and z′ = a z̄ + b (built on `site/js/lab/models/similitude.js`): from centre, ratio and angle or axis, from two points and their images, inverse, composition, analytic form, nature, centre, axes (D) and (D′), glide vector, decomposition point |
| `similitudes.js` | the similitudes workshop (Malagasy Terminale C and D, T11 S direct only): four modes (centre, ratio, angle; complex form; two points and their images; composing two similitudes), readouts in the course's notation, guided tasks, `QUESTIONS` |
| `affine-model.js` | pure maths of plane affine maps x′ = a₁x + a₂y + a₃, y′ = b₁x + b₂y + b₃ (as `{ m, c }`): from three non-aligned points and their images, Δ, the type of the matrix, link with the complex forms, invariant points (plane, line, point, none), nature in the course's words (déplacement, antidéplacement, similitude, other, flat), reflections and `twoReflections` (translation of vector 2 H₁H₂ or rotation of angle 2θ) |
| `isometries.js` | the affine maps and isometries workshop (Malagasy Terminale C chapter 6): three modes (three points and their images with the image of the grid and of a circle; composing two reflections; recognising an isometry from z′ = az + b or a z̄ + b), the classification by invariant points, guided tasks, `QUESTIONS` |
| `bary-model.js` | pure maths of weighted points: barycentre (null when the weights add up to 0), the Leibniz functions f(M) = Σ αᵢ MAᵢ and φ(M) = Σ αᵢ MAᵢ², the level line φ(M) = k in the course's cases (circle, point, empty when m ≠ 0; line, plane or nothing when m = 0), the locus MA · MB = k, partial barycentres, the chain of the vectors αᵢ GAᵢ |
| `barycentres.js` | the barycentres and level lines workshop (Malagasy Terminale C chapter 5, T11 S chapter 14): three modes (barycentre of 2 to 4 weighted points with f(M) and associativity; level lines of φ; MA · MB = k), guided tasks, `QUESTIONS` |
| `exp-model.js` | pure maths of exp and ln: Euler's method for y′ = y, y(0) = 1 (forward (1 + h)y, backward (1 − h)y) and its value (1 + h)^(1/h) at 1, the tangents to y = eˣ (cuts the x-axis at a − 1) and y = ln x, the mirror about y = x, a^x = e^(x ln a) and log_a with their derivatives, the sampling of a curve cut to the view |
| `exp-log.js` | the exponential and logarithm workshop (Malagasy Terminale C chapter 10, D chapter 7): three modes (exp as f′ = f, f(0) = 1 with a point A dragged along the curve, its tangent and the subtangent of length 1, Euler's method; ln as the reciprocal of exp, B and its mirror A with slopes b and 1/b; the bases a^x and log_a), guided tasks, `QUESTIONS` |
| `dihedral-model.js` | pure maths of D_n and C_n (built on `site/js/algebra1-model.js`, x ∘ y with y first): elements, names r^k and r^kτ, orders, plane motions and their animation, closure, all subgroups with names, normality, cosets, centre |
| `dihedral.js` | the dihedral groups workshop (Algèbre 1 chapter 4): n-gon moved by r, r⁻¹, τ, taps on axes or a drag; Cayley table that fills as the pupil composes (with predictions); subgroups, cosets, normality; relations rⁿ, τ², τrτ; guided tasks, `QUESTIONS` |
| `registry.js` | `WORKSHOPS` (chapter id to workshops and options), `workshopsFor`, `workshopHosts` (the placeholder markup), `lazyWorkshop` (mounts when near the viewport, returns a stop function) |

Tests: `tests/interactives.test.mjs` (the models against independent computations, every QCM answer recomputed, the hooks).
To add a workshop: a pure model, a module exporting `mount(host, opts)` and `QUESTIONS`, a line in `registry.js` `LOADERS` and
`WORKSHOPS`, a row above, and its checks in the test.
