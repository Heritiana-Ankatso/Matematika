"""Offline support: the precache manifest of the application shell, inlined into the served service worker.

site/sw.js is the hand-written worker with one placeholder line (`self.__MX_SHELL = null;`). The build writes
dist/sw.js = that source with the placeholder replaced by the manifest: the list of shell files of dist/ with the hash
of their content, and a version derived from that list. A changed shell file therefore changes dist/sw.js, which is
how a browser learns that a new version exists (docs/OFFLINE.md). Deterministic: sorted, no timestamps.
"""
import gzip, hashlib, json, posixpath, re
from . import ROOT, DIST

SOURCE = ROOT / 'site' / 'sw.js'
OUTPUT = DIST / 'sw.js'
PLACEHOLDER = 'self.__MX_SHELL = null;'

# The application shell: what every page needs to start (owner, 22 November 2026: a smaller offline copy). The page,
# the stylesheets, the current look's fonts and the modules that js/app.js imports statically (the shell of
# docs/REBUILD_PLAN.md stage 1). A page's own code, MathJax, PDFs, decks and portraits are cached when they are opened
# (runtime cache of the worker), so a page never opened online is not available offline.
SHELL = ['index.html', 'styles/*.css', 'fonts/*.woff2']
SHELL_ENTRY = 'js/app.js'
# Small indexes that pages fetch when they open (the dashboard and the slides page). Skipped above MAX_DATA bytes.
START_DATA = ['slides/data/index.json', 'slides/lectures/index.json']
MAX_DATA = 256 * 1024
IMPORT = re.compile(r'^\s*(?:import|export)\s[^\'"`;]*?from\s*["\']([^"\']+)["\']|^\s*import\s*["\']([^"\']+)["\']', re.M)


def shell_modules(root):
    """The modules reached from js/app.js by static imports and re-exports (relative paths of root)."""
    seen, todo = set(), [SHELL_ENTRY]
    while todo:
        rel = todo.pop()
        path = root / rel
        if rel in seen or not path.is_file():
            continue
        seen.add(rel)
        for m in IMPORT.finditer(path.read_text(encoding='utf-8')):
            spec = (m.group(1) or m.group(2)).split('?')[0]
            if spec.startswith('.'):
                todo.append(posixpath.normpath(posixpath.join(posixpath.dirname(rel), spec)))
    return seen


def _hash(path):
    return hashlib.sha1(path.read_bytes()).hexdigest()[:10]   # same rule as the import map (site.py)


def shell_files(root=None):
    """Sorted relative paths of the files of `root` (default dist/) that the worker precaches."""
    root = root or DIST
    found = {p for pattern in SHELL for p in root.glob(pattern) if p.is_file()}
    found |= {root / f for f in shell_modules(root)}
    found |= {root / f for f in START_DATA if (root / f).is_file() and (root / f).stat().st_size <= MAX_DATA}
    return sorted(p.relative_to(root).as_posix() for p in found)


def manifest(root=None):
    """{'version', 'bytes', 'files': [[path, hash], ...], 'known': [[path, hash], ...]} for the shell of `root` (default
    dist/). `known` lists the other modules with their hash: the worker checks a module it fetches later against it, so a
    page of one version never runs a module of another (docs/OFFLINE.md)."""
    root = root or DIST
    shell = shell_files(root)
    files = [[f, _hash(root / f)] for f in shell]
    known = [[p.relative_to(root).as_posix(), _hash(p)] for p in sorted(root.glob('js/**/*.js')) if p.relative_to(root).as_posix() not in shell]
    version = hashlib.sha1(json.dumps([files, known], separators=(',', ':')).encode()).hexdigest()[:16]
    return {'version': version, 'bytes': sum((root / f).stat().st_size for f, _ in files), 'files': files, 'known': known}


# ------------------------------------------------------------------ one class saved for offline (site/js/offline-pack.js)
# dist/offline/<course>.json lists what the lessons, exercises and slides of a class load, with the addresses the pages
# really request (the versioned ones of the import maps and of asset-versions.js), so the worker finds them again.
PACK_ENTRIES = ['js/v8/lycee.js', 'js/v8/copybook.js', 'js/bank-page.js', 'js/dock.js', 'js/teacher-dashboard.js',
                'js/automatismes.js', 'js/slides-page.js', 'js/resources-data.js', 'js/offline-pack.js']
PACK_PLAYER = 'slides/player.js'
MATHJAX = 'vendor/mathjax-tex-svg.js'
ANY_IMPORT = re.compile(IMPORT.pattern + r'|\bimport\(\s*["\']([^"\']+)["\']', re.M)


def closure(root, entries):
    """The modules reached from `entries` by static and dynamic imports."""
    seen, todo = set(), list(entries)
    while todo:
        rel = todo.pop()
        path = root / rel
        if rel in seen or not path.is_file():
            continue
        seen.add(rel)
        for m in ANY_IMPORT.finditer(path.read_text(encoding='utf-8')):
            spec = next(g for g in m.groups() if g).split('?')[0]
            if spec.startswith('.'):
                todo.append(posixpath.normpath(posixpath.join(posixpath.dirname(rel), spec)))
    return seen


