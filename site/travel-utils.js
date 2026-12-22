import { project } from './journey-data.js';

export const normalizeSearch = (value) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

export function filterStops(stops, query = '', country = 'all') {
  const words = normalizeSearch(query.trim()).split(/\s+/);
  return stops.filter(
    (stop) =>
      (country === 'all' || stop.countryCode === country) &&
      words.every((word) =>
        normalizeSearch(`${stop.label} ${stop.area} ${stop.country}`).includes(word),
      ),
  );
}

export function fitStops(stops, aspect = 2, minimumWidth = 12) {
  if (!stops.length) return { x: 0, y: 0, width: 1000, height: 500 };
  const points = stops.map((stop) => project(stop.coordinates));
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const left = Math.min(...xs),
    right = Math.max(...xs);
  const top = Math.min(...ys),
    bottom = Math.max(...ys);
  const width = Math.max(minimumWidth, (right - left) * 1.8, (bottom - top) * aspect * 1.8);
  const height = width / aspect;
  return { x: (left + right - width) / 2, y: (top + bottom - height) / 2, width, height };
}

// Cluster by screen distance, not by country: nearby towns stay independently
// addressable in the index while the world view never becomes a pile of pins.
export function clusterStops(stops, scaleX, scaleY) {
  const points = stops.map((stop) => ({ ...stop, point: project(stop.coordinates) }));
  const groups = points.map((point) => ({ members: [point], point: point.point }));
  // Merge the closest displayed centers, not chains of adjacent destinations.
  // Recompute after each merge so the final circles have separate hit targets.
  for (;;) {
    let closest;
    let distance = 62;
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const next = Math.hypot(
          (groups[i].point[0] - groups[j].point[0]) * scaleX,
          (groups[i].point[1] - groups[j].point[1]) * scaleY,
        );
        if (next < distance) {
          distance = next;
          closest = [i, j];
        }
      }
    }
    if (!closest) break;
    const [i, j] = closest;
    const members = [...groups[i].members, ...groups[j].members];
    groups[i] = {
      members,
      point: [0, 1].map(
        (axis) => members.reduce((sum, p) => sum + p.point[axis], 0) / members.length,
      ),
    };
    groups.splice(j, 1);
  }
  return groups.map(({ members, point }) => {
    if (members.length === 1) return members[0];
    const countries = new Set(members.map((p) => p.country));
    const areas = new Set(members.map((p) => p.area));
    const label =
      areas.size === 1
        ? members[0].area
        : countries.size === 1
          ? members[0].country
          : 'Explore these places';
    return {
      id: `cluster-${members[0].id}`,
      label,
      members,
      point,
    };
  });
}

export function validateNotes(value, stopIds) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Choose an exported notes file.');
  const result = {};
  const entries = value.notes ?? value;
  if (!entries || typeof entries !== 'object' || Array.isArray(entries))
    throw new Error('Invalid notes file.');
  for (const [id, note] of Object.entries(entries)) {
    if (!stopIds.includes(id) || !note || typeof note !== 'object')
      throw new Error('A destination in this file is not in the atlas.');
    for (const [key, limit] of [
      ['title', 120],
      ['date', 80],
      ['body', 20000],
    ]) {
      if (note[key] !== undefined && (typeof note[key] !== 'string' || note[key].length > limit))
        throw new Error('A note has an invalid or oversized field.');
    }
    result[id] = { title: note.title || '', date: note.date || '', body: note.body || '' };
  }
  return result;
}

export function writeDrafts(storage, key, changes) {
  const previous = [];
  try {
    for (const [id, note] of Object.entries(changes)) {
      const name = `${key}:${id}`;
      const value = storage.getItem(name);
      const written = JSON.stringify(note);
      storage.setItem(name, written);
      previous.push([name, value, written]);
    }
  } catch {
    let restored = true;
    // Reverse successful writes back through states that already fit in storage.
    for (const [name, value, written] of previous.reverse()) {
      try {
        // Undo only our write, not a newer value observed from another tab.
        if (storage.getItem(name) !== written) continue;
        if (value === null) storage.removeItem(name);
        else storage.setItem(name, value);
      } catch {
        restored = false;
      }
    }
    throw new Error(
      restored
        ? 'Could not save browser drafts. Earlier changes were restored. Export your notes before leaving.'
        : 'Could not save or fully restore browser drafts. Some changes may be saved. Export your notes before leaving.',
    );
  }
}
