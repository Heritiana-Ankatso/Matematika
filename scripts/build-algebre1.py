"""Build the Algèbre 1 university course: web lessons and three XeLaTeX editions from one source per chapter.

Source: content/university/algebre-1/*.tex, a small LaTeX dialect (documented in that folder's README.md). The file is
parsed once into blocks; the HTML lessons and the LaTeX editions are both rendered from that tree, so numbering,
cross-references and wording agree everywhere. --check verifies the receipt without TeX.
"""
import argparse, hashlib, html, json, re, shutil, subprocess, tempfile, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'content/university/algebre-1'
OUT = ROOT / 'dist/resources/university/algebre-1'
RECEIPT = ROOT / 'content/data/algebre1-build.json'
SECTION = 'algebre-1'
FONTS = ROOT / 'content/tex/core/fonts'

from unilesson import *  # noqa: F401,F403  (parser, numbering, HTML renderer and page shell, shared by every university lesson)
from unilesson import ASSETS, MACROS, KINDS, RUBRIQUES, WIDGET_TITLES, plain, count_exos, outline, count_qcm, qcm_parts, tex_inline, box_opts, text_of, parse, number, strip_comments

# ------------------------------------------------------------------ LaTeX
def tex_blocks(nodes, ctx, edition):
    out = []; L = ctx['labels']; inl = lambda s: tex_inline(s, L)
    for nd in nodes:
        t = nd['t']
        if t == 'exercices':
            ctx['in_ex'] = True
            if edition != 'cours': out.append(r'\section*{Exercices et problèmes}\addcontentsline{toc}{section}{Exercices et problèmes}' + '\n')
            continue
        if t in ('erreurs', 'bilan') and edition != 'cours': continue
        if ctx['in_ex'] and edition == 'cours' and t not in ('erreurs', 'bilan'): continue
        if not ctx['in_ex'] and edition != 'cours' and t not in ('chapitre',): continue
        if t == 'p': out.append(inl(nd['text']) + '\n\n')
        elif t == 'math': out.append(nd['text'] + '\n')
        elif t == 'label': pass
        elif t == 'section': out.append(r'\section' + ctx['star'] + '{' + inl(nd['args'][0]) + '}\n')
        elif t == 'subsection': out.append(r'\subsection' + ctx['star'] + '{' + inl(nd['args'][0]) + '}\n')
        elif t in ('itemize', 'enumerate'):
            out.append(r'\begin{' + t + '}\n' + ''.join(r'\item ' + tex_blocks(it, ctx, edition) for it in nd['items']) + r'\end{' + t + '}\n')
        elif t == 'table':
            rows = nd['rows']
            n = len(rows[0]); col = r'>{\raggedright\arraybackslash}p{%.3f\linewidth}' % ((0.98 - 0.04 * n) / n)
            out.append(r'\begin{center}\small\begin{tabular}{' + col * n + r'}\toprule ' + ' & '.join(inl(c) for c in rows[0]) + r'\\\midrule ' + ''.join(' & '.join(inl(c) for c in r) + r'\\' for r in rows[1:]) + r'\bottomrule\end{tabular}\end{center}' + '\n')
        elif t in KINDS:
            label, numbered, style = KINDS[t]
            title = box_opts(nd)
            head = label + ((' ' + nd['num']) if numbered else '') + ((r' \textperiodcentered{} ' + inl(title)) if title else '')
            anchor = r'\hypertarget{' + nd['anchor'] + '}{}' if 'anchor' in nd else ''
            out.append(r'\begin{a1box}{' + style + '}{' + head + '}' + anchor + '\n' + tex_blocks(nd['body'], ctx, edition) + r'\end{a1box}' + '\n')
        elif t == 'preuve':
            out.append(r'\begin{a1proof}{' + inl(nd['opts'][0] if nd['opts'] else 'Démonstration') + '}\n' + tex_blocks(nd['body'], ctx, edition) + r'\end{a1proof}' + '\n')
        elif t == 'cadre': out.append(r'\begin{a1box}{key}{}' + tex_blocks(nd['body'], ctx, edition) + r'\end{a1box}' + '\n')
        elif t == 'widget':
            title = WIDGET_TITLES[nd['args'][0]].replace('ℤ/nℤ', r'$\Z/n\Z$').replace('Dₙ', r'$D_n$')
            out.append(r'\begin{a1box}{web}{Figure interactive \textperiodcentered{} ' + title + r'}Cette figure se manipule dans la version web de la leçon (site Matematika, rubrique Université, Algèbre~1).' + r'\end{a1box}' + '\n')
        elif t == 'rubrique':
            k = nd['args'][0]; out.append(r'\subsection*{' + k + '. ' + RUBRIQUES[k] + '}\n')
        elif t == 'exo':
            level, title = (nd['opts'] + ['S', ''])[:2]
            body = [x for x in nd['body'] if x['t'] not in ('indication', 'corrige')]
            out.append(r'\begin{a1exo}{' + nd['num'] + '}{' + level + '}{' + inl(title) + '}' + r'\hypertarget{' + nd['anchor'] + '}{}\n' + tex_blocks(body, ctx, edition))
            for x in nd['body']:
                if x['t'] == 'indication' and edition == 'exercices': out.append(r'\begin{a1sol}{Indication}' + tex_blocks(x['body'], ctx, edition) + r'\end{a1sol}' + '\n')
                if x['t'] == 'corrige' and edition == 'corriges': out.append(r'\begin{a1sol}{Corrigé}' + tex_blocks(x['body'], ctx, edition) + r'\end{a1sol}' + '\n')
            out.append(r'\end{a1exo}' + '\n')
        elif t == 'banque':
            if edition == 'exercices': out.append(r'\begin{a1box}{web}{Banque de questions en ligne}La version web de ce chapitre propose une banque de plus de soixante questions de QCM et de quiz à réponse courte, tirées au hasard, aux nombres renouvelés à chaque série et corrigées immédiatement (site Matematika, rubrique Université, Algèbre~1).\end{a1box}' + '\n')
        elif t == 'qcm':
            title = box_opts(nd)
            out.append(r'\subsection*{QCM ' + nd['num'] + ((r' \textperiodcentered{} ' + inl(title)) if title else '') + r'}\hypertarget{' + nd['anchor'] + '}{}\n')
            out.append(tex_blocks([x for x in nd['body'] if x['t'] != 'question'], ctx, edition))
            if edition == 'exercices': out.append(r'Pour chaque question, cocher la ou les bonnes réponses ; la mention \og plusieurs \fg{} signale qu\'il peut y en avoir plus d\'une. Les réponses expliquées sont dans l\'édition des corrigés.' + '\n\n')
            for k, q in enumerate([x for x in nd['body'] if x['t'] == 'question'], 1):
                stem, choices, expl, multi = qcm_parts(q)
                letters = 'abcdefgh'
                out.append(r'\begin{a1qcm}{' + str(k) + '}{' + ('plusieurs réponses possibles' if multi else 'une seule réponse') + '}\n' + tex_blocks(stem, ctx, edition)
                           + r'\begin{enumerate}[label=(\alph*),itemsep=1pt]' + ''.join(r'\item ' + inl(text) + '\n' for ok, text, fb in choices) + r'\end{enumerate}' + '\n')
                if edition == 'corriges':
                    good = ', '.join(f'({letters[i]})' for i, c in enumerate(choices) if c[0])
                    out.append(r'\begin{a1sol}{Réponse : ' + good + '}' + r'\begin{itemize}[itemsep=1pt]' + ''.join(r'\item[(' + letters[i] + ')] ' + (r'\textbf{Juste.} ' if ok else r'\textbf{Faux.} ') + inl(fb) + '\n' for i, (ok, text, fb) in enumerate(choices))
                               + r'\end{itemize}' + '\n' + tex_blocks(expl, ctx, edition) + r'\end{a1sol}' + '\n')
                out.append(r'\end{a1qcm}' + '\n')
        elif t == 'erreurs':
            out.append(r'\begin{a1box}{warn}{Erreurs fréquentes}\begin{itemize}' + ''.join(r'\item ' + tex_blocks(it, ctx, edition) for it in nd['items']) + r'\end{itemize}\end{a1box}' + '\n')
        elif t == 'bilan':
            out.append(r'\section*{Bilan : je sais faire, à froid et sans notes}\begin{itemize}[label=$\square$]' + ''.join(r'\item ' + tex_blocks(it, ctx, edition) for it in nd['items']) + r'\end{itemize}' + '\n')
        elif t in ('chapitre', 'resume', 'summary', 'objectifs', 'prerequis', 'indication', 'corrige', 'question', 'explication', 'choix', 'bonchoix', 'rappel', 'labo', 'diaporama'): pass
        else: raise ValueError('Unhandled node ' + t)
    return ''.join(out)