def _import_versions(root, page, base):
    """{path: version} of the import map of `page`, whose addresses are relative to `base`."""
    block = re.search(r'<script type="importmap">(.*?)</script>', (root / page).read_text(encoding='utf-8'), re.S)
    out = {}
    for url in json.loads(block[1])['imports'].values():
        path, _, version = url.partition('?v=')
        out[posixpath.normpath(posixpath.join(base, path))] = version
    return out


def _entry(root, path, version, *aliases):
    data = (root / path).read_bytes()
    size = len(data) if path.endswith(('.woff2', '.pdf', '.png', '.jpg')) else len(gzip.compress(data, 6, mtime=0))
    url = f'{path}?v={version}' if version else path
    return [url, size, hashlib.sha1(data).hexdigest()[:10], *[a for a in aliases if a != url]]


def packs(root=None):
    """{course: {'version', 'files': [...], 'pdf': [...]}} for every class that has chapter decks."""
    root = root or DIST
    catalogue = json.loads((root / 'resources' / 'catalog.json').read_text(encoding='utf-8'))
    assets = json.loads(re.search(r'assetVersions = (\{.*\});', (root / 'js/asset-versions.js').read_text(encoding='utf-8'))[1])
    app = _import_versions(root, 'index.html', '')
    player = _import_versions(root, 'slides/player.html', 'slides')

    common = []
    shell = set(shell_files(root))
    for path in sorted(closure(root, PACK_ENTRIES) - shell):
        common.append(_entry(root, path, app.get(path)))
    for path in sorted(closure(root, [PACK_PLAYER])):
        entry = _entry(root, path, player.get(path))
        if entry[0] not in [e[0] for e in common] and not (path in shell and player.get(path) == app.get(path)):
            common.append(entry)
    for path, version in (('slides/player.html', assets.get('slides/player.html')), ('slides/player.css', None)):
        if path == 'slides/player.css':
            version = re.search(r'player\.css\?v=(\w+)', (root / 'slides/player.html').read_text(encoding='utf-8'))[1]
        common.append(_entry(root, path, version, path) if path.endswith('.html') else _entry(root, path, version))
    # the two pages that typeset ask for MathJax under two addresses: one download, two copies
    common.append(_entry(root, MATHJAX, '3.2.2-full', MATHJAX))
    for path in sorted(root.glob('fonts/v8/*latin-*.woff2')):
        if '-ext-' not in path.name:
            common.append(_entry(root, path.relative_to(root).as_posix(), None))

    def versioned(path):
        return f'{path}?v={assets[path]}' if path in assets else path

    out = {}
    for chapter in catalogue['chapters']:
        deck_path = f"slides/data/{chapter['id']}.json"
        if not (root / deck_path).is_file():
            continue
        pack = out.setdefault(chapter['course'], {'files': list(common), 'pdf': []})
        deck = json.loads((root / deck_path).read_text(encoding='utf-8'))
        pack['files'].append(_entry(root, deck_path, assets.get(deck_path), deck_path))
        for figure in sorted(root.glob(f"slides/fig/{chapter['id']}-*.svg")):
            path = figure.relative_to(root).as_posix()
            pack['files'].append(_entry(root, path, None, f"{path}?v={deck.get('figureVersion') or ''}"))
    # the printable booklets of the class, optional (they weigh much more than the lessons)
    for record in catalogue['resources']:
        pack = out.get(record.get('course'))
        for edition in (record.get('editions') or {}).values() if pack else ():
            path = posixpath.normpath(edition['path'])
            if (root / path).is_file() and versioned(path) not in [e[0] for e in pack['pdf']]:
                pack['pdf'].append(_entry(root, path, assets.get(path)))
    for pack in out.values():
        text = json.dumps([pack['files'], pack['pdf']], separators=(',', ':'))
        pack['version'] = hashlib.sha1(text.encode()).hexdigest()[:16]
    return out


def write_packs(check=False):
    """Write dist/offline/<course>.json; returns the stale paths."""
    stale, folder = [], DIST / 'offline'
    wanted = {folder / f'{course}.json': json.dumps(pack, separators=(',', ':')) for course, pack in packs().items()}
    for path, text in sorted(wanted.items()):
        if path.exists() and path.read_text(encoding='utf-8') == text:
            continue
        stale.append(path.relative_to(ROOT))
        if not check:
            folder.mkdir(exist_ok=True)
            path.write_text(text, encoding='utf-8')
    for path in sorted(folder.glob('*.json')):
        if path not in wanted:
            stale.append(path.relative_to(ROOT))
            if not check:
                path.unlink()
    return stale


def render(root=None, source=None):
    """The served worker: site/sw.js with the manifest in place of the placeholder."""
    from .site import edition_text   # the offline page of the worker names the site
    text = edition_text((source or SOURCE).read_text(encoding='utf-8'))
    if text.count(PLACEHOLDER) != 1:
        raise ValueError(f'site/sw.js must contain the line `{PLACEHOLDER}` exactly once')
    data = json.dumps(manifest(root), separators=(',', ':'), ensure_ascii=True)
    return text.replace(PLACEHOLDER, 'self.__MX_SHELL = ' + data + ';')


def write(check=False):
    """Write dist/sw.js; with check=True only report it when it is stale. Returns the stale paths."""
    text = render()
    if OUTPUT.exists() and OUTPUT.read_text(encoding='utf-8') == text:
        return []
    if not check:
        OUTPUT.write_text(text, encoding='utf-8')
    return [OUTPUT.relative_to(ROOT)]
