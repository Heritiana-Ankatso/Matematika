"""Terminale decks come from the lessons and from nothing else (owner, 30 November 2026).

The lesson units content/tex/courses/terminale/chapitres/C??.{fr,en}.tex are the only source of the Terminale slides:
there is no hand-written deck and no draft to drift from them. This check keeps it so, without compiling TeX:
 1. no hand-written Terminale deck or draft exists;
 2. the French and English lessons give the same slides (same number, same kinds, same figures), so every deck is shared;
 3. the committed deck dist/slides/data/terminale-NN.json is exactly what the lessons give today (a lesson edited without
    `make slides` fails here, with the first slide that differs);
 4. every canvas of WIDGETS for these decks names one unit of the lesson (read on its French title) and sits right after
    the last slide of that unit;
 5. no school, teacher or Drive identifier in a slide.
"""
import importlib.util, json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tests'))
sys.path.insert(0, str(ROOT / 'build'))
from mxbuild.slide_editions import combine_sequences
import banned

spec = importlib.util.spec_from_file_location('build_slides', ROOT / 'scripts/build-slides.py')
bs = importlib.util.module_from_spec(spec); spec.loader.exec_module(bs)

bad = []
def fail(*msg): bad.append(' '.join(str(m) for m in msg)); print(*msg)

# 1. nothing hand-written
for stale in [*(ROOT / 'content/slides').glob('terminale-*.json'), *(ROOT / 'content/slides/draft').glob('terminale-*')]:
    fail(stale.relative_to(ROOT), ': a hand-written Terminale deck or draft; the slides are generated from the lessons, delete it')

KEYS = ('k', 't', 'b', 'a', 'h', 'f')
decks = [d for d in bs.files() if d[1] == 'terminale']
if not decks: fail('no Terminale lesson found')
for cid, course, n, fr, en, fn in decks:
    sequences, _ = bs.extract_deck(cid, course, n, fr, en, fn)
    if cid in bs.FRENCH_ONLY_LESSONS:
        if set(sequences) != {'fr'}: fail(cid, ': a French-only lesson must have no English twin, found', sorted(sequences))
    elif set(sequences) != {'fr', 'en'}: fail(cid, ': needs a French and an English lesson, found', sorted(sequences)); continue
    combined = combine_sequences(sequences)
    # 2. one shared sequence
    if cid not in bs.FRENCH_ONLY_LESSONS and any('slides' in e for e in combined['editions'].values()):
        a, b = sequences['fr'], sequences['en']
        why = f'{len(a)} slides in French, {len(b)} in English' if len(a) != len(b) else next(
            (f'slide {i}: {x["k"]} in French, {y["k"]} in English' for i, (x, y) in enumerate(zip(a, b)) if x['k'] != y['k']), 'figure counts differ')
        fail(cid, ': the French and English lessons give different slide sequences (', why, '); fix the lesson twin'); continue
    # 4. widgets resolve, then compare with the committed deck
    problems = []
    slides = bs.add_widgets(cid, [dict(s) for s in combined['slides']], problems)
    for p in problems: fail(p)
    committed = ROOT / 'dist/slides/data' / f'{cid}.json'
    if not committed.exists(): fail(cid, ': dist/slides/data deck missing; run make slides'); continue
    deck = json.loads(committed.read_text(encoding='utf8'))
    want, have = [s for s in slides], deck['slides']
    if len(want) != len(have): fail(cid, f': committed deck has {len(have)} slides, the lessons give {len(want)}; run make slides'); continue
    for i, (w, h) in enumerate(zip(want, have)):
        for key in KEYS + ('w',):
            if key == 't' and w['k'] == 'title': continue   # the title slide carries the catalogue title
            if w.get(key) != h.get(key):
                fail(cid, f': slide {i} ({w["k"]}) differs from the lesson in "{key}"; run make slides'); break
    # 4b. each canvas follows the last slide of a single unit
    for i, s in enumerate(want):
        if s['k'] != 'widget': continue
        before, after = want[i - 1], want[i + 1] if i + 1 < len(want) else None
        if after and after['k'] != 'widget' and after['t'] == before['t']:
            fail(cid, f': canvas at slide {i} cuts the unit "{before["t"][0]}" in two')
    # 5. identifiers
    for i, s in enumerate(have):
        for key in ('b', 'a', 'h'):
            for text in (s.get(key) or []) if isinstance(s.get(key), list) else [s.get(key) or '']:
                if banned.findings(text): fail(cid, i, 'identifier')

print('slides check:', 'OK' if not bad else f'{len(bad)} problems'); sys.exit(1 if bad else 0)