EDITIONS = {'cours': 'Cours : définitions, théorèmes et démonstrations', 'exercices': 'Exercices et problèmes, avec indications', 'corriges': 'Exercices et problèmes corrigés'}

def tex_document(chapters, labels, edition):
    sty = (SOURCE / 'algebre1.sty').read_text()
    macros = ''.join((r'\providecommand{\%s}{}\renewcommand{\%s}%s{%s}' % (k, k, f'[{n}]' if n else '', body)) + '\n' for k, (n, body) in MACROS.items())
    doc = r'\documentclass[11pt,a4paper,oneside]{book}' + '\n' + r'\usepackage{algebre1}' + '\n' + macros
    doc += r'\begin{document}\algtitle{' + EDITIONS[edition] + '}\n'
    for ch in chapters:
        if edition != 'cours' and not any(n['t'] == 'exercices' for n in ch['nodes']): continue
        num = ch['prefix'].isdigit()
        ctx = {'labels': labels, 'in_ex': False, 'star': '' if num else '*'}
        doc += (r'\chapter{' if num else r'\chapter*{') + ch['meta']['title'][0] + '}' + ('' if num else r'\addcontentsline{toc}{chapter}{' + ch['meta']['title'][0] + '}') + r'\markboth{' + ch['meta']['title'][0] + '}{}\n'
        if edition == 'cours':
            res = next((n for n in ch['nodes'] if n['t'] == 'resume'), None)
            if res: doc += r'{\large\itshape ' + tex_inline(res['args'][0], labels) + r'\par}\medskip' + '\n'
            obj = next((n for n in ch['nodes'] if n['t'] == 'objectifs'), None)
            if obj: doc += r'\begin{a1box}{key}{Objectifs}\begin{itemize}' + ''.join(r'\item ' + tex_blocks(it, ctx, edition) for it in obj['items']) + r'\end{itemize}\end{a1box}' + '\n'
            pre = next((n for n in ch['nodes'] if n['t'] == 'prerequis'), None)
            if pre: doc += r'\begin{a1box}{rem}{Prérequis}' + tex_blocks(pre['body'], ctx, edition) + r'\end{a1box}' + '\n'
        doc += tex_blocks(ch['nodes'], ctx, edition)
    return doc + r'\end{document}' + '\n', sty

