"""Dependency-driven preparation of every linked publication product.

The tracked receipt is a build cache, not an editorial source. A normal checkout
already has one. --adopt is a one-time migration after validating retained
products, never a publication shortcut for changed mathematical sources.
"""
import argparse
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path
from . import ROOT, DIST, catalog, content_index, site

STATE = ROOT / 'content/data/build-state.json'
IGNORED = {'.aux', '.log', '.toc', '.out', '.pyc'}


def fingerprint(patterns, config=None):
    h = hashlib.sha256(json.dumps(config, sort_keys=True, ensure_ascii=False).encode())
    paths = {p for pattern in patterns for p in ROOT.glob(pattern)
             if p.is_file() and p.suffix not in IGNORED and '__pycache__' not in p.parts}
    for p in sorted(paths):
        h.update(p.relative_to(ROOT).as_posix().encode())
        h.update(p.read_bytes())
    return h.hexdigest()


def inputs():
    manifest = catalog.load()
    from .pipeline import COURSES
    result = {}
    for course, book in manifest['books'].items():
        result['course:' + course] = fingerprint(
            [f'content/tex/courses/{course}/**/*', 'content/tex/core/**/*',
             'content/data/glossary.json', COURSES.get(course, ['unsupported'])[0], 'build/mxbuild/tex.py',
             'build/mxbuild/twin.py', 'build/mxbuild/books.py'],
            {'book': book, 'chapters': [c for c in manifest['catalog']['chapters'] if c['course'] == course]})
    result['t12'] = fingerprint(['content/tex/mada/t12/**/*', 'scripts/build-mada.py', 'build/mxbuild/t12.py'])   # T12 C/D book: compiled, cut, checked
    if 'annalsBank' in manifest:
        result['annals'] = fingerprint(['content/tex/annals/**/*', 'content/tex/core/**/*', 'scripts/build-annals.py', 'scripts/annals-code.py', 'scripts/build-annals-pdf.py'], manifest['annalsBank'])
    result['static-site'] = fingerprint(['site/**/*', 'content/data/edition.json', 'editions/*/scope.json'])
    result['analyse-1'] = fingerprint(['content/university/analyse-1/**/*', 'scripts/build-analyse1.py', 'scripts/build-algebre1.py', 'scripts/unilesson.py',
                                       'site/styles/algebra1.css', 'site/styles/analysis1.css', 'site/js/algebra1-*.js', 'site/js/analysis1-*.js'],
                                      [s for s in manifest['university']['sections'] if s['id'] == 'analyse-1'])
    result['algebre-1'] = fingerprint(['content/university/algebre-1/**/*', 'scripts/build-algebre1.py', 'scripts/unilesson.py', 'site/styles/algebra1.css', 'site/js/algebra1-*.js'],
                                      [s for s in manifest['university']['sections'] if s['id'] == 'algebre-1'])
    result['foundations'] = fingerprint(
        ['content/tex/university/foundations/**/*', 'content/slides/university/foundations/*',
         'scripts/build-university.py'],
        [s for s in manifest['university']['sections'] if s['id'] == 'foundations'])
    # The web lessons of Fondements and of the module, from their TeX sources (scripts/build-university-lessons.py).
    result['university-lessons'] = fingerprint(
        ['content/tex/university/foundations/sections/*', 'content/tex/university/foundations/answers/*',
         'content/university/module-maths/3_Sources_LaTeX/cahier/*', 'scripts/unilesson.py', 'scripts/build-university-lessons.py'],
        [s for s in manifest['university']['sections'] if s['id'] in ('foundations', 'module-maths')])
    result['module-tex'] = fingerprint(['content/university/module-maths/3_Sources_LaTeX/**/*','scripts/build-module-maths.py'])
    result['module'] = fingerprint(['content/university/module-maths/**/*', 'scripts/build-module-maths.py'],
                                  [s for s in manifest['university']['sections'] if s['id'] == 'module-maths'])
    result['slides'] = fingerprint(
        ['content/slides/**/*', 'content/tex/courses/**/*', 'content/tex/core/**/*', 'content/tex/mada/**/*',
         'scripts/build-slides.py','build/mxbuild/slide_editions.py','build/mxbuild/mada.py'], {'chapters':manifest['catalog']['chapters'],'courses':manifest['catalog']['courses']})
    result['slide-exports']=fingerprint(['scripts/export-slides.py','site/js/live-curriculum.js','site/js/edition-scope.js','content/data/edition.json','editions/*/scope.json','build/mxbuild/refresh.py','build/mxbuild/slide_editions.py','site/slides/*','site/js/canvas-navigation.js','site/js/camera3d.js','site/js/lab/**/*','site/js/math.js','site/js/object-kit.js','site/js/fourier-model.js','site/js/gallery/gallery-math.js','site/js/inference-content.js','dist/slides/data/*.json','dist/slides/fig/*.svg'])
    result['lectures']=fingerprint(['scripts/build-lecture-slides.py','content/tex/core/**/*','build/mxbuild/slide_editions.py','dist/slides/data/*.json','dist/slides/fig/*.svg'])
    result['sources'] = fingerprint(['content/tex/courses/**/*', 'content/tex/core/**/*',
                                     'scripts/publish-sources.py'],
                                    {'books': manifest['books'], 'courses': manifest['catalog']['courses']})
    result['mada'] = fingerprint(['scripts/build-mada.py', 'build/mxbuild/t12.py'], mada_records(manifest))
    return result


