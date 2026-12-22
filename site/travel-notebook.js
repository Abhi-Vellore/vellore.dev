import { travelStops, travelCountries } from './travel-data.js';
import { filterStops, validateNotes, writeDrafts } from './travel-utils.js';

const storageKey = 'vellore-travel-notes-v1';
const ids = travelStops.map((p) => p.id);

export function initTravel({ onSelect, onFilter, onCountry }) {
  const writing = new URLSearchParams(location.search).get('write') === '1';
  const search = document.querySelector('#place-search');
  const country = document.querySelector('#country-filter');
  const list = document.querySelector('#journey-steps');
  const count = document.querySelector('#filter-count');
  const form = document.querySelector('#travel-editor');
  const status = document.querySelector('#draft-status');
  const fields = ['title', 'date', 'body'];
  let selected;
  let published = {};
  let drafts = {};
  let storageAvailable = true;
  function readDrafts() {
    // Read the original single-key format too, so existing browser drafts survive.
    const saved = validateNotes(JSON.parse(localStorage.getItem(storageKey) || '{}'), ids);
    for (const id of ids) {
      const value = localStorage.getItem(`${storageKey}:${id}`);
      if (value !== null) Object.assign(saved, validateNotes({ [id]: JSON.parse(value) }, ids));
    }
    return saved;
  }
  if (writing) {
    try {
      drafts = readDrafts();
    } catch {
      storageAvailable = false;
    }
  }
  document.querySelector('#notebook-tools').hidden = !writing;
  document.querySelector('#writing-intro').hidden = !writing;
  document.querySelector('#reading-intro').hidden = writing;
  document.querySelector('#notebook-link').textContent = writing
    ? 'Read the atlas ↗'
    : 'Open writing notebook ↗';
  document.querySelector('#notebook-link').href = writing
    ? '/travel.html'
    : '/travel.html?write=1#field-notes';
  const countriesVisited = new Set(
    travelStops.filter((p) => p.kind !== 'transit').map((p) => p.countryCode),
  ).size;
  document.querySelector('#travel-total').textContent =
    `${travelStops.length} places · ${countriesVisited} countries · every stop counts.`;
  for (const [code, label] of Object.entries(travelCountries)) {
    const option = document.createElement('option');
    option.value = code;
    option.textContent = code === 'DE' ? 'Germany · in transit' : label;
    country.append(option);
  }
  function renderList(notify = true) {
    const filtered = filterStops(travelStops, search.value, country.value);
    const focused = list.contains(document.activeElement)
      ? document.activeElement.dataset.place
      : null;
    const scrollTop = list.scrollTop;
    list.replaceChildren();
    for (const place of filtered) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'travel-stop';
      button.dataset.place = place.id;
      if (place.id === selected) button.setAttribute('aria-current', 'step');
      const title = document.createElement('strong');
      title.textContent = place.label;
      const area = document.createElement('small');
      area.textContent = `${place.area}${place.kind === 'transit' ? ' · In transit' : ''}`;
      const arrow = document.createElement('span');
      arrow.textContent = '↗';
      arrow.setAttribute('aria-hidden', 'true');
      button.append(title, area, arrow);
      button.addEventListener('click', () => onSelect(place.id));
      list.append(button);
    }
    list.scrollTop = scrollTop;
    if (focused)
      list.querySelector(`[data-place="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
    count.textContent = `${filtered.length} of ${travelStops.length} places`;
    document.querySelector('#no-results').hidden = filtered.length > 0;
    if (notify) onFilter(filtered);
  }
  function renderNote() {
    if (!selected) return;
    if (writing && storageAvailable) {
      try {
        drafts = { ...drafts, ...readDrafts() };
      } catch {
        storageAvailable = false;
      }
    }
    const story = published[selected];
    const note = writing ? drafts[selected] || story || {} : story || {};
    form.hidden = !writing;
    document.querySelector('#published-note').hidden = writing;
    for (const field of fields) form.elements[field].value = note[field] || '';
    document.querySelector('#story-title').textContent = story?.title || 'A story still to tell.';
    document.querySelector('#story-date').textContent = story?.date || '';
    document.querySelector('#story-body').textContent =
      story?.body ||
      'This place is on the map. The memories and field notes will go here, in my own words.';
    status.textContent = !storageAvailable
      ? 'Browser storage is unavailable. Export your notes before leaving.'
      : drafts[selected]
        ? 'Draft saved in this browser. Not published.'
        : 'Write a memory. Drafts stay in this browser until you export them.';
  }
  function persist(changes) {
    drafts = { ...drafts, ...changes };
    // After any storage failure, keep this tab's recovery copy authoritative.
    // Saving a different note must not let later refreshes erase unsaved imports.
    if (!storageAvailable) {
      status.textContent =
        'Recovery mode: notes are held in this tab. Export before leaving, then reload to resume browser saves.';
      return false;
    }
    let failure;
    try {
      // Only write the edited destinations. Independent tabs cannot replace
      // each other's unrelated notes with their own stale notebook snapshot.
      writeDrafts(localStorage, storageKey, changes);
      storageAvailable = true;
    } catch (error) {
      storageAvailable = false;
      failure = error.message;
    }
    status.textContent = storageAvailable ? 'Draft saved in this browser. Not published.' : failure;
    return storageAvailable;
  }
  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', () => {
    if (!selected) return;
    const note = Object.fromEntries(fields.map((field) => [field, form.elements[field].value]));
    persist({ [selected]: note });
  });
  document.querySelector('#export-notes').addEventListener('click', () => {
    if (storageAvailable) {
      try {
        drafts = { ...drafts, ...readDrafts() };
      } catch {
        storageAvailable = false;
      }
    }
    const blob = new Blob(
      [JSON.stringify({ version: 1, notes: { ...published, ...drafts } }, null, 2)],
      { type: 'application/json' },
    );
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'abhi-travel-notes.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    status.textContent = 'Notes exported. Send the file to publish your writing on the site.';
  });
  document.querySelector('#import-notes').addEventListener('change', async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 3000000) throw new Error('Choose a notes file smaller than 3 MB.');
      const imported = validateNotes(JSON.parse(await file.text()), ids);
      if (storageAvailable) drafts = { ...drafts, ...readDrafts() };
      const replaced = Object.keys(imported).filter(
        (id) => drafts[id] && JSON.stringify(drafts[id]) !== JSON.stringify(imported[id]),
      );
      if (
        replaced.length &&
        !window.confirm(
          `Replace ${replaced.length} existing travel draft(s)? Cancel and export your current notes first if you want to keep both versions.`,
        )
      ) {
        status.textContent = 'Import canceled. Existing drafts are unchanged.';
        return;
      }
      const saved = persist(imported);
      const saveStatus = status.textContent;
      renderNote();
      status.textContent = saved
        ? 'Notes imported as browser drafts. Nothing has been published.'
        : `Imported notes remain in memory. ${saveStatus}`;
    } catch (error) {
      status.textContent = error.message;
    }
  });
  search.addEventListener('input', () => renderList());
  country.addEventListener('change', () => {
    renderList();
    onCountry(country.value);
  });
  document.querySelector('#clear-filters').addEventListener('click', () => {
    search.value = '';
    country.value = 'all';
    renderList();
    onCountry('all');
    search.focus();
  });
  fetch('/travel-stories.json')
    .then((response) => {
      if (!response.ok) throw new Error('Unable to load notes');
      return response.json();
    })
    .then((notes) => {
      published = validateNotes(notes, ids);
      renderNote();
    })
    .catch(() => {
      document.querySelector('#story-body').textContent =
        'The published notes could not load. Please try again.';
    });
  renderList(false);
  return {
    clear() {
      selected = undefined;
      document.querySelector('#selected-place-link').hidden = true;
      document.querySelector('#notes-empty').hidden = false;
      document.querySelector('#notes-content').hidden = true;
      document.querySelector('#place-kicker').textContent = 'A PAGE FOR EVERY STOP';
      document.querySelector('#place-title').textContent = 'Where shall we go?';
      document.querySelector('#place-description').textContent =
        'Choose a pin or find a destination in the place index.';
      const url = new URL(location.href);
      url.searchParams.delete('place');
      if (ids.includes(url.hash.slice(1))) url.hash = '';
      history.replaceState(null, '', url);
      document.querySelector('#notebook-link').href = writing
        ? '/travel.html#field-notes'
        : '/travel.html?write=1#field-notes';
      status.textContent = 'Choose a destination to continue. Your browser drafts are kept.';
      renderList(false);
    },
    select(id) {
      selected = id;
      document.querySelector('#selected-place-link').hidden = false;
      document.querySelector('#selected-place-name').textContent = travelStops.find(
        (p) => p.id === id,
      ).label;
      document.querySelector('#notes-empty').hidden = true;
      document.querySelector('#notes-content').hidden = false;
      const url = new URL(location.href);
      url.searchParams.set('place', id);
      history.replaceState(null, '', url);
      document.querySelector('#notebook-link').href =
        `/travel.html?${writing ? '' : 'write=1&'}place=${encodeURIComponent(id)}#field-notes`;
      renderList(false);
      renderNote();
    },
    filter(code) {
      country.value = code;
      search.value = '';
      renderList();
    },
  };
}