def compile_tex(name, doc, sty):
    with tempfile.TemporaryDirectory(prefix='mx-algebre1-') as tmp:
        p = Path(tmp); (p / (name + '.tex')).write_text(doc); (p / 'algebre1.sty').write_text(sty.replace('FONTPATH', str(FONTS) + '/'))
        for _ in range(3):
            r = subprocess.run(['xelatex', '-interaction=nonstopmode', '-halt-on-error', name + '.tex'], cwd=p, capture_output=True, text=True)
            if r.returncode: raise RuntimeError(r.stdout[-6000:])
        log = (p / (name + '.log')).read_text(errors='replace')
        bad = [s for s in log.splitlines() if 'Missing character' in s or ('Overfull' in s and float(re.search(r'\(([\d.]+)pt', s)[1]) > 6)]
        if bad: raise RuntimeError(name + ':\n' + '\n'.join(bad[:30]))
        import pymupdf
        d = pymupdf.open(p / (name + '.pdf'))
        d.set_metadata({'title': 'Algèbre 1 : ' + EDITIONS[name], 'author': '', 'subject': 'Ensembles, matrices, espaces vectoriels, groupes, anneaux', 'keywords': '', 'creator': '', 'producer': ''})
        d.del_xml_metadata(); d.save(OUT / (name + '.pdf'), garbage=4, deflate=True); d.close()

# ------------------------------------------------------------------ driver
def load():
    manifest = json.loads((ROOT / 'content/data/manifest.json').read_text())
    section = next(s for s in manifest['university']['sections'] if s['id'] == SECTION)
    chapters = []
    for seq in section['sequences']:
        src = strip_comments((SOURCE / seq['source']).read_text())
        nodes = parse(src)
        head = next(n for n in nodes if n['t'] == 'chapitre')
        number_, title, title_en = head['args']
        summary = next((n['args'][0] for n in nodes if n['t'] == 'resume'), '')
        summary_en = next((n['args'][0] for n in nodes if n['t'] == 'summary'), '')
        pre = next((n for n in nodes if n['t'] == 'prerequis'), None)
        meta = {'title': [title, title_en], 'summary': [plain(summary), plain(summary_en)],
                'prerequisites': [plain(text_of(pre['body'])) if pre else 'Aucun.', head['opt'] or 'See the French text.']}
        kicker_, _, own = number_.partition('|')  # « Complément au chapitre 4|4C »: unnumbered chapter, its own prefix
        chapters.append({'id': seq['id'], 'slide': seq['slide'], 'nodes': nodes, 'prefix': number_ if number_.isdigit() else own, 'kicker': '' if number_.isdigit() else kicker_, 'meta': meta})
    return section, chapters

