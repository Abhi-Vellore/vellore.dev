import test from 'node:test';
import assert from 'node:assert/strict';
import { travelStops } from '../site/travel-data.js';
import { travelDestinations, destinationFor } from '../site/travel-destinations.js';
import { clusterStops, validateNotes, filterStops } from '../site/travel-utils.js';
import { constrainCamera, worldCamera } from '../site/travel-camera.js';
import { touchIntent } from '../site/travel-gestures.js';

test('even the closest destinations separate at maximum zoom on a narrow phone', () => {
  const pixels = 288;
  const camera = constrainCamera({ x: 0, y: 0, width: 0.1 }, pixels / 219);
  const groups = clusterStops(travelDestinations, pixels / camera.width, pixels / camera.width);
  assert.equal(groups.length, travelDestinations.length);
  assert.ok(groups.every((place) => !place.members));
});

test('grouped destination search still finds every underlying place label', () => {
  for (const [query, id] of [
    ['Shibuya', 'tokyo'],
    ['Bærums Verk', 'oslo'],
    ['Mahwah', 'new-jersey'],
  ]) {
    assert.equal(filterStops(travelDestinations, query)[0]?.id, id);
  }
  assert.deepEqual(filterStops(travelDestinations, 'Shibuya', 'US'), []);
});

test('touch intent leaves vertical scrolling and small initial jitter out of map panning', () => {
  assert.equal(touchIntent(2, 3), 'pending');
  assert.equal(touchIntent(4, -120), 'scroll');
  assert.equal(touchIntent(-7, 14), 'scroll');
  assert.equal(touchIntent(120, 4), 'pan');
  assert.equal(touchIntent(-120, -4), 'pan');
});

test('public destinations consolidate geotags without discarding original places or old links', () => {
  const sources = travelDestinations.flatMap((p) => p.sources.map((s) => s.id));
  assert.equal(sources.length, 140);
  assert.deepEqual([...sources].sort(), travelStops.map((p) => p.id).sort());
  assert.equal(new Set(sources).size, sources.length);
  assert.equal(destinationFor('mahwah').id, 'new-jersey');
  assert.equal(destinationFor('brums-verk').id, 'oslo');
  assert.equal(destinationFor('shibuya').id, 'tokyo');
  assert.equal(destinationFor('new-jersey').id, 'new-jersey');
  assert.ok(!travelDestinations.some((p) => ['mahwah', 'brums-verk'].includes(p.id)));
});

test('zooming in reveals editorial destinations rather than repeating the country label', () => {
  const india = travelDestinations.filter((p) => p.countryCode === 'IN');
  const coarse = clusterStops(india, 1, 1);
  const close = clusterStops(india, 120, 120);
  assert.equal(coarse.length, 1);
  assert.equal(coarse[0].label, 'India');
  const middle = clusterStops(india, 12, 12);
  assert.ok(middle.some((p) => p.members?.length === 2));
  assert.ok(
    middle.every((p) => p.label !== 'India'),
    'Partial clusters must not reuse the country as their label',
  );
  assert.equal(close.length, india.length);
  assert.ok(close.every((p) => p.label !== 'India'));
});

test('zoom-out is bounded by the whole world and panning cannot lose the map', () => {
  for (const aspect of [0.7, 1.5, 2.5, 5.3]) {
    const world = worldCamera(aspect);
    const out = constrainCamera({ x: -5000, y: -5000, width: 10000 }, aspect);
    assert.deepEqual(out, world);
    assert.ok(world.x <= 0 && world.x + world.width >= 1000);
    assert.ok(world.y <= 0 && world.y + world.height >= 500);
    const close = constrainCamera({ x: 4000, y: 4000, width: 0.1 }, aspect);
    assert.equal(close.width, 4);
    assert.ok(close.x >= 0 && close.x + close.width <= 1000.0001);
    assert.ok(close.y >= 0 && close.y + close.height <= 500.0001);
  }
});

test('photo imports preserve captions and reject executable URLs and malformed frames', () => {
  const ids = travelDestinations.map((p) => p.id);
  const note = {
    title: 'Japan',
    date: '',
    body: '',
    photos: [{ src: '/photos/japan.jpg', alt: 'A photograph', caption: '<b>Plain text</b>' }],
  };
  assert.deepEqual(validateNotes({ tokyo: note }, ids), { tokyo: note });
  for (const src of [
    'javascript:alert(1)',
    '//external.test/photo.jpg',
    '/\\external.test/photo.jpg',
    'data:image/svg+xml,hello',
  ]) {
    assert.throws(() =>
      validateNotes({ tokyo: { ...note, photos: [{ ...note.photos[0], src }] } }, ids),
    );
  }
  assert.throws(() => validateNotes({ tokyo: { photos: [{}] } }, ids));
  assert.throws(() => validateNotes({ tokyo: { photos: Array(41).fill(note.photos[0]) } }, ids));
});
