"""Web lessons of the Fondements mathématiques and Mathématiques appliquées L1 collections, from their LaTeX sources.

The PDFs and the interactive decks of these collections stay as they are (scripts/build-university.py,
scripts/build-module-maths.py). This builder reads the same TeX (content/tex/university/foundations/sections,
content/university/module-maths/3_Sources_LaTeX/cahier), rewrites it into the lesson dialect of scripts/unilesson.py and
writes one readable lesson per sequence, like Algèbre 1 and Fourier: notes, folded examples, the sequence's interactive
deck and laboratory framed in the page, exercises with reminders, hints and solutions. Output:
dist/resources/university/<collection>/lecons/<sequence>.html; receipt content/data/university-lessons-build.json (counts
and outlines read by build/mxbuild/content_index.py). --check verifies the receipt.
"""
import argparse, hashlib, json, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import unilesson as U

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist/resources/university'
RECEIPT = ROOT / 'content/data/university-lessons-build.json'
FOUNDATIONS = ROOT / 'content/tex/university/foundations/sections'
MODULE = ROOT / 'content/university/module-maths/3_Sources_LaTeX/cahier'

# Macros of the two preambles, for MathJax (the lesson pages add them to the Algèbre 1 table).
MACROS = {'ii': r'\mathrm{i}', 'PP': r'\mathcal{P}', 'vide': r'\varnothing', 'card': r'\operatorname{card}', 'bb': [r'\llbracket #1\rrbracket', 1],
          'Rea': r'\operatorname{Re}', 'Ima': r'\operatorname{Im}', 'non': r'\operatorname{non}', 'et': r'\mathbin{\text{et}}',
          'ou': r'\mathbin{\text{ou}}', 'dd': r'\mathrm{d}', 'e': r'\mathrm{e}'}

COLLECTIONS = {
    'foundations': {'name': 'Fondements mathématiques', 'store': 'fondements-progress',
                    'footer': 'Fondements mathématiques · premiers outils du supérieur · Matematika. Cours, ateliers et solutions originaux.',
                    'pdfs': [('../notes-etudiant.pdf', 'Notes de cours étudiant'), ('../guide-enseignant.pdf', 'Guide enseignant et solutions'), ('../sources-latex.zip', 'Sources LaTeX (ZIP)')]},
    'module-maths': {'name': 'Mathématiques appliquées · L1', 'store': 'module-maths-progress',
                     'footer': 'Mathématiques appliquées · première année · Matematika. Cours, exemples, exercices corrigés et contrôles originaux.',
                     'pdfs': [('../cahier-de-travail-autonome.pdf', 'Cahier avec corrigés'), ('../cahier-de-travail-autonome-ENONCES.pdf', 'Cahier : énoncés seuls'),
                              ('../Guide-etudiant.pdf', 'Guide étudiant'), ('../module-complet.zip', 'Le module complet (ZIP)'), ('../sources-latex.zip', 'Sources LaTeX (ZIP)')]},
}


def env_blocks(s, env):
    """[(start, end, body)] of every \\begin{env} ... \\end{env} of s."""
    out = []
    for m in re.finditer(r'\\begin\{' + re.escape(env) + r'\}', s):
        a, b = U.find_end(s, m.end(), env)
        out.append((m.start(), b, s[m.end():a]))
    return out


