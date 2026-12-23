import test from 'node:test';
import assert from 'node:assert/strict';
import { initTravel } from '../site/travel-notebook.js';

test('adding and removing a different frame keeps unfinished input visible and marked unsaved', async (t) => {
  const env = browser(t, {
    query: '?write=1',
    drafts: { tokyo: { photos: [{ src: '/photos/one.jpg', alt: '', caption: '' }] } },
  });
  const notebook = initTravel({ onSelect() {}, onFilter() {}, onCountry() {} });
  await env.settle();
  notebook.select('tokyo');
  const src = env.get('#photo-editor').children[0].children[1].children[0];
  src.value = 'unfinished-replacement';
  src.dispatchEvent(new Event('input'));
  env.get('#travel-editor').dispatchEvent(new Event('input'));
  env.get('#add-photo').click();
  assert.equal(env.get('#photo-editor').children[0].children[1].children[0], src);
  assert.equal(src.value, 'unfinished-replacement');
  env.get('#photo-editor').children[1].children.at(-1).click();
  assert.equal(env.get('#photo-editor').children[0].children[1].children[0], src);
  assert.equal(src.value, 'unfinished-replacement');
  assert.equal(src.getAttribute('aria-invalid'), 'true');
  assert.match(env.get('#draft-status').textContent, /Finish each photo path/);
});

test('a skipped native transition uses the short incoming-page fallback and clears the frame', async (t) => {
  const env = browser(t);
  sessionStorage.setItem(
    'atlas-arrival',
    JSON.stringify({ path: '/travel.html', name: 'Further afield', at: Date.now() }),
  );
  t.mock.timers.enable({ apis: ['setTimeout'] });
  await import('../site/departures.js?skipped-lifecycle-regression');
  const reveal = new Event('pagereveal');
  Object.assign(reveal, {
    viewTransition: {
      ready: Promise.reject(new Error('Viewport changed')),
      finished: Promise.resolve(),
    },
  });
  window.dispatchEvent(reveal);
  await env.settle();
  assert.ok(document.documentElement.classList.contains('train-fallback'));
  t.mock.timers.tick(220);
  t.mock.timers.tick(80);
  assert.equal(document.documentElement.classList.contains('train-fallback'), false);
  assert.equal(document.documentElement.classList.contains('train-riding-in'), false);
  assert.equal(document.body.children.length, 0);
});

test('arrival state waits for the real native transition even when capture is delayed', async (t) => {
  const env = browser(t);
  sessionStorage.setItem(
    'atlas-arrival',
    JSON.stringify({ path: '/travel.html', name: 'Further afield', at: Date.now() }),
  );
  t.mock.timers.enable({ apis: ['setTimeout'] });
  await import('../site/departures.js?native-lifecycle-regression');
  let ready, finished;
  const transition = {
    ready: new Promise((resolve) => {
      ready = resolve;
    }),
    finished: new Promise((resolve) => {
      finished = resolve;
    }),
  };
  const reveal = new Event('pagereveal');
  Object.assign(reveal, { viewTransition: transition });
  window.dispatchEvent(reveal);
  t.mock.timers.tick(1000);
  assert.ok(
    document.documentElement.classList.contains('train-riding-in'),
    'do not expire while the native snapshot is pending',
  );
  ready();
  await env.settle();
  t.mock.timers.tick(1000);
  assert.ok(
    document.documentElement.classList.contains('train-riding-in'),
    'do not truncate a running native ride',
  );
  finished();
  await env.settle();
  t.mock.timers.tick(100);
  assert.equal(document.documentElement.classList.contains('train-riding-in'), false);
  assert.equal(document.body.children.length, 0);
});

test('removing another frame cannot exchange an unfinished photo path and caption', async (t) => {
  const note = {
    photos: [
      { src: '/photos/one.jpg', alt: 'First', caption: 'First' },
      { src: '/photos/two.jpg', alt: 'Second', caption: 'Second' },
    ],
  };
  const env = browser(t, { query: '?write=1', drafts: { tokyo: note } });
  const notebook = initTravel({ onSelect() {}, onFilter() {}, onCountry() {} });
  await env.settle();
  notebook.select('tokyo');
  const frames = env.get('#photo-editor').children;
  const src = frames[1].children[1].children[0];
  src.value = 'unfinished-replacement';
  src.dispatchEvent(new Event('input'));
  env.get('#travel-editor').dispatchEvent(new Event('input'));
  frames[0].children.at(-1).click();
  const draft = JSON.parse(env.storage.getItem('vellore-travel-notes-v1:tokyo'));
  assert.equal(draft.photos.length, 1);
  assert.equal(draft.photos[0].src, '/photos/two.jpg');
  assert.equal(draft.photos[0].caption, 'Second');
  assert.equal(draft.photos[0].alt, 'Second');
});

