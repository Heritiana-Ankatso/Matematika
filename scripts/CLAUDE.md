# scripts/: index

Builders called by `build/mxbuild` (see `pipeline.py` `COURSES`) or by `make`. Each file starts with a one-line purpose.

| Script | Builds or does | Called by |
|---|---|---|
| `catalogue-lines.mjs` | `site/js/catalogue-lines.js`, `site/js/discovery-context-data.js` and `site/js/world-lines.js` from the experiment, gallery and challenge modules and the site index (`--print`: JSON of both) | `build/mxbuild/content_index.py` (`make site`) |
| `build-tex-resources.py` | Seconde, Première, Terminale PDFs | `make tex COURSE=...` |
| `build-expertes.py`, `build-stmg.py`, `build-automatismes.py` | Maths expertes, STMG, automatismes PDFs | `make tex` |
| `build-enrichment.py`, `enrichment_sections.py` | enrichment PDFs, HTML and site data | `make tex COURSE=enrichment` |
| `build-slides.py` | slide decks and figures from TeX (Terminale: `lesson_slides` reads the lessons) and `content/slides` (`WIDGETS` table places canvases) | `make slides` |
| `build-mada.py` | Malagasy curriculum (T10, T11 S: `--books`; T12 C and D: `--t12`): chapter and supplement PDFs cut from the compiled books, manifest records, T12 footer/anonymity check | `--t12` by `make site` (job `t12` of `refresh.py`); `--books` by hand |
| `export-slides.py` | one self-contained HTML per deck | `make slides`, `make site` |
| `build-lecture-slides.py` | Beamer lecture PDFs | `make lectures` |
| `build-university.py`, `build-module-maths.py` | university foundations; applied mathematics module | `make university`, `make site` |
| `error-coverage.mjs` | `docs/ERROR_COVERAGE.md` (error correction coverage matrix by curriculum and misconception); `--check` compares | `node scripts/error-coverage.mjs`; `tests/errors.test.mjs` fails if stale |
| `build-study-guides.mjs` | study guide HTML pages from `site/js/study-guides.js` | by hand |
| `publish-sources.py` | publish `.tex` sources to `dist/sources/` (refuses identifying content) | `make tex` |
| `finalize-resources.py` | PDF hygiene, then catalogue | by hand |
| `tex-fonts.py` | the TeX fonts (`content/tex/core/fonts/`) from the site's web fonts, list in `content/tex/core/fonts/fonts.json`: static instances, subsets merged, missing characters from STIX Two Text | by hand, after a font change |
| `share-image.py` | `site/share.png`, the 1280 x 640 link preview of the brand | by hand |
| `tex-inventory.py` | `docs/TEX_INVENTORY.md` | `make inventory` |
| `check-stmg-twins.py` | kept for an old command; real check is `tests/twin_parity.py` | |
| `check-syntax.mjs` | syntax of every served script | `npm run check` |
| `serve.mjs` | local server of `dist/` on port 4173 | `npm start` |
| `optimise-gomboc.py` | the visibly shaped Gömböc: support-function polynomial found by sequential linear programming (`site/js/gomboc-support-data.js`) | by hand |
| `build-gallery-data.py` | Gerver's sofa from Romik's equations (`site/js/gallery/gallery-sofa-gerver.js`); best known square packings from a checkout of github.com/jlevy/squares (`site/js/gallery/gallery-squares-data.js`); needs numpy, scipy, shapely, pyyaml | by hand |

`build-algebre1.py`: the Algèbre 1 course from `content/university/algebre-1/*.tex` (one parse, two renderers): eight web lessons with interactives and QCM series, three XeLaTeX editions (cours, exercices, corrigés), source bundle, receipt `content/data/algebre1-build.json` (also feeds titles, summaries and outlines to `content_index.py`); `--check` verifies it, `--web` rebuilds only the pages while drafting. Called by `make site` (job `algebre-1`).
`build-analyse1.py`: the Analyse 1 course from `content/university/analyse-1/*.tex` with the same engine (`configure` of `build-algebre1.py`): eight web lessons (guide, five chapters, partiel, examen) with figures and question banks, three editions (cours, exercices, corrigés), the two papers as subject and corrected PDFs, source bundle, receipt `content/data/analyse1-build.json`; `--check` verifies it. Called by `make site` (job `analyse-1`).

`unilesson.py`: the one lesson parser and HTML renderer of the university (dialect in `content/university/algebre-1/README.md`), so every university lesson looks and behaves the same: folded examples, reminders in exercises (`\rappel`, and automatic ones from `\voir` and from the words of the statement, `auto_reminders`), cross-reference previews, embedded laboratory (`\labo`) and deck (`\diaporama`), progress kept per collection. Used by both lesson builders.