def common(s):
    """Rewrites shared by both sources: their own environments and inline commands, in the dialect's words."""
    s = U.strip_comments(s)
    s = s.replace(r'\clearpage', '')
    s = re.sub(r'\\renewcommand\{\\titrecourant\}\{[^}]*\}', '', s)
    s = re.sub(r'\\texorpdfstring\{((?:[^{}]|\{[^{}]*\})*)\}\{[^{}]*\}', r'\1', s)
    for a, b in (('propriete', 'proposition'), ('demonstration', 'preuve'), ('piege', 'attention'), ('cadrecas', 'remarque')):
        s = s.replace(r'\begin{' + a + '}', r'\begin{' + b + '}').replace(r'\end{' + a + '}', r'\end{' + b + '}')
    s = re.sub(r'\\begin\{cas\}(?:\[([^\]]*)\])?', lambda m: r'\begin{exemple}[Cas limite' + (' : ' + m[1] if m[1] else '') + ']', s).replace(r'\end{cas}', r'\end{exemple}')
    s = re.sub(r'\\begin\{center\}|\\end\{center\}', '', s)
    s = re.sub(r'\\(?:textsf|textcolor\{[a-z]+\})\{((?:[^{}]|\{[^{}]*\})*)\}', r'\1', s)
    s = re.sub(r'\\bareme\{([^}]*)\}', r'[\1 pts]', s)
    s = s.replace(r'\verif', '(convention)').replace(r'\horsprog\ ', '[HORS PROGRAMME] ').replace(r'\horsprog', '[HORS PROGRAMME]')
    s = re.sub(r'\\texteuro(\{\})?', '€', s)
    s = re.sub(r'-{2,3}', '-', s)   # no en or em dashes in the site's copy (ε-δ)
    s = re.sub(r'\\(?:par|smallskip|medskip|noindent)(?![a-zA-Z])', '\n', s)
    s = re.sub(r'\\ref\{([^}]*)\}', r'\\voir{\1}', s)
    s = re.sub(r'\\subsubsection\*?\{', r'\\subsection{', s)
    s = re.sub(r'\\subsection\*?\{', r'\\section{', s)
    s = re.sub(r'\\textit\{', r'\\emph{', s)
    return s


def item_title(text):
    """« \\textbf{Balise transformée.} Calculer... » gives ('Balise transformée', 'Calculer...')."""
    m = re.match(r'\s*\\textbf\{((?:[^{}]|\{[^{}]*\})*?)\.?\}\s*', text)
    return (m[1].rstrip('.'), text[m.end():]) if m else ('', text)


def exo(title, body, solution, level='-'):
    return f'\\begin{{exo}}[{level}][{title}]\n{body.strip()}\n' + (f'\\begin{{corrige}}\n{solution.strip()}\n\\end{{corrige}}\n' if solution.strip() else '') + '\\end{exo}\n'


def foundations_source(seq):
    s = (FOUNDATIONS / f'ch{seq["pdfChapter"]}.tex').read_text()
    s = re.sub(r'\\ifprof.*?\\fi\n?', '', s, flags=re.S)
    s = common(s)
    s = re.sub(r'\\section\{(?:[^{}]|\{[^{}]*\})*\}\n?', '', s, count=1)   # the title comes from the manifest
    head = []
    (a, b, body), = env_blocks(s, 'objectif')[:1]
    head.append('\\begin{objectifs}\n\\item ' + body.strip() + '\n\\end{objectifs}\n')
    s = s[:a] + s[b:]
    # The workshops and their solutions become exercises with folded solutions.
    work = re.search(r'\\section\{Ateliers autonomes\}\s*\\begin\{enumerate\}', s)
    ans = common((FOUNDATIONS.parent / 'answers' / f'ch{seq["pdfChapter"]}.tex').read_text())   # the solutions (teacher edition input)
    sol = re.search(r'\\section\{Solutions des ateliers\}\s*\\begin\{enumerate\}', ans)
    items = U.split_items(s[work.end():U.find_end(s, work.end(), 'enumerate')[0]])
    answers = U.split_items(ans[sol.end():U.find_end(ans, sol.end(), 'enumerate')[0]])
    assert len(items) == len(answers), seq['id']
    exos = ''.join(exo(*item_title(q), r) for q, r in zip(items, answers))
    course = s[:work.start()]
    # The exploration opens the lesson with the sequence's interactive deck.
    course = re.sub(r'(\\section\{Explorer[^}]*\}.*?)(?=\\section\{)', lambda m: m[1].rstrip() + f'\n\\diaporama{{../slides/{seq["slide"]}}}{{Diaporama interactif : {seq["title"][0]}}}\n' + ''.join(f'\\labo{{{r}}}\n' for r in seq.get('labRefs', [])) + '\n', course, count=1, flags=re.S)
    return ''.join(head) + course + '\\exercices[simple]\n' + exos


