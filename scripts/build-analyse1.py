"""Build the Analyse 1 university course (functions of one real variable): web lessons, three XeLaTeX editions and the
exam papers, from one source per lesson in content/university/analyse-1/.

Same dialect, parser and renderers as Algèbre 1: this script loads scripts/build-algebre1.py and points it at this
course (configure). Its own interactive figures live in site/js/analysis1-widgets.js (pure maths in analysis1-model.js);
the QCM series and question banks reuse the Algèbre 1 engine. --check verifies the receipt without TeX; --web rebuilds
only the pages while drafting.
"""
import argparse, importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('algebre1_engine', ROOT / 'scripts/build-algebre1.py')
engine = importlib.util.module_from_spec(spec); spec.loader.exec_module(engine)

engine.MACROS.update({
    'ee': (0, r'\mathrm{e}'), 'ii': (0, r'\mathrm{i}'), 'dd': (0, r'\mathrm{d}'), 'Ent': (0, r'\operatorname{E}'),
    'Df': (0, r'\mathcal{D}'), 'ch': (0, r'\operatorname{ch}'), 'sh': (0, r'\operatorname{sh}'),
    'ff': (2, r'\left[#1,#2\right]'), 'oo': (2, r'\left]#1,#2\right['), 'of': (2, r'\left]#1,#2\right]'), 'fo': (2, r'\left[#1,#2\right['),
    'limx': (1, r'\lim_{x\to #1}'), 'sgn': (0, r'\operatorname{sgn}'), 'Cl': (1, r'\mathcal{C}^{#1}'),
})
engine.WIDGET_TITLES.update({
    'epsdelta': 'Le jeu des ε et des δ', 'sequences': 'Limites et suites : la caractérisation séquentielle',
    'ivt': 'Valeurs intermédiaires et dichotomie', 'inverse': 'Fonction réciproque : le miroir y = x',
    'tangent': 'De la sécante à la tangente', 'mvt': 'Rolle et les accroissements finis', 'taylor': 'Approcher une fonction par des polynômes',
    'extrema': 'Points critiques et extrema d’une famille de fonctions',
})
engine.UNICODE.update({r'\ee': 'e', r'\varepsilon': 'ε', r'\delta': 'δ', r'\mapsto': '↦', r'\pi': 'π', r'\le': '≤', r'\ge': '≥'})
engine.ASSETS.update({
    'an-css': ROOT / 'site/styles/analysis1.css', 'an-js': ROOT / 'site/js/analysis1-widgets.js', 'an-model': ROOT / 'site/js/analysis1-model.js',
    **{p.stem: p for p in sorted((ROOT / 'site/js').glob('analysis1-bank-*.js'))},
})
engine.configure(
    ROOT / 'content/university/analyse-1', ROOT / 'dist/resources/university/analyse-1', ROOT / 'content/data/analyse1-build.json', 'analyse-1',
    name='Analyse 1', bank_size='plus de trente', tex_name='Analyse~1', sty='analyse1', store='analyse1-progress', prefix='mx-analyse1-',
    subject='Fonctions d’une variable réelle : limites, continuité, monotonie, dérivabilité, accroissements finis',
    footer='Analyse 1 · fonctions d’une variable réelle · première année de licence · Matematika. Textes, démonstrations, figures et exercices originaux.',
    scripts=[ROOT / 'scripts/build-algebre1.py', Path(__file__)], css=['css', 'an-css'], modules=['js', 'an-js'],
    exams={'analyse-1-partiel': 'partiel', 'analyse-1-examen': 'examen'},
)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--check', action='store_true'); ap.add_argument('--web', action='store_true', help='web pages only (drafting)')
    a = ap.parse_args(); engine.build(a.check, a.web)
