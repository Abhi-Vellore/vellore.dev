import test from 'node:test';
import assert from 'node:assert/strict';
import { travelStops } from '../site/travel-data.js';
import { places } from '../site/journey-data.js';
import {
  clusterStops,
  filterStops,
  fitStops,
  validateNotes,
  writeDrafts,
} from '../site/travel-utils.js';

test('a failed multi-destination import restores every earlier saved draft', () => {
  for (const existing of [false, true]) {
    const data = new Map(
      existing
        ? [
            ['draft:chicago', 'old Chicago'],
            ['draft:cancun', 'old Cancun'],
          ]
        : [],
    );
    const before = new Map(data);
    let writes = 0;
    const storage = {
      getItem: (key) => data.get(key) ?? null,
      setItem(key, value) {
        if (++writes === 2) throw new Error('Storage full');
        data.set(key, value);
      },
      removeItem: (key) => data.delete(key),
    };
    assert.throws(() =>
      writeDrafts(storage, 'draft', {
        chicago: { body: 'new Chicago' },
        cancun: { body: 'new Cancun' },
      }),
    );
    assert.deepEqual(
      data,
      before,
      'Reload must show the complete original notebook, not a partial import',
    );
  }
});

test('rollback preserves a newer destination save from another tab', () => {
  for (const existing of [false, true]) {
    const data = new Map(existing ? [['draft:chicago', 'original']] : []);
    let writes = 0;
    const storage = {
      getItem: (key) => data.get(key) ?? null,
      setItem(key, value) {
        if (++writes === 2) {
          data.set('draft:chicago', 'newer concurrent save');
          throw new Error('Storage full');
        }
        data.set(key, value);
      },
      removeItem: (key) => data.delete(key),
    };
    assert.throws(() =>
      writeDrafts(storage, 'draft', {
        chicago: { body: 'imported' },
        cancun: { body: 'imported' },
      }),
    );
    assert.equal(data.get('draft:chicago'), 'newer concurrent save');
  }
});

test('the complete place index includes owner-named stops without mixing travel into the homepage', () => {
  assert.equal(travelStops.length, 140);
  assert.equal(new Set(travelStops.map((p) => p.id)).size, travelStops.length);
  for (const name of ['Chicago', 'Shenandoah', 'Cancún']) {
    assert.ok(
      travelStops.some((p) => p.label === name),
      name,
    );
    assert.ok(!Object.values(places).some((p) => p.label === name), name);
  }
  for (const stop of travelStops) {
    const [lng, lat] = stop.coordinates;
    assert.ok(Number.isFinite(lng) && Math.abs(lng) <= 180, stop.label);
    assert.ok(Number.isFinite(lat) && Math.abs(lat) <= 90, stop.label);
  }
  assert.equal(travelStops.find((p) => p.countryCode === 'DE').kind, 'transit');
  assert.equal(
    new Set(travelStops.filter((p) => p.kind !== 'transit').map((p) => p.countryCode)).size,
    7,
  );
});

test('search is accent-insensitive and combines with country filters', () => {
  assert.equal(filterStops(travelStops, 'cancun')[0].label, 'Cancún');
  assert.equal(filterStops(travelStops, 'CHICAGO')[0].id, 'chicago');
  assert.equal(filterStops(travelStops, 'shenandoah', 'US')[0].id, 'shenandoah');
  assert.equal(filterStops(travelStops, 'Chicago', 'JP').length, 0);
  assert.equal(filterStops(travelStops, 'not-a-real-destination').length, 0);
});

test('clusters preserve every destination and separate as the camera zooms in', () => {
  const coarse = clusterStops(travelStops, 0.7, 0.7);
  const expanded = coarse.flatMap((p) => p.members || [p]);
  assert.equal(expanded.length, travelStops.length);
  assert.equal(new Set(expanded.map((p) => p.id)).size, travelStops.length);
  assert.ok(coarse.length < travelStops.length);
  const phoneClusters = clusterStops(travelStops, 0.297, 0.297);
  assert.ok(
    phoneClusters.length >= 3,
    'A phone world view must not chain all continents into one cluster',
  );
  for (const scale of [0.297, 0.9]) {
    const groups = clusterStops(travelStops, scale, scale);
    for (const [i, group] of groups.entries()) {
      if (group.members)
        assert.ok(
          fitStops(group.members, 1, 0.8).width < 950,
          'Overview clusters must zoom in when opened',
        );
      for (const other of groups.slice(i + 1)) {
        assert.ok(
          Math.hypot(
            (group.point[0] - other.point[0]) * scale,
            (group.point[1] - other.point[1]) * scale,
          ) >= 62,
          'Cluster circles must not overlap',
        );
      }
    }
  }
  const chicago = travelStops.find((p) => p.id === 'chicago');
  const kyoto = travelStops.find((p) => p.id === 'kyoto');
  assert.equal(clusterStops([chicago, kyoto], 10, 10).length, 2);
});

test('fitted cameras contain all filtered destinations, including Hawaii in the US view', () => {
  for (const stops of [filterStops(travelStops, '', 'US'), [travelStops[0]], []]) {
    const camera = fitStops(stops, 1.5);
    assert.ok(camera.width > 0 && camera.height > 0);
    assert.ok(camera.width >= 12, 'Keep useful regional context around selected places');
    for (const stop of stops) {
      const x = ((stop.coordinates[0] + 180) * 1000) / 360;
      const y = ((90 - stop.coordinates[1]) * 500) / 180;
      assert.ok(x >= camera.x && x <= camera.x + camera.width, stop.label);
      assert.ok(y >= camera.y && y <= camera.y + camera.height, stop.label);
    }
  }
});

test('note imports accept known destinations and reject malformed or oversized content', () => {
  const ids = travelStops.map((p) => p.id);
  const note = {
    title: 'A detour',
    date: 'Summer',
    body: '<script>plain text, never HTML</script>',
  };
  assert.deepEqual(validateNotes({ version: 1, notes: { chicago: note } }, ids), { chicago: note });
  for (const invalid of [
    null,
    [],
    { nowhere: note },
    { chicago: { body: 123 } },
    { chicago: { body: 'x'.repeat(20001) } },
  ]) {
    assert.throws(() => validateNotes(invalid, ids));
  }
  assert.deepEqual(validateNotes({}, ids), {});
});
