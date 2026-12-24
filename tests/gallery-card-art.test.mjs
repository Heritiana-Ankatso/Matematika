import test from 'node:test';
import assert from 'node:assert/strict';
import {labs} from '../site/js/content.js';
import {ART} from '../site/js/home-art.js';

test('every curiosity card has a registered illustration', () => {
  for (const item of labs.filter(item => item.custom)) {
    assert.equal(typeof ART[item.id], 'function', item.id);
  }
});

test('every biography and story card has a drawn preview', async () => {
  const {BIOGRAPHIES, STORIES} = await import('../site/js/reading-content.js');
  const {BIO_ART, STORY_ART, GALLERY_ART, hasReadingArt} = await import('../site/js/card-art.js');
  for (const b of BIOGRAPHIES) assert.ok(hasReadingArt('bio:' + b.id), b.id);
  for (const s of STORIES) assert.ok(hasReadingArt('story:' + s.id), s.id);
  // a story that explains an exhibit shows that exhibit's card, which must exist
  for (const [id, entry] of Object.entries(STORY_ART)) if (entry.gallery) assert.equal(typeof ART[entry.gallery], 'function', id);
  for (const [id, entry] of [...Object.entries(BIO_ART), ...Object.entries(GALLERY_ART)]) assert.ok(typeof entry[0] === 'string' && !/[–—]/.test(entry[0]), id);
});
