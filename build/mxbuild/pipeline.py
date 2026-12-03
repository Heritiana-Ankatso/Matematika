"""Course builds and the check suite.

`tex`: run a course builder (cached on a hash of its inputs), regenerate the catalogue
and republish the sources. `check`: every pre-push check from the brief, in one command.
"""
import os, re, subprocess, sys, time
from pathlib import Path
from . import ROOT, tex
from . import catalog

def chapter_numbers(course):
    return sorted(c['number'] for c in catalog.load()['catalog']['chapters'] if c['course'] == course and c['number'] > 0)


PY = sys.executable
# Extra inputs per course beyond its TeX tree and the core (paths relative to the repository root).
INPUTS = {
    'enrichment': ['content/data/enrichment.json', 'scripts/enrichment_sections.py', 'build/mxbuild/enrichment.py'],
}
COMMON_INPUTS = ['content/data/manifest.json', 'build/mxbuild/pdf.py']
# Course -> builder command (relative to the repository root). The builders still live in scripts/ until phase B.
COURSES = {
    'automatismes': ['scripts/build-automatismes.py'],
    'stmg': ['scripts/build-stmg.py'],
    'seconde': ['scripts/build-tex-resources.py', 'seconde', '--chapters', *map(str, chapter_numbers('seconde'))],
    'premiere': ['scripts/build-tex-resources.py', 'premiere', '--chapters', *map(str, chapter_numbers('premiere')), '--appendices'],
    'terminale': ['scripts/build-tex-resources.py', 'terminale', '--chapters', *map(str, chapter_numbers('terminale')), '--appendices'],
    'expertes': ['scripts/build-expertes.py'],
    'enrichment': ['scripts/build-enrichment.py'],
    'mada-t10': ['scripts/build-mada-t10.py'],   # native Malagasy T10 course, unpublished: PDFs stay in build/out
    'mada-t11s': ['scripts/build-mada-t11s.py'],   # native Malagasy T11 S course, unpublished: PDFs stay in build/out
}


def run(cmd, **kw):
    print('$', ' '.join(cmd), flush=True)
    # MX_PIPELINE tells builders they run under the pipeline (cache, /ID restore), so they skip their direct-run note
    return subprocess.run(cmd, cwd=ROOT, env={**os.environ, 'MX_PIPELINE': '1', **kw.pop('env', {})}, **kw)


def changed_pdfs():
    """Modified or new PDFs under dist/resources (every untracked file listed, paths unquoted)."""
    out = subprocess.run(['git', 'status', '--porcelain', '-z', '-uall', '--', 'dist/resources'], cwd=ROOT,
                         capture_output=True, text=True).stdout
    return [e[3:] for e in out.split('\0') if e.endswith('.pdf') and 'D' not in e[:2]]   # deleted, staged or not


PDF_ID = re.compile(rb'/ID\s*\[.*?\]>>', re.S)   # /ID pair (hex or literal strings) at the end of the trailer


def _without_id(pdf):
    """PDF bytes without the trailer's /ID and the startxref offset (the only bytes a rebuild changes by itself)."""
    body, _, trailer = pdf.rpartition(b'\ntrailer')
    return body + PDF_ID.sub(b'>>', trailer.split(b'startxref')[0])


def restore_unchanged(pdfs):
    """Put back the committed copy of every rebuilt PDF that differs from it only in its random /ID (rebuilding a
    course after a core change must not rewrite every binary in the repository); returns the PDFs still changed."""
    kept = []
    for p in pdfs:
        old = subprocess.run(['git', 'show', f'HEAD:{p}'], cwd=ROOT, capture_output=True).stdout
        new = (ROOT / p).read_bytes()
        if old and _without_id(old) == _without_id(new):
            (ROOT / p).write_bytes(old)
        else: kept.append(p)
    if len(kept) < len(pdfs):
        print(f'{len(pdfs) - len(kept)} rebuilt PDF(s) identical to the committed ones apart from /ID: committed copies kept')
    return kept


def build_tex(courses, force=False):
    for course in courses:
        script = COURSES[course]
        extra = [script[0], *INPUTS.get(course, []), *COMMON_INPUTS]
        if not force and tex.cache_get(course) == tex.inputs_hash(course, extra):
            print(f'{course}: unchanged since the last build (cache), skipped'); continue
        t0 = time.time()
        if run([PY, *script]).returncode: return 1
        # taken after the build: builders may write generated sources (enrichment) or the manifest
        tex.cache_put(course, tex.inputs_hash(course, extra))
        print(f'{course}: built in {time.time() - t0:.0f} s')
    restore_unchanged(changed_pdfs())
    if run([PY, 'scripts/finalize-resources.py']).returncode: return 1
    return run([PY, 'scripts/publish-sources.py']).returncode


