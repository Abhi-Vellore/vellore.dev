import { travelStops, travelCountries } from './travel-data.js';
import { filterStops, validateNotes, writeDrafts, isPhotoSource } from './travel-utils.js';
import { travelDestinations, destinationFor } from './travel-destinations.js';

const storageKey = 'vellore-travel-notes-v1';
const ids = [...new Set([...travelStops, ...travelDestinations].map((p) => p.id))];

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
  let filtered = travelDestinations;
  let photos = [];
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
    `${travelDestinations.length} destinations · ${countriesVisited} countries`;
  document.querySelector('#destination-count').textContent = travelDestinations.length;
  for (const [code, label] of Object.entries(travelCountries)) {
    const option = document.createElement('option');
    option.value = code;
    option.textContent = code === 'DE' ? 'Germany · in transit' : label;
    country.append(option);
  }
  function renderList(notify = true) {
    filtered = filterStops(travelDestinations, search.value, country.value);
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
      if (place.id === destinationFor(selected)?.id) button.setAttribute('aria-current', 'step');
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
    count.textContent = `${filtered.length} ${filtered.length === 1 ? 'destination' : 'destinations'}`;
    const isFiltered = !!search.value.trim() || country.value !== 'all';
    const index = document.querySelector('.destination-index');
    index.hidden = !filtered.length;
    if (isFiltered) index.open = true;
    document.querySelector('#destination-count').textContent = filtered.length;
    document.querySelector('#destination-index-title').textContent = isFiltered
      ? 'Matching destinations'
      : 'All destinations';
    document.querySelector('#no-results').hidden = filtered.length > 0;
    renderGallery();
    if (notify) onFilter(filtered);
  }
  function photoFigure(photo) {
    const figure = document.createElement('figure');
    const img = document.createElement('img');
    img.src = photo.src;
    img.alt = photo.alt;
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    const caption = document.createElement('figcaption');
    caption.textContent = photo.caption;
    img.addEventListener('error', () => {
      img.hidden = true;
      figure.classList.add('photo-unavailable');
      caption.textContent = `Photo unavailable${photo.caption ? ` · ${photo.caption}` : ''}`;
    });
    figure.append(img, caption);
    return figure;
  }
  function renderGallery() {
    const gallery = document.querySelector('#notebook-gallery');
    gallery.replaceChildren();
    const notes = writing ? { ...published, ...drafts } : published;
    for (const place of filtered) {
      const keys = [...new Set([place.id, ...place.sources.map((p) => p.id)])];
      const frames = keys.flatMap((id) => (notes[id]?.photos || []).filter((p) => p.src));
      if (!frames.length) continue;
      const article = document.createElement('article');
      article.className = 'notebook-entry';
      const link = document.createElement('a');
      link.href = `?${writing ? 'write=1&' : ''}place=${encodeURIComponent(place.id)}#notebook-page`;
      const heading = document.createElement('h3');
      heading.textContent = place.label;
      link.append(heading);
      link.addEventListener('click', (event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        onSelect(place.id);
        document.querySelector('#notebook-page').scrollIntoView({ block: 'start' });
      });
      article.append(link, ...frames.map(photoFigure));
      gallery.append(article);
    }
    if (!gallery.children.length && filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'notebook-developing';
      const number = document.createElement('span');
      number.className = 'film-counter';
      number.textContent = '01 / —';
      const heading = document.createElement('h3');
      heading.textContent = 'A notebook in the making.';
      const text = document.createElement('p');
      text.textContent =
        'Photographs and captions will find their way here. For now, the map is the index.';
      empty.append(number, heading, text);
      gallery.append(empty);
    }
  }
  function renderPhotoEditor() {
    document.querySelector('#photo-editor').replaceChildren(...photos.map(photoEditor));
  }
  function photoEditor(photo, index) {
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = `FRAME ${String(index + 1).padStart(2, '0')}`;
    group.append(legend);
    for (const [key, label, limit] of [
      ['src', 'Photo path or HTTPS URL', 2000],
      ['alt', 'Describe the photo', 500],
      ['caption', 'Caption', 2000],
    ]) {
      const caption = document.createElement('label');
      caption.textContent = label;
      const input = document.createElement(key === 'caption' ? 'textarea' : 'input');
      input.value = photo[key];
      input.maxLength = limit;
      input.addEventListener('input', () => {
        if (key === 'src') {
          const valid = isPhotoSource(input.value);
          input.setAttribute('aria-invalid', String(!valid));
          // Unfinished text belongs to this input, not the saved photo. The
          // photo object keeps its own valid path even if frames are removed.
          if (!valid) return;
        }
        photo[key] = input.value;
      });
      caption.append(input);
      group.append(caption);
    }
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove this frame';
    remove.addEventListener('click', () => {
      document.querySelector('#caption-desk').hidden = true;
      photos.splice(photos.indexOf(photo), 1);
      group.remove();
      [...document.querySelector('#photo-editor').children].forEach((frame, position) => {
        frame.firstElementChild.textContent = `FRAME ${String(position + 1).padStart(2, '0')}`;
      });
      saveForm();
    });
    group.append(remove);
    return group;
  }
  function saveForm() {
    if (!selected) return;
    const unfinishedPaths = !!document.querySelector('#photo-editor [aria-invalid="true"]');
    const note = {
      ...Object.fromEntries(fields.map((field) => [field, form.elements[field].value])),
      photos,
    };
    try {
      const saved = persist(validateNotes({ [selected]: note }, ids));
      if (saved && unfinishedPaths)
        status.textContent =
          'Text and captions saved in this browser. Finish each photo path to save it.';
    } catch (error) {
      status.textContent = error.message;
    }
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
    photos = structuredClone(note.photos || []);
    form.hidden = !writing;
    document.querySelector('#published-note').hidden = writing;
    for (const field of fields) form.elements[field].value = note[field] || '';
    document.querySelector('#story-title').textContent = story?.title || 'Notes to come.';
    document.querySelector('#story-date').textContent = story?.date || '';
    document.querySelector('#story-body').textContent =
      story?.body || 'The photographs and words will go here.';
    document
      .querySelector('#story-photos')
      .replaceChildren(...(story?.photos || []).filter((p) => p.src).map(photoFigure));
    if (writing) renderPhotoEditor();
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
    document.querySelector('#caption-desk').hidden = true;
    saveForm();
  });
  form.addEventListener('change', renderGallery);
  document.querySelector('#add-photo').addEventListener('click', () => {
    document.querySelector('#caption-desk').hidden = true;
    if (photos.length >= 40) {
      status.textContent = 'This destination already has 40 photos.';
      return;
    }
    const photo = { src: '', alt: '', caption: '' };
    photos.push(photo);
    document.querySelector('#photo-editor').append(photoEditor(photo, photos.length - 1));
    saveForm();
    document.querySelector('#photo-editor fieldset:last-child input').focus();
  });
  document.querySelector('#open-caption-desk').addEventListener('click', () => {
    const desk = document.querySelector('#caption-desk');
    desk.hidden = !desk.hidden;
    if (desk.hidden) return;
    if (storageAvailable) {
      try {
        drafts = { ...drafts, ...readDrafts() };
      } catch {
        storageAvailable = false;
      }
    }
    const container = document.querySelector('#caption-fields');
    container.replaceChildren();
    for (const [id, note] of Object.entries({ ...published, ...drafts })) {
      if (!(note.photos || []).length) continue;
      const heading = document.createElement('h4');
      heading.textContent = destinationFor(id)?.label || id;
      container.append(heading);
      note.photos.forEach((photo, index) => {
        const label = document.createElement('label');
        label.textContent = `${heading.textContent} / Frame ${index + 1}`;
        const input = document.createElement('textarea');
        input.value = photo.caption;
        input.maxLength = 2000;
        input.addEventListener('input', () => {
          // Read this destination afresh: editing another frame must not roll back
          // text typed into the regular editor while the desk is open.
          const next = structuredClone(drafts[id] || published[id]);
          if (!next.photos[index]) return;
          next.photos[index].caption = input.value;
          persist({ [id]: next });
          if (selected === id) renderNote();
        });
        label.append(input);
        container.append(label);
      });
    }
    if (!container.children.length)
      container.textContent = 'Add photos to a destination first. Every caption will appear here.';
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
      document.querySelector('#caption-desk').hidden = true;
      renderGallery();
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
      renderGallery();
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
      document.querySelector('#caption-desk').hidden = true;
      selected = id;
      document.querySelector('#selected-place-link').hidden = false;
      const place = destinationFor(id);
      document.querySelector('#selected-place-name').textContent = place.label;
      document.querySelector('#place-kicker').textContent =
        `${place.country.toUpperCase()} / TRAVEL NOTEBOOK`;
      document.querySelector('#place-title').textContent = place.label;
      document.querySelector('#place-description').textContent =
        place.kind === 'transit'
          ? 'Seen in transit, rather than a ground visit.'
          : 'Photographs & field notes';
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
      onCountry(code);
    },
  };
}
