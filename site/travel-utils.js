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
  const parents = points.map((_, i) => i);
  const root = (i) => {
    while (parents[i] !== i) i = parents[i];
    return i;
  };
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      if (
        Math.abs(points[i].point[0] - points[j].point[0]) * scaleX < 62 &&
        Math.abs(points[i].point[1] - points[j].point[1]) * scaleY < 62
      ) {
        parents[root(j)] = root(i);
      }
    }
  }
  const groups = new Map();
  points.forEach((point, i) => {
    const key = root(i);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(point);
  });
  return [...groups.values()].map((members) => {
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
      point: [0, 1].map(
        (axis) => members.reduce((sum, p) => sum + p.point[axis], 0) / members.length,
      ),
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