def module_source(seq, n):
    s = (MODULE / f'c{n}.tex').read_text()
    s = common(s)
    s = re.sub(r'\\section\{(?:[^{}]|\{[^{}]*\})*\}\n?', '', s, count=1)
    # The compass of the week: its list of skills is the lesson's objectives, the rest stays as « À retenir ».
    (a, b, body), = env_blocks(s, 'boussole')[:1]
    lst = env_blocks(body, 'enumerate')[0]
    goals = '\\begin{objectifs}' + body[lst[0] + len(r'\begin{enumerate}'):lst[1] - len(r'\end{enumerate}')] + '\\end{objectifs}\n'
    rest = (body[:lst[0]] + body[lst[1]:]).replace(r'\textbf{À la fin, je sais :}', '')
    s = s[:a] + goals + '\\begin{essentiel}[La semaine]\n' + rest.strip() + '\n\\end{essentiel}\n' + s[b:]
    # Entry test: an exercise whose solution is the answer line.
    t = re.search(r'\\section\{Test d.entrée[^}]*\}\s*(\\begin\{enumerate\}.*?\\end\{enumerate\})\s*\\emph\{(Réponses.*?)\}\s*\n', s, re.S)
    s = s[:t.start()] + '\\section{Test d\'entrée}\n' + exo('Test d\'entrée, 5 minutes', t[1], t[2]) + s[t.end():]
    # Exercises and their solutions (written apart, joined by label).
    sols = {}
    for a, b, body in env_blocks(s, 'corrige'):
        m = re.match(r'\s*\{\\voir\{([^}]*)\}\}', body)
        if m: sols[m[1]] = body[m.end():]
    s = re.sub(r'\\ifcorr\s*\\section\{Corrigés détaillés\}.*?\\else\\stepcounter\{subsection\}\\fi', '', s, flags=re.S)
    def one(m):
        level, body = m[1], m[2]
        lab = re.search(r'\\label\{([^}]*)\}', body)
        return exo(f'Niveau {level}', body, sols.get(lab[1], '') if lab else '')
    s = re.sub(r'\\begin\{exo\}\[([ABC])\](.*?)\\end\{exo\}', one, s, flags=re.S)
    s = re.sub(r'\\section\{Exercices\}', r'\\exercices[simple]', s)
    # End-of-week test: one exercise, its marked solution folded.
    c = re.search(r'\\section\{Contrôle de fin de semaine([^}]*)\}\s*(\\begin\{enumerate\}.*?\\end\{enumerate\})\s*\\ifcorr(.*?)\\fi', s, re.S)
    s = s[:c.start()] + '\\section{Contrôle de fin de semaine}\n' + exo('Contrôle' + c[1].replace(',', ' ·'), c[2], c[3].replace(r'\textbf{Corrigé et barème.}', '')) + s[c.end():]
    # Self-assessment: the boxes to tick become the lesson's checklist.
    g = re.search(r'\\section\{(?:Corrigé du test d.entrée et )?[Gg]rille d.auto-évaluation\}\s*(.*?)\s*$', s, re.S)
    parts = [x.strip(' ;.\n') for x in g[1].split(r'$\square$')]
    s = s[:g.start()] + '\\begin{bilan}\n' + ''.join(f'\\item {x}.\n' for x in parts[1:] if x) + '\\end{bilan}\n'
    # The interactive deck of the week (and its laboratory) come before the course.
    explore = f'\\section{{Explorer}}\nManipule d\'abord les figures de la semaine : avance par étapes, déplace les points, puis lis le cours.\n\\diaporama{{../slides/{seq["slide"]}}}{{Diaporama interactif de la semaine {n}}}\n' + ''.join(f'\\labo{{{r}}}\n' for r in seq.get('labRefs', []))
    s = s.replace('\\section{Cours}', explore + '\\section{Cours}', 1)
    return s


