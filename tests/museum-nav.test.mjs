// The Musée's way around (site/js/v8/museum-nav.js): every route of the Musée world maps to its room, the strip always
// offers the main hall and every room, the foot walks to the neighbouring rooms, in both languages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROUTES } from '../site/js/routes.js';
import { ROOMS } from '../site/js/museum-data.js';
import { museumNav, museumFoot, roomOfRoute, isRoomPage } from '../site/js/v8/museum-nav.js';

const say = (fr) => (p) => p[fr ? 0 : 1];

test('every Musée page except the hall belongs to a room', () => {
  const museePages = Object.entries(ROUTES).filter(([, v]) => v.world === 'musee').map(([k]) => k);
  for (const page of museePages) {
    if (page === 'musee') continue;
    assert.ok(roomOfRoute({ page }), `page ${page} has a room`);
  }
  assert.equal(roomOfRoute({ page: 'history', id: 'people' }).id, 'chronologies');
  assert.equal(roomOfRoute({ page: 'biographies' }).id, 'lire');
  assert.equal(roomOfRoute({ page: 'home' }), null);
});

test('a room page is its door, anything inside it is not', () => {
  assert.equal(isRoomPage({ page: 'challenges' }), true);
  assert.equal(isRoomPage({ page: 'challenges', id: 'x' }), false);
  assert.equal(isRoomPage({ page: 'history' }), true);
  assert.equal(isRoomPage({ page: 'history', id: 'people' }), false);
  assert.equal(isRoomPage({ page: 'biographies' }), false);
});

test('the strip links the hall, the room and all eight rooms; Retour starts hidden', () => {
  for (const fr of [true, false]) {
    const room = roomOfRoute({ page: 'fractals' });
    const html = museumNav({ say: say(fr), room, here: true });
    assert.match(html, /href="#musee"/);
    assert.match(html, new RegExp(`href="${room.hash}"`));
    assert.equal((html.match(/<li>/g) || []).length, ROOMS.length);
    assert.match(html, /data-m-back hidden/);
    assert.match(html, fr ? /Grand hall/ : /Main hall/);
    assert.match(html, /data-m-title/);
  }
  assert.match(museumNav({ say: say(true), room: null }), /href="#musee"/);
  assert.match(museumNav({ say: say(true), room: ROOMS[0], base: '../../index.html' }), /href="\.\.\/\.\.\/index\.html#musee"/);
});

test('the foot walks to the previous and next room, cyclically, and back to the hall', () => {
  const first = museumFoot({ say: say(true), room: ROOMS[0] }), last = museumFoot({ say: say(true), room: ROOMS.at(-1) });
  assert.match(first, new RegExp(`mf-prev" href="${ROOMS.at(-1).hash}"`));
  assert.match(first, new RegExp(`mf-next" href="${ROOMS[1].hash}"`));
  assert.match(last, new RegExp(`mf-next" href="${ROOMS[0].hash}"`));
  assert.match(first, /href="#musee"/);
  assert.equal(museumFoot({ say: say(true), room: null }), '');
});
