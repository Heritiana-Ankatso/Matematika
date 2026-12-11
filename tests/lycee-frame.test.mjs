// The frame of the Lycée world (js/v8/lycee-frame.js, copybook.js chapterBar, kit.js topBar): « En classe » in the top bar
// of every world, one tab row keeping the remembered class, the « Reprendre » shortcut, and the chapter bar whose
// addresses all come from launchpad-model.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { topBar } from '../dist/js/v8/kit.js';
import { lyceeTabs, resumeOf, tabOfPage, LYCEE_TABS } from '../dist/js/v8/lycee-frame.js';
import { chapterBar } from '../dist/js/v8/copybook.js';
import { launchpad } from '../dist/js/launchpad-model.js';
import { LYCEE_CHAPTERS } from '../dist/js/world-lines.js';
import { liveCourses } from '../dist/js/live-curriculum.js';

const t = (p) => p[0];
const s = (p) => p[0];

test('every world top bar links to En classe', () => {
  for (const world of ['', 'musee', 'univ', 'lycee', 'olymp']) {
    assert.match(topBar({ t, world, siteName: 'Matematika' }), /<a class="v8-class" href="#teacher">En classe<\/a>/);
  }
  assert.match(topBar({ t, world: 'lycee', siteName: 'M', classActive: true }), /v8-class" href="#teacher" aria-current="page"/);
});

test('tabs keep the remembered class and mark the page', () => {
  const html = lyceeTabs({ t, page: 'bank', course: 'premiere' });
  assert.match(html, /href="#bank\/premiere" aria-current="page"/);
  assert.match(html, /href="#resources\/premiere"/);
  assert.match(html, /href="#teacher"/);
  assert.doesNotMatch(lyceeTabs({ t, page: 'teacher' }), /\/undefined|\/"/);
  assert.equal(tabOfPage('chapter'), 'resources');
  assert.equal(tabOfPage('quick'), 'prepare');
  assert.equal(LYCEE_TABS.length, 6);
});

test('resume names the class and the chapter, or only the class, or nothing', () => {
  const ctx = { chapters: LYCEE_CHAPTERS, courses: liveCourses };
  const ch = LYCEE_CHAPTERS.find((c) => c.course === 'premiere');
  const r = resumeOf({ course: '', chapter: ch.id }, ctx);
  assert.equal(r.href, '#chapter/' + ch.id);
  assert.ok(r.label.includes(ch.title[0]));
  assert.equal(resumeOf({ course: 'premiere', chapter: '' }, ctx).href, '#resources/premiere');
  assert.equal(resumeOf({ course: '', chapter: '' }, ctx), null);
});

test('chapter bar: back to En classe and the launch pad addresses', () => {
  const ch = LYCEE_CHAPTERS.find((c) => c.id === 'premiere-02') || LYCEE_CHAPTERS.find((c) => c.course === 'premiere');
  const html = chapterBar(ch, { t, s }).replaceAll('&amp;', '&');
  const pad = launchpad({ course: ch.course, chapter: ch.id, decks: [{ id: ch.id, course: ch.course, editions: { fr: true } }] });
  assert.match(html, /class="v8-back" href="#teacher"/);
  for (const id of ['automatismes', 'cours', 'exercices', 'correction', 'bilan']) {
    const href = pad.find((p) => p.id === id).href;
    if (href) assert.ok(html.includes(`href="${href}"`), id);
  }
});

test('bank-index.js (generated, small) equals the bank it summarises', async () => {
  const { CLASSES, chaptersOf } = await import('../dist/js/exercises/bank.js');
  const { BANK_CLASSES, BANK_CHAPTERS } = await import('../dist/js/exercises/bank-index.js');
  assert.deepEqual(BANK_CLASSES, CLASSES);
  const { MADA_CHAPTERS } = await import('../dist/js/exercises/bank-mada-index.js');
  for (const id of new Set([...CLASSES.map((c) => c.id), ...Object.keys(MADA_CHAPTERS)])) assert.deepEqual(BANK_CHAPTERS[id], chaptersOf(id), id);
});