def chapters_of(section):
    chapters = []
    for n, seq in enumerate(section['sequences'], 1):
        src = foundations_source(seq) if section['id'] == 'foundations' else module_source(seq, n)
        nodes = U.parse(src)
        nodes.insert(0, {'t': 'resume', 'args': [seq['summary'][0]], 'opt': None})
        nodes.insert(2, {'t': 'prerequis', 'opts': [], 'body': [{'t': 'p', 'text': seq['prerequisites'][0]}]})
        kicker = f'{COLLECTIONS[section["id"]]["name"]} · {"Séquence" if section["id"] == "foundations" else "Semaine"} {n} / {len(section["sequences"])}'
        chapters.append({'id': seq['id'], 'slide': Path(seq['lesson']).name, 'prefix': str(n), 'kicker': kicker, 'nodes': nodes, 'src': src,
                         'meta': {'title': seq['title'], 'summary': seq['summary']}})
    U.auto_reminders(chapters)
    return chapters


def digest():
    h = hashlib.sha256()
    for p in sorted(FOUNDATIONS.glob('*.tex')) + sorted((FOUNDATIONS.parent / 'answers').glob('*.tex')) + sorted(MODULE.glob('c*.tex')) + [Path(__file__), Path(U.__file__), *U.ASSETS.values()]:
        h.update(p.relative_to(ROOT).as_posix().encode()); h.update(p.read_bytes())
    manifest = json.loads((ROOT / 'content/data/manifest.json').read_text())
    h.update(json.dumps([s for s in manifest['university']['sections'] if s['id'] in COLLECTIONS], sort_keys=True, ensure_ascii=False).encode())
    return h.hexdigest()


def build(check=False):
    if check:
        saved = json.loads(RECEIPT.read_text()); assert saved['sourceDigest'] == digest(), 'University lessons changed: run python3 scripts/build-university-lessons.py'
        for p, hsh in saved['outputs'].items(): assert hashlib.sha256((ROOT / p).read_bytes()).hexdigest() == hsh, p
        print('University lessons (Fondements, Mathématiques appliquées): source fingerprint and page hashes match.'); return
    manifest = json.loads((ROOT / 'content/data/manifest.json').read_text())
    sequences, outputs = {}, {}
    for section in manifest['university']['sections']:
        if section['id'] not in COLLECTIONS: continue
        info = COLLECTIONS[section['id']]
        chapters = chapters_of(section); labels = U.number(chapters)
        coll = {'name': info['name'], 'home': chapters[0]['slide'], 'root': '../../../../', 'store': info['store'], 'footer': info['footer'], 'macros': MACROS}
        out = DIST / section['id'] / 'lecons'; out.mkdir(parents=True, exist_ok=True)
        for ch in chapters:
            page = out / ch['slide']
            page.write_text(U.page_html(ch, chapters, labels, info['pdfs'], coll))
            outputs[page.relative_to(ROOT).as_posix()] = hashlib.sha256(page.read_bytes()).hexdigest()
            sequences[ch['id']] = {'exercises': U.count_exos(ch['nodes']), 'outline': [U.plain(n['args'][0]) for n in ch['nodes'] if n['t'] == 'section']}
    RECEIPT.write_text(json.dumps({'sourceDigest': digest(), 'sequences': sequences, 'outputs': outputs}, ensure_ascii=False, indent=2) + '\n')
    print(f'University lessons: {len(sequences)} web lessons built (Fondements, Mathématiques appliquées).')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--check', action='store_true'); build(ap.parse_args().check)