test('gallery links preserve modified clicks while ordinary clicks select the notebook', async (t) => {
  const env = browser(t, {
    notes: { tokyo: { photos: [{ src: '/photos/one.jpg', alt: '', caption: '' }] } },
  });
  const selections = [];
  initTravel({ onSelect: (id) => selections.push(id), onFilter() {}, onCountry() {} });
  await env.settle();
  const link = env.get('#notebook-gallery').children[0].children[0];
  for (const modifier of [
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { altKey: true },
    { button: 1 },
  ]) {
    const click = new Event('click', { cancelable: true });
    Object.assign(click, { button: 0, ...modifier });
    link.dispatchEvent(click);
    assert.equal(click.defaultPrevented, false);
  }
  assert.deepEqual(selections, []);
  const ordinary = new Event('click', { cancelable: true });
  Object.assign(ordinary, { button: 0 });
  link.dispatchEvent(ordinary);
  assert.equal(ordinary.defaultPrevented, true);
  assert.deepEqual(selections, ['tokyo']);
});

test('the first resize notification cannot interrupt a shared destination zoom', async (t) => {
  const env = browser(t, { query: '?place=chicago' });
  await import('../site/journey.js?initial-resize-regression');
  await env.settle();
  env.resize[0]();
  env.flushFrames();
  const [, , width] = env.get('#atlas-svg').getAttribute('viewBox').split(' ').map(Number);
  assert.equal(width, 24);
  assert.equal(env.get('#place-title').textContent, 'Chicago');
});

test('legacy public links keep the original published note inside its destination group', async (t) => {
  const env = browser(t, {
    query: '?place=mahwah',
    notes: { mahwah: { title: 'An existing notebook', body: 'An existing story' } },
  });
  await import('../site/journey.js?legacy-note-regression');
  await env.settle();
  assert.equal(env.get('#place-title').textContent, 'New Jersey');
  assert.equal(env.get('#story-title').textContent, 'An existing notebook');
  assert.equal(env.get('#story-body').textContent, 'An existing story');
  assert.equal(new URL(location.href).searchParams.get('place'), 'mahwah');
});