`build-university-lessons.py`: the web lessons of Fondements (`content/tex/university/foundations/sections`, solutions from its sibling folder of answers) and of the applied mathematics module (`content/university/module-maths/3_Sources_LaTeX/cahier`), converted to the dialect and rendered by `unilesson.py` into the lessons folder of each collection; receipt `content/data/university-lessons-build.json` (titles stay in the manifest; exercises and outline go to the catalogue); `--check`. Job `university-lessons` of `refresh.py`; the PDFs stay with `build-university.py` and `build-module-maths.py`.


`prerequisite-model.mjs`: internal concept DAG, course scope/order, local question scaffolding and source fingerprints. `check-prerequisites.mjs`: advisory scan of the real bank, generated samples, authored French decks and chapter TeX; reports in ignored build output. See `docs/PREREQUISITES.md`.

`build-annals.py`: structured HTML, original-source SVG figures and downloadable LaTeX for the locally hosted annales bank; source and output hashes in content/data/annals-build.json.

`build-annals-pdf.py`: native course-style annales statement/correction PDFs and their portable source bundle with precompiled vector figures; `data/annals-pdf-build.json` records source/output integrity.

`annals-code.py`: protects literal listings and table-based programs before semantic HTML conversion; retains indentation, source operators, line numbers and mathematical pseudocode. Used by `build-annals.py`; `--html-only` reuses published figures, and `build-annals-pdf.py --reuse-inputs` retains PDF books only when their archived typesetting inputs and output hashes are identical.

`fetch-benford-population.py`: regenerates `site/js/lab/models/benford-data.js` from the World Bank API (country populations, 2022). Needs network; run by hand, never in the build.

`build-mada-t10.py`: the native Malagasy T10 course (unpublished; `COURSES['mada-t10']`, `make tex COURSE=mada-t10`): writes its own French-only student and teacher mains (not in `manifest.json`) from `content/tex/courses/mada-t10/` and leaves the two PDFs in the `mada-t10` folder of the build output (ignored by git); nothing goes to `dist/`.

`check-mada-t10-logic.py`: independent brute-force check of every computation of the chapter 1 (Logique) of that course: the connector tables read back from the TeX unit, equivalences, tautologies, the numbers of the exercises and solutions, the puzzles (knights and knaves, the vase, the four cards), the lamp circuit. Exits 1 on the first disagreement; run it after any change to `content/tex/courses/mada-t10/c01.fr.tex` or `content/tex/courses/mada-t10/corriges/c01.fr.tex`.

`build-mada-t11s.py`: the native Malagasy T11 S course (unpublished; `COURSES['mada-t11s']`, `make tex COURSE=mada-t11s`): same shape as `build-mada-t10.py`, from `content/tex/courses/mada-t11s/`, the two PDFs stay in the git-ignored build output; nothing goes to `dist/`.

`check-mada-t11s-functions.py`: independent check (exact fractions, dense sampling, period scans) of every computation of chapter 1 of that course: images and antecedents, domains, variation, parity, axes and centres, periods and their minimality, the table of the activity read back from the TeX unit, the two problems, and the facts of the laboratory model. Exits 1 on the first disagreement; run it after any change to `content/tex/courses/mada-t11s/c01.fr.tex`, its solutions or `site/js/lab/models/function-symmetry.js`.

`build-bank-mada.py`: `site/js/exercises/bank-mada.js` (the T11 S, T10 and T12 C and D exercises of the online bank, with solutions) generated from `content/tex/mada/t11s/chapitres/*.tex`, `content/tex/mada/t10/chapters/*.tex` and `content/tex/mada/t12/chapitres/*.tex` (T12: `exo` at the end of a chapter and `exe` in the lesson, solutions of the `corrige` part matched by quoted label, number or order, the book chapter given to each series that lists it in `chapitres.json`; the past papers and supplements of the T12 folder have no chapter, so they are not imported; T10 solutions come from `content/malagasy/source/t10/solutions/` and are attached only when the statement is word for word the one they were written for; tabulars become arrays; algorithms, listings, figures and the hors programme challenges are skipped and printed): `$..$` to `\(..\)`, book macros expanded, lists to parts when the solution splits the same way, a figure of a solution replaced by a note, an exercise whose statement needs a figure skipped and printed. `--check` compares the committed file; run by hand after a change to those TeX files.
