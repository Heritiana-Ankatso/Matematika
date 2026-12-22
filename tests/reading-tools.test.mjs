import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { mountReadingTools, readingChoice, READING_KEY } from '../site/js/v8/reading-tools.js';

function setup(narrow) {
  const dom = new JSDOM('<div class="v8"><main class="page"><div class="box"><p class="v8-seance">S1</p><section id="a">A</section><p class="v8-seance">S2</p><section id="b">B</section><section id="lab" class="v8-handle">L</section></div></main></div>', { url: 'https://x.test/' });
  const env = { localStorage: dom.window.localStorage, matchMedia: () => ({ matches: narrow }) };
  const page = dom.window.document.querySelector('main'), box = page.querySelector('.box');
  return { dom, env, page, box };
}

test('on a phone one séance shows; an outline link opens the one it points to', () => {
  const { dom, env, page, box } = setup(true);
  const tools = mountReadingTools(page, box, { env });
  const groups = [...box.querySelectorAll('.v8-seance-group')];
  assert.deepEqual(groups.map((g) => g.hidden), [false, true]);
  assert.ok(groups[1].contains(dom.window.document.querySelector('#lab')), 'the laboratory goes with the last séance');
  tools.reveal(dom.window.document.querySelector('#b'));
  assert.deepEqual(groups.map((g) => g.hidden), [true, false]);
});

test('a wide screen shows the whole chapter, and the choices are remembered', () => {
  const { dom, env, page, box } = setup(false);
  mountReadingTools(page, box, { env });
  assert.ok([...box.querySelectorAll('.v8-seance-group')].every((g) => !g.hidden));
  const [plain, paged] = page.querySelectorAll('.v8-reading button');
  plain.click(); paged.click();
  assert.equal(dom.window.document.querySelector('.v8').dataset.reading, 'plain');
  assert.deepEqual(JSON.parse(env.localStorage.getItem(READING_KEY)), { plain: true, paged: true });
  assert.deepEqual(readingChoice(env), { plain: true, paged: true });
});