CHECKS = [
    ('algorithm and program conversion', [PY, 'tests/test_annals_code.py']),
    ('self-hosted annales structure and sources', [PY, 'scripts/build-annals.py', '--check']),
    ('native annales books and sources', [PY, 'scripts/build-annals-pdf.py', '--check']),
    ('prerequisite report generation (advisory)', ['node', 'scripts/check-prerequisites.mjs']),
    ('Algèbre 1 sources and editions', [PY, 'scripts/build-algebre1.py', '--check']),
    ('university web lessons (Fondements, module)', [PY, 'scripts/build-university-lessons.py', '--check']),
    ('Analyse 1 sources and editions', [PY, 'scripts/build-analyse1.py', '--check']),
    ('content dependencies and linked views', [PY, '-m', 'mxbuild.refresh', '--check']),
    ('content propagation tests', [PY, 'tests/test_content_dependencies.py']),
    ('npm test', ['npm', 'test']),
    ('npm run check', ['npm', 'run', 'check']),
    ('catalogue up to date', [PY, '-m', 'mxbuild', 'catalog', '--check']),
    ('dist/ matches site/', [PY, '-m', 'mxbuild', 'site', '--check']),
    ('banned content', [PY, 'tests/banned.py']),
    ('publication privacy surfaces', [PY, 'tests/privacy_scan.py']),
    ('publication privacy fixtures', [PY, 'tests/test_privacy_scan.py']),
    ('independent language editions', [PY, 'tests/test_resource_editions.py']),
    ('independent slide editions', [PY, 'tests/test_slide_editions.py']),
    ('FR/EN twin parity (maths and figures)', [PY, 'tests/twin_parity.py']),
    ('PDF editions: language policy, parity and safe links', [PY, 'tests/pdf_parity.py']),
    ('stated counts match the content', [PY, 'tests/count_claims.py']),
    ('twin tool unit tests', [PY, 'tests/test_twin.py']),
    ('English units up to date', [PY, '-m', 'mxbuild', 'twin', 'check']),
    ('TeX unit lint', [PY, 'tests/tex_lint.py']),
    ('enrichment units match the JSON', [PY, '-m', 'mxbuild', 'enrichment', '--check']),
    ('enrichment converter tests', [PY, 'tests/test_enrichment.py']),
    ('notation: class and web agree, rewrite', [PY, 'tests/test_notation.py']),
    ('Malagasy books converter (T12 vocabulary, synthetic)', [PY, 'tests/test_mada.py']),
    ('T12 C/D sources: anonymous, no third-party exercise, index', [PY, 'tests/test_t12_sources.py']),
    ('T12 C/D published PDFs and records match the index', [PY, 'tests/test_t12_pdfs.py']),
    ('slide MathJax table from mx-math', [PY, '-m', 'mxbuild', 'notation', '--check']),
    ('slides check', [PY, 'tests/slides_check.py']),
    ('slide HTML exports: up to date, skill lint', [PY, 'tests/slides_export_check.py']),
    ('lecture Beamer sources and PDFs', [PY, 'scripts/build-lecture-slides.py', '--check']),
    ('DOM interaction smoke', ['npm', 'run', 'test:dom']),
    ('applied mathematics: sources and downloads', [PY, 'scripts/build-module-maths.py', '--check']),
    ('university collection: sources and downloadable files', [PY, 'scripts/build-university.py', '--check']),
    ('browser', [PY, 'tests/run_browser.py']),
    ('slides smoke', [PY, 'tests/slides_smoke.py']),
]


def check(fast=False):
    import os
    env = dict(os.environ, PYTHONPATH=str(ROOT / 'build'))
    failed = []
    for name, cmd in CHECKS:
        if fast and name in ('browser', 'slides smoke'): continue
        t0 = time.time()
        r = subprocess.run(cmd, cwd=ROOT, env=env, capture_output=True, text=True)
        ok = r.returncode == 0
        print(f"{'ok  ' if ok else 'FAIL'} {name} ({time.time() - t0:.0f} s)", flush=True)
        if ok and name == 'prerequisite report generation (advisory)': print(r.stdout.strip(), flush=True)
        if not ok: failed.append(name); print((r.stdout + r.stderr)[-3000:])
    hits = subprocess.run(['git', 'grep', '-nE', r'drive\.google|docs\.google'], cwd=ROOT, capture_output=True, text=True).stdout
    print(f"{'ok  ' if not hits else 'FAIL'} no Drive links in tracked files")
    if hits: failed.append('drive grep')
    return 1 if failed else 0
