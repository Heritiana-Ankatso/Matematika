"""Browser checks of the four chapter destinations (docs/REDESIGN_PROPOSAL_2026-10-27.md milestone 2).
 - the chapter opens on Cours; there is no numbered rail and no "next step" bar;
 - the four destinations are plain links; the six stage names of the first design resolve to them;
 - direct links to an idea (cours/<n>) and to an exercise (exercices/<n>) scroll to it;
 - the practice cards link back to the exact idea, not to a generic course page;
 - the documents are reachable in one tap, without visiting another destination;
 - browser Back returns to the previous destination; no console error, no horizontal overflow at 320 px.
Run through tests/run_browser.py, or alone against a running server: MATHS_EXPLORER_URL=http://localhost:4173 python tests/chapter_destinations_browser.py
"""
import os
from playwright.sync_api import sync_playwright

BASE = os.environ.get('MATHS_EXPLORER_URL', 'http://localhost:4173')
CHAPTER = 'seconde-04'   # has dedicated practice tasks

def loaded(page):
    page.wait_for_function("document.querySelector('#chapter-sequence')?.getAttribute('aria-busy') === 'false'")

with sync_playwright() as p:
    options = {'headless': True}
    if os.environ.get('PLAYWRIGHT_CHROMIUM_PATH'): options['executable_path'] = os.environ['PLAYWRIGHT_CHROMIUM_PATH']
    browser = p.chromium.launch(**options)
    errors = []
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)

    page.goto(f'{BASE}/#chapter/{CHAPTER}'); loaded(page)
    # the tabs shown are exactly those the source declares for this chapter (chapter-sequence.js `chapterTabs`), in order:
    # a tab that disappears, doubles or moves fails here, and a new tab needs no edit of this test
    def tabs_of(chapter):
        return page.evaluate("id => import('./js/chapter-sequence.js').then(m => m.chapterTabs(id))", chapter)
    def shown():
        return [a.get_attribute('href').split('/')[-1] for a in page.locator('.chapter-tabs ul a').all()]
    expected = tabs_of(CHAPTER)
    assert shown() == expected, (shown(), expected)
    assert {'cours', 'manipuler', 'exercices', 'documents'} <= set(expected), 'the four destinations are always there'
    if 'demarrer' in expected:
        assert page.locator('.chapter-before a[href$="/demarrer"]').count() == 1, 'the lesson links to the start tab'
        page.goto(f'{BASE}/#chapter/{CHAPTER}/demarrer'); loaded(page)
        page.wait_for_selector('#diag-list form')
        assert page.locator('#diag-list .diag-item').count() >= 1 and page.locator('.reactivate-card').count() >= 1
        page.click('#diag-summary')
        assert page.locator('#diag-result').is_visible()
        page.goto(f'{BASE}/#chapter/{CHAPTER}'); loaded(page)
    assert page.locator('.chapter-tabs [aria-current="page"]').get_attribute('href').endswith('/cours')
    assert page.locator('.sequence-nav, .sequence-forward').count() == 0, 'no numbered rail or next-step bar'
    assert page.locator('.chapter-tabs li span').count() == 0

    for old, new in [('prepare', 'cours'), ('understand', 'cours'), ('experiment', 'manipuler'), ('practice', 'exercices'), ('review', 'exercices'), ('documents', 'documents')]:
        page.goto(f'{BASE}/#chapter/{CHAPTER}/{old}'); loaded(page)
        assert page.locator('.chapter-tabs [aria-current="page"]').get_attribute('href').endswith('/' + new), (old, new)

    # common errors of the chapter (reverse of the error links) in Cours and in Exercices, reachable from the slides index
    for tab in ['cours', 'exercices']:
        page.goto(f'{BASE}/#chapter/{CHAPTER}/{tab}'); loaded(page)
        assert page.locator('.chapter-errors a[href^="#errors/"]').count() >= 2, tab
    page.goto(f'{BASE}/#chapter/{CHAPTER}/cours/errors'); loaded(page)
    page.wait_for_function("document.querySelector('#chapter-errors-title').getBoundingClientRect().top < 300")
    page.goto(f'{BASE}/#slides/seconde')
    source=page.locator('#slides-list .deck-source[href$="/cours/errors"]').first
    source.wait_for(state='attached')
    source.locator('xpath=ancestor::details[1]').locator('summary').click()
    assert source.is_visible()
    page.goto(f'{BASE}/#errors/square-inequality'); page.wait_for_selector('.error-bench')
    assert 'x < y' in page.locator('#err-verdict').inner_text() or page.locator('#err-verdict').inner_text(), 'hypothesis message or verdict'
    page.goto(f'{BASE}/#chapter/{CHAPTER}/cours'); loaded(page)
    # a direct link to an idea and to an exercise scrolls to it
    page.goto(f'{BASE}/#chapter/{CHAPTER}/cours/2'); loaded(page)
    page.wait_for_function("document.querySelector('#notion-2').getBoundingClientRect().top < 200")
    page.goto(f'{BASE}/#chapter/{CHAPTER}/understand/1'); loaded(page)
    page.wait_for_function("document.querySelector('#notion-1').getBoundingClientRect().top < 200")
    page.goto(f'{BASE}/#chapter/{CHAPTER}/exercices/3'); loaded(page)
    page.wait_for_function("document.querySelector('#exo-3').getBoundingClientRect().top < 200")
    page.goto(f'{BASE}/#chapter/{CHAPTER}/review'); loaded(page)
    page.wait_for_function("document.querySelector('#bilan').getBoundingClientRect().top < 200")

    # the practice cards point to the exact idea
    page.goto(f'{BASE}/#chapter/{CHAPTER}/exercices'); loaded(page)
    links = page.locator('#exo-0 a[href*="/cours/"]')
    assert links.count() == 1
    target = links.get_attribute('href')
    assert not target.endswith('/cours') and not target.endswith('/understand'), target
    links.click(); loaded(page)
    page.wait_for_function("location.hash.includes('/cours/')")

    # documents in one tap, Back restores the previous destination
    page.goto(f'{BASE}/#chapter/{CHAPTER}/exercices'); loaded(page)
    page.locator('.chapter-tabs a[href$="/documents"]').click(); page.wait_for_function("location.hash.endsWith('/documents')"); loaded(page)
    page.locator('.sequence-documents .document-link').first.wait_for()
    page.go_back(); loaded(page)
    assert page.locator('.chapter-tabs [aria-current="page"]').get_attribute('href').endswith('/exercices')

    # every destination fits 320 px with 44 px targets
    page.set_viewport_size({'width': 320, 'height': 700})
    for tab in ['cours', 'manipuler', 'exercices', 'documents']:
        page.goto(f'{BASE}/#chapter/{CHAPTER}/{tab}'); loaded(page)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), ('overflow', tab)
        assert page.locator('.chapter-tabs ul a').first.bounding_box()['height'] >= 44
    assert not errors, errors
    browser.close()
print('PASS: chapter tabs as declared by chapterTabs, start tab, legacy aliases, direct concept and exercise links, one-tap documents, Back, 320 px')