// A small DOM fixture for the notebook controller's input/storage/navigation
// contracts. Layout, real pointer gestures and animation remain browser-tested.
function browser(t, { query = '', notes = {}, drafts = {} } = {}) {
  const elements = new Map();
  let activeElement;
  class Element extends EventTarget {
    constructor(tagName = 'div') {
      super();
      this.tagName = tagName;
      this.children = [];
      this.dataset = {};
      this.style = {};
      this.attributes = new Map();
      this.value = '';
      this.scrollTop = 0;
      const classes = new Set();
      this.classList = {
        add: (...names) => names.forEach((name) => classes.add(name)),
        remove: (...names) => names.forEach((name) => classes.delete(name)),
        contains: (name) => classes.has(name),
      };
    }
    append(...children) {
      children.forEach((child) => {
        child.parentElement = this;
      });
      this.children.push(...children);
    }
    get firstElementChild() {
      return this.children[0];
    }
    replaceChildren(...children) {
      this.children = children;
    }
    remove() {
      if (this.parentElement)
        this.parentElement.children = this.parentElement.children.filter((child) => child !== this);
    }
    setAttribute(name, value) {
      this.attributes.set(name, value);
    }
    getAttribute(name) {
      return this.attributes.get(name);
    }
    contains(element) {
      return this === element || this.children.some((child) => child.contains(element));
    }
    focus() {
      activeElement = this;
    }
    click() {
      this.dispatchEvent(new Event('click', { cancelable: true }));
    }
    scrollIntoView() {}
    querySelector(selector) {
      const id = selector.match(/^\[data-place="(.*)"\]$/)?.[1];
      const value = selector.match(/^\[aria-invalid="(.*)"\]$/)?.[1];
      for (const child of this.children) {
        if (id !== undefined && child.dataset.place === id) return child;
        if (value !== undefined && child.getAttribute('aria-invalid') === value) return child;
        const nested = child.querySelector(selector);
        if (nested) return nested;
      }
      return null;
    }
  }
  function get(selector) {
    if (selector === '#photo-editor fieldset:last-child input')
      return get('#photo-editor').children.at(-1).children[1].children[0];
    const [parent, descendant] = selector.split(' ');
    if (descendant) return get(parent).querySelector(descendant);
    if (!elements.has(selector)) elements.set(selector, new Element());
    return elements.get(selector);
  }
  get('#country-filter').value = 'all';
  get('#atlas-canvas').clientWidth = 288;
  get('#atlas-canvas').clientHeight = 219;
  get('#travel-editor').elements = Object.fromEntries(
    ['title', 'date', 'body'].map((key) => [key, new Element('input')]),
  );
  const values = new Map(
    Object.entries(drafts).map(([id, note]) => [
      `vellore-travel-notes-v1:${id}`,
      JSON.stringify(note),
    ]),
  );
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const frames = new Map();
  let frameId = 0;
  const resize = [];
  const documentEvents = new EventTarget();
  const windowEvents = new EventTarget();
  windowEvents.onpagereveal = null;
  windowEvents.CSSViewTransitionRule = class {};
  const session = new Map();
  const globals = {
    document: {
      body: new Element('body'),
      documentElement: new Element('html'),
      addEventListener: documentEvents.addEventListener.bind(documentEvents),
      querySelector: get,
      querySelectorAll: () => [],
      createElement: (tag) => new Element(tag),
      get activeElement() {
        return activeElement;
      },
    },
    location: new URL(`https://atlas.test/travel.html${query}`),
    history: {
      replaceState(_state, _title, url) {
        location.href = String(url);
      },
    },
    localStorage: storage,
    sessionStorage: {
      getItem: (key) => session.get(key) ?? null,
      setItem: (key, value) => session.set(key, value),
      removeItem: (key) => session.delete(key),
    },
    window: windowEvents,
    fetch: async () => ({ ok: true, json: async () => notes }),
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: (callback) => {
      frames.set(++frameId, callback);
      return frameId;
    },
    cancelAnimationFrame: (id) => frames.delete(id),
    ResizeObserver: class {
      constructor(callback) {
        resize.push(callback);
      }
      observe() {}
    },
    CSS: { escape: (value) => value },
  };
  const previous = Object.fromEntries(
    Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
  );
  for (const [key, value] of Object.entries(globals))
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  t.after(() => {
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  return {
    get,
    storage,
    resize,
    flushFrames() {
      for (const [id, callback] of frames) {
        frames.delete(id);
        callback(performance.now() + 1000);
      }
    },
    settle: () => new Promise((resolve) => setImmediate(resolve)),
  };
}

test('an unfinished photo path cannot discard title, story or caption edits', async (t) => {
  const saved = {
    title: 'Before',
    date: '',
    body: '',
    photos: [{ src: '/photos/one.jpg', alt: '', caption: 'Before' }],
  };
  const env = browser(t, { query: '?write=1', drafts: { tokyo: saved } });
  const notebook = initTravel({ onSelect() {}, onFilter() {}, onCountry() {} });
  await env.settle();
  notebook.select('tokyo');
  const frame = env.get('#photo-editor').children[0];
  const src = frame.children[1].children[0];
  src.value = 'unfinished-path';
  src.dispatchEvent(new Event('input'));
  const caption = frame.children[3].children[0];
  caption.value = 'Keep this caption';
  caption.dispatchEvent(new Event('input'));
  const form = env.get('#travel-editor');
  form.elements.title.value = 'Keep this title';
  form.elements.body.value = 'Keep this story';
  form.dispatchEvent(new Event('input'));
  const draft = JSON.parse(env.storage.getItem('vellore-travel-notes-v1:tokyo'));
  assert.equal(draft.title, 'Keep this title');
  assert.equal(draft.body, 'Keep this story');
  assert.equal(draft.photos[0].caption, 'Keep this caption');
  assert.equal(
    draft.photos[0].src,
    '/photos/one.jpg',
    'retain the last valid path until its replacement is complete',
  );
  assert.match(env.get('#draft-status').textContent, /photo path/i);
});
