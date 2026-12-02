# Classroom slides

Authored decks declare language-keyed `editions`, for example `{"editions":{"fr":{},"en":{}}}`.
The empty records share the existing paired-text sequence; an edition may instead supply its own `slides`
array (plain strings are accepted there), with an independent number and order of slides. Extracted decks
declare only languages whose TeX source exists. Deck titles are never evidence that a translation exists.
The data index measures each declared edition's JSON path, bytes, SHA-256 and slide count; the HTML-export
index measures its downloadable file. Lecture metadata measures PDFs and source archives independently.
The player uses the curriculum language by default, honors a supported explicit `?lang=fr|en` request, and
reports an unavailable requested edition rather than opening another language. Existing JSON and HTML
routes remain valid. `mxbuild.slide_editions` and `slides/edition-policy.js` share these selection rules.

`dist/slides/player.html?deck=<chapter id>&lang=fr|en` plays one deck: a 1280 by 720 stage scaled to the window,
keyboard navigation (arrows, R answer, G outline, L language, F full screen), MathJax SVG vendored in `dist/vendor/`
(nothing is fetched from a third party). `#slides` in the site lists every deck.

## Where decks come from
| Course | Source | Build |
|---|---|---|
| Seconde, Première, STMG | bilingual LaTeX under `content/latex` (course boxes, examples, errors, activities) | `python3 scripts/build-slides.py` |
| Maths expertes | units `content/tex/courses/expertes/chapitres/C??.{fr,en}.tex` (shared TeX system; subsection titles head the slides; automatismes, exercises and problem are left out) | `python3 scripts/build-slides.py` |
| Terminale | the lesson units `content/tex/courses/terminale/chapitres/C??.{fr,en}.tex` and nothing else (owner, 30 November 2026): objectives, then one slide per prose run, key point, method, example, pitfall or proof of the course notes (headed by its subsection), then the research activity; exercises and teacher material are left out. There is no hand-written Terminale deck and no draft: an edit of the lesson reaches the slides at the next build | `python3 scripts/build-slides.py` (`lesson_slides`) |

Teacher-only material (solutions boxes, teacher notes, fluency drills) is never included. Seconde answers are revealed
on demand (R). Interactive canvases (`dist/slides/widgets*.js`) are inserted after the matching unit by the `WIDGETS`
table in `scripts/build-slides.py`: every canvas has draggable handles; space scenes (plane and projection, line,
surface) rotate when the background is dragged.
Laboratory experiments (`type: 'lab'`, 18 October 2026): `lab('<experiment>/<mission>')` in the `WIDGETS` table (or a widget slide
`{"type": "lab", "ref": "..."}` in an authored deck) mounts the experiment of the laboratory in the player: the canvas fills the widget
host (dark palette, larger fonts), the unlocked controls, the answer area and a mission stepper (previous, 3/6 Explorer, next) are in the
controls area, the formula and the readout in the readout area (typeset with MathJax from the experiment's Unicode), the mission prompt in
the hint line. N and P change mission when the canvas has focus; the arrow keys stay the player's. The slide title is the experiment's
title (read from `site/js/lab/experiments/<id>.js`). The self-contained HTML export of a deck that uses one carries the laboratory code
(`scripts/export-slides.py` `lab_modules`); other decks do not. Migrated: `quad` to quadratic, `tangent` to derivative, `integral` to
integral, `seq` to sequences, `circle` to trig, `vec` (without dot product) to vectors, `complex` mode product to complex, `stats` to
statistics, `binom` to probability, `line` to line, `fn` mode exp to exponential (stmg-02), `cobweb` to cobweb, `matrix2` to matrix, `line3d`, `plane3d` and `lineplane` to space-lines (true rotatable 3D: drag the background, arrow keys with the figure focused, `H` picks a handle); those widget functions are deleted. `vec` stays for the dot-product decks (premiere-03, premiere-07), `fn` for premiere-09 (the exponential defined by f′ = f), stmg-03 (log) and stmg-04 (inverse).
Maths expertes widgets: `complex` (z and its conjugate; modulus and argument; product zw), `cquad` (roots of a real
quadratic), `roots` (n-th roots of a), `modclock` (powers and inverses modulo n; the 2 by 2 matrix is the laboratory experiment `matrix`), `walks` (walks counted by powers of the adjacency matrix), `markov` (two-state chain).

Second canvases (1 November 2026): 22 more laboratory placements, each opening on the mission of its section (for example
`derivative/where` at "Sign of the derivative and extrema" in premiere-06, `statistics/outlier` at "Adding or removing a value" in
seconde-07, `probability/few` at the simulation sections, `trig/exact` and `trig/associated` in premiere-10); premiere-06 and
seconde-01 had no canvas before. Two new widgets (same day): `twoway` (a two-way table as a draggable mosaic: counts, marginal and
conditional frequencies both ways, the overall share as a dashed line; seconde-11, seconde-14, stmg-06) and `signtable` (two
draggable affine functions and the sign table of their product or quotient, rebuilt live; seconde-08 twice, stmg-04).

Building on a machine whose TeX or PyMuPDF differs from the publishing one: `MX_REUSE_FIGS=1 make site` (or
`MX_REUSE_FIGS=1 python3 scripts/build-slides.py`) keeps the committed figure SVGs and compiles only new figures. Without it,
every figure is recompiled, and a TeX installation without the Palatino fonts of `mathpazo` fails on the first figure.

## Checks
`python3 tests/slides_smoke.py` opens every deck in Chromium in both languages (console errors, MathJax errors, undefined macros shown as red text, raw TeX,
overflow, widget drag). `python3 tests/slides_check.py` (no TeX needed) guards the Terminale decks: no hand-written deck or draft, the French and English lessons give
the same slides, the committed `dist/slides/data/terminale-NN.json` equals what the lessons give today (a lesson edited without
`make slides` fails with the first slide that differs), every canvas names one unit and follows its last slide, no identifiers.
For decks built from lessons a canvas pattern of `WIDGETS` is read on the French unit title and must name exactly one unit; a
miss or an ambiguity stops the build instead of printing a line.

## Limits
- Decks are extracted from course notes: they follow the booklets' wording and are denser than hand-designed slides.
- Terminale slides are generated from the current lessons, so they are as dense as the course notes and follow their wording.
- Seconde vector slides use the laboratory (determinant and collinearity only, no dot product); the old `vec` canvas (dot product, `noDot`) serves the Première decks.
- Rendering was checked by script and by screenshots of a few slides, not slide by slide.