def digest():
    h = hashlib.sha256()
    for p in sorted(SOURCE.rglob('*')) + [Path(__file__), Path(__file__).with_name('unilesson.py'), *ASSETS.values()]:
        if p.is_file(): h.update(p.relative_to(ROOT).as_posix().encode()); h.update(p.read_bytes())
    manifest = json.loads((ROOT / 'content/data/manifest.json').read_text())
    h.update(json.dumps(next(s for s in manifest['university']['sections'] if s['id'] == SECTION), sort_keys=True, ensure_ascii=False).encode())
    return h.hexdigest()

def build(check=False, web_only=False):
    if check:
        saved = json.loads(RECEIPT.read_text()); assert saved['sourceDigest'] == digest(), 'Algèbre 1 sources changed: run python3 scripts/build-algebre1.py'
        for p, hsh in saved['outputs'].items(): assert hashlib.sha256((ROOT / p).read_bytes()).hexdigest() == hsh, p
        print('Algèbre 1: source fingerprint and published file hashes match.'); return
    section, chapters = load()
    labels = number(chapters)
    (OUT / 'lecons').mkdir(parents=True, exist_ok=True)
    pdfs = [('../cours.pdf', 'Cours complet'), ('../exercices.pdf', 'Exercices avec indications'), ('../corriges.pdf', 'Exercices corrigés')]
    for ch in chapters:
        (OUT / 'lecons' / ch['slide']).write_text(page_html(ch, chapters, labels, pdfs))
    if not web_only:
        for edition in EDITIONS:
            doc, sty = tex_document(chapters, labels, edition)
            compile_tex(edition, doc, sty)
    # The editable bundle needs no TeX: it is refreshed by --web too, so it never lags behind the sources.
    with zipfile.ZipFile(OUT / 'sources-latex.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        for edition in EDITIONS:
            doc, sty = tex_document(chapters, labels, edition)
            z.writestr(f'{edition}.tex', doc)
        z.writestr('algebre1.sty', (SOURCE / 'algebre1.sty').read_text().replace('FONTPATH', './fonts/'))
        for p in sorted(SOURCE.glob('*.tex')): z.write(p, 'source/' + p.name)
        z.write(SOURCE / 'README.md', 'source/README.md')
        for f in ('STIXTwoText-Regular.otf', 'STIXTwoText-Italic.otf', 'STIXTwoText-Bold.otf', 'STIXTwoText-BoldItalic.otf', 'STIXTwoText-SemiBold.otf', 'STIXTwoMath-Regular.otf', 'LICENSE-stix-two-text.txt'):
            z.write(FONTS / f, 'fonts/' + f)
        z.writestr('LISEZMOI.txt', 'Algèbre 1 : trois éditions LaTeX autonomes (cours, exercices, corrigés) produites par scripts/build-algebre1.py\n'
                   'depuis les sources du dossier source/. Compiler chaque fichier .tex trois fois avec XeLaTeX ; les polices STIX Two sont dans fonts/.\n')
    outputs = {p.relative_to(ROOT).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(OUT.rglob('*')) if p.is_file()}
    sequences = {ch['id']: dict(ch['meta'], outline=outline(ch), exercises=count_exos(ch['nodes']), **({'mcq': count_qcm(ch['nodes'])} if count_qcm(ch['nodes']) else {})) for ch in chapters}
    RECEIPT.write_text(json.dumps({'sourceDigest': digest(), 'sequences': sequences, 'outputs': outputs}, ensure_ascii=False, indent=2) + '\n')
    print(f'Algèbre 1: {len(chapters)} web lessons' + ('' if web_only else ', three PDF editions and LaTeX sources') + ' built.')

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--check', action='store_true'); ap.add_argument('--web', action='store_true', help='web pages only (drafting)')
    a = ap.parse_args(); build(a.check, a.web)
