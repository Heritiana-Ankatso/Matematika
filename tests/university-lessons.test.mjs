// Every university lesson (Algèbre 1, Fondements, module) is one shape, from scripts/unilesson.py: the catalogue
// counts match the pages, every internal link and reminder resolves, every embedded experiment exists, examples fold, and
// the text has no dashes. Imports dist/js: run `make site` first.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolveRef } from '../dist/js/lab/registry.js';

const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const index = JSON.parse(read('dist/resources/university/index.json'));
const lessons = index.sections.flatMap((s) => s.sequences.filter((q) => q.edition === 'lesson').map((q) => ({ section: s.id, q, path: index.files[q.id].path })));

test('every lesson of the university is a page of the shared renderer', () => {
  assert.ok(lessons.length >= 21, 'lessons: ' + lessons.length);
  assert.ok(!index.sections.some((s) => s.id === 'fourier'), 'the Fourier section was removed');
  for (const { path } of lessons) {
    const html = read('dist/' + path);
    assert.match(html, /styles\/algebra1\.css/, path);
    assert.match(html, /id="cours"/, path);
  }
});

test('the catalogue counts the exercises of each page', () => {
  for (const { q, path } of lessons) {
    const html = read('dist/' + path);
    if (q.exercises) assert.equal((html.match(/<article class="exo"/g) || []).length, q.exercises, path);
  }
});

test('every internal link, reminder source and embedded experiment resolves', () => {
  for (const { path } of lessons) {
    const html = read('dist/' + path);
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(target) || target === 'cours' || target === 'exercices', `${path}: #${target}`);
    for (const [, ref] of html.matchAll(/data-embed-src="[^"#]*lab-embed\.html#([^"]+)"/g)) assert.ok(resolveRef(ref), `${path}: lab ${ref}`);
    for (const [, src] of html.matchAll(/data-embed-src="(?![^"]*lab-embed)([^"]+)"/g)) {
      assert.ok(fs.existsSync(new URL(src, new URL('../dist/' + path, import.meta.url))), `${path}: deck ${src}`);
    }
  }
});

test('examples fold, reminders are folded and carry a title, and the text has no dashes', () => {
  for (const { path } of lessons) {
    const html = read('dist/' + path);
    assert.doesNotMatch(html, /<div class="box box-ex[ "]/, path + ': an example that does not fold');
    for (const [r] of html.matchAll(/<details class="rappel">[\s\S]*?<\/summary>/g)) assert.match(r, /<span class="rappel-k">Rappel<\/span> \S/, path);
    const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
    assert.doesNotMatch(text, /[–—]/, path + ': a dash');
  }
});

test('the lessons of Algèbre 1 give their exercises reminders, and Fondements and the module embed their deck and laboratory', () => {
  const groups = read('dist/resources/university/algebre-1/lecons/ch4-groupes.html');
  assert.ok((groups.match(/<details class="rappel">/g) || []).length >= 30);
  for (const { section, q, path } of lessons.filter((l) => ['foundations', 'module-maths'].includes(l.section))) {
    const html = read('dist/' + path);
    assert.match(html, /class="embed embed-deck"/, path);
    if (q.labRefs?.length) assert.match(html, /class="embed embed-lab"/, path);
    assert.ok(index.files[q.id + '-deck'], `${section}: the deck of ${q.id} stays recorded`);
  }
});

test('the experiment page embedded in the lessons exists and mounts one experiment', () => {
  const page = read('dist/lab-embed.html');
  assert.match(page, /lab-embed\.js/);
  assert.match(read('dist/js/lab-embed.js'), /mountExperiment/);
});