MADA = ('t10', 't11s', 't12c', 't12d')   # Malagasy courses: PDFs cut by scripts/build-mada.py (T10, T11 S from the Mada-Boky books; T12 from content/tex/mada/t12, --t12)
MADA_SOURCES = ('t10', 't11s', 't12-')   # names of the compiled books in the manifest


def mada_records(manifest):
    ours = lambda cid: str(cid).split('-')[0] in MADA
    cat, comp = manifest['catalog'], manifest['companion']
    return {'courses': [c for c in cat['courses'] if c['id'] in MADA], 'chapters': [c for c in cat['chapters'] if ours(c['id'])],
            'resources': [r for r in cat['resources'] if ours(r['chapter'])], 'companion': [c for c in comp['chapters'] + comp['supplements'] if ours(c['id'])],
            'sources': [s for s in cat['sources'] + comp['sources'] if s['name'].startswith(MADA_SOURCES)]}


def changed_jobs(before, after):
    return [key for key, digest in after.items() if before.get(key) != digest]


def command(*args):
    subprocess.run(list(args), cwd=ROOT, check=True)


def run_job(key):
    if key.startswith('course:'):
        from . import pipeline
        course = key.split(':', 1)[1]
        if course not in pipeline.COURSES:
            raise ValueError(f'No PDF builder configured for {course}; configure it before publication')
        if pipeline.build_tex([course], force=True):
            raise RuntimeError('Course build failed: ' + course)
    elif key == 'annals':
        for script in ('build-annals.py', 'build-annals-pdf.py'):
            if subprocess.run([sys.executable, 'scripts/' + script, '--check'], cwd=ROOT, capture_output=True).returncode:
                command(sys.executable, 'scripts/' + script)
    elif key == 'static-site':
        # site.write() below copies source and updates linked catalogue metadata.
        return
    elif key == 'algebre-1':
        command(sys.executable, 'scripts/build-algebre1.py')
    elif key == 'analyse-1':
        command(sys.executable, 'scripts/build-analyse1.py')
    elif key == 'foundations':
        if any(s['id'] == 'foundations' for s in catalog.load()['university']['sections']):
            command(sys.executable, 'scripts/build-university.py')
    elif key == 'university-lessons':
        command(sys.executable, 'scripts/build-university-lessons.py')
    elif key == 'module-tex':
        command(sys.executable, 'scripts/build-module-maths.py', '--compile')
    elif key == 'module':
        if any(s['id'] == 'module-maths' for s in catalog.load()['university']['sections']):
            command(sys.executable, 'scripts/build-module-maths.py')
    elif key in ('slides','slide-exports','lectures'):
        # Reuse verified lecture assets when only interactive widgets changed.
        # The checker compares every generated TeX source, source archive and PDF hash.
        if key == 'lectures' and subprocess.run([sys.executable,'scripts/build-lecture-slides.py','--check'],cwd=ROOT,capture_output=True).returncode == 0:
            print('Lecture sources and retained editions already match.',flush=True)
            return
        script={'slides':'build-slides.py','slide-exports':'export-slides.py','lectures':'build-lecture-slides.py'}[key]
        command(sys.executable,'scripts/'+script)
    elif key == 'sources':
        command(sys.executable, 'scripts/publish-sources.py')
    elif key == 't12':
        command(sys.executable, 'scripts/build-mada.py', '--t12')
    elif key == 'mada':
        # T10 and T11 S live in another repository, T12 compiles with pdfLaTeX (scripts/build-mada.py --t12): here we only check that every file named by the records was cut.
        rec = mada_records(catalog.load())
        paths = [e['path'] for r in rec['resources'] for e in r['editions'].values()] + [e['path'] for c in rec['companion'] for f in c['files'] for e in f['editions'].values()]
        missing = [p for p in paths if not (DIST / p.removeprefix('./')).is_file()]
        if missing:
            raise RuntimeError('Malagasy PDFs missing; run scripts/build-mada.py --books <Mada-Boky>/Livres (T10, T11 S) or --t12 (T12 C, D): ' + ', '.join(missing[:5]))


def catalogue_core():
    """The catalogue as the slide exports embed it (the asset versions live in their own module, left out)."""
    return content_index.MODEL.read_text() if content_index.MODEL.exists() else ''


def cleanup(previous):
    """Delete only old generated university assets that no longer have a record."""
    current = json.loads(content_index.UNIVERSITY.read_text())
    keep = {f['path'] for f in current['files'].values()}
    for record in previous.get('files', {}).values():
        path = DIST / record['path']
        if record['path'] not in keep and path.is_relative_to(DIST / 'resources/university'):
            path.unlink(missing_ok=True)


def output_hashes():
    outputs = {}
    for folder in ('resources', 'slides', 'sources'):
        for p in sorted((DIST / folder).rglob('*')):
            if p.is_file():
                outputs[p.relative_to(ROOT).as_posix()] = hashlib.sha256(p.read_bytes()).hexdigest()
    outputs[content_index.MODEL.relative_to(ROOT).as_posix()] = hashlib.sha256(content_index.MODEL.read_bytes()).hexdigest()
    return outputs


EXPORTS = 'dist/slides/export/'


def restore_exports(saved):
    """The slide exports (dist/slides/export, about 95 MB) are not committed: they are rebuilt from the committed decks
    and figures by scripts/export-slides.py, byte for byte, in about a second. A fresh clone or a CI runner rebuilds the
    missing ones here; the receipt's output hashes then prove they equal what was built and reviewed."""
    wanted = [p for p in saved.get('outputs', {}) if p.startswith(EXPORTS)]
    if wanted and any(not (ROOT / p).is_file() for p in wanted):
        print('Rebuilding the slide exports (not committed).', flush=True)
        run_job('slide-exports')


def prepare(check=False, adopt=False):
    previous = json.loads(content_index.UNIVERSITY.read_text())
    saved = json.loads(STATE.read_text()) if STATE.exists() else {}
    restore_exports(saved)
    now = inputs()
    removed=set(saved.get('inputs',{}))-set(now)
    if removed:raise ValueError('Removed build targets need an explicit asset migration: '+', '.join(sorted(removed)))
    dirty = changed_jobs(saved.get('inputs', {}), now)
    if check:
        if dirty:
            raise ValueError('Content dependencies changed; run make site: ' + ', '.join(dirty))
        stale = content_index.write(check=True)
        if stale:
            generated = content_index.generate()
            detail = []
            for path in stale:
                expected = generated[ROOT / path]
                actual = (ROOT / path).read_text() if (ROOT / path).exists() else ''
                at = next((i for i, (a, b) in enumerate(zip(actual, expected)) if a != b),
                          min(len(actual), len(expected)))
                detail.append(str(path) + ' at character ' + str(at) +
                              ': actual=' + repr(actual[at:at + 110]) +
                              ', expected=' + repr(expected[at:at + 110]))
            raise ValueError('Linked catalogue metadata is stale; run make site. ' + '; '.join(detail))
        if saved.get('outputs') != output_hashes():
            raise ValueError('Generated products changed or are missing; run make site and review the rebuilt outputs')
        from . import offline
        if offline.write(check=True):
            raise ValueError('Offline manifest is stale (dist/sw.js does not match the shell files of dist/); run make site')
        print('Content dependencies, catalogue views and published products match.')
        return
    if not saved and not adopt:
        raise ValueError('Build receipt missing. Restore it from main; adopt only after validating retained products.')
    if saved and not dirty and saved.get('outputs') != output_hashes():
        raise ValueError('Published outputs changed without source changes; restore or rebuild their source before updating the receipt')
    if not adopt:
        pending = set(dirty)
        for key in now:
            if key not in pending:
                continue
            print('Refreshing content dependency:', key, flush=True)
            run_job(key)
            # Builders may update shared inputs and other outputs. Recheck later jobs.
            pending.update(changed_jobs(saved.get('inputs', {}), inputs()))
    core = catalogue_core()
    # Exports embed generated figures and must follow every producer.
    if not adopt and ('slides' in pending or 'slide-exports' in pending):
        run_job('slide-exports')
    catalog.write()
    site.write()
    content_index.write()
    cleanup(previous)
    # Pruning changes the asset map, so regenerate it before versioning entry scripts.
    content_index.write()
    site.write()
    # Lab decks also embed the catalogue (without its asset versions): a catalogue change, such as a new university
    # collection, makes them stale, and it is only known once the catalogue above is final.
    if not adopt and catalogue_core() != core:
        run_job('slide-exports')
        content_index.write()
        site.write()
    receipt = {'schema': 1, 'inputs': inputs(), 'outputs': output_hashes()}
    STATE.write_text(json.dumps(receipt, ensure_ascii=False, indent=2) + '\n')
    print('Content prepared: derived catalogues, source copies, downloads and cache versions.')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--adopt', action='store_true')
    args = parser.parse_args()
    prepare(check=args.check, adopt=args.adopt)


if __name__ == '__main__':
    main()

