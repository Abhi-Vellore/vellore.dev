import test from 'node:test';
import assert from 'node:assert/strict';

test('Home touch panning works on the first gesture without enabling a mode', async (t) => {
  const env = await homeMap(t);
  const before = env.camera();
  env.pointer('pointerdown', 100, 100);
  env.pointer('pointermove', 160, 102);
  assert.equal(env.camera()[0], before[0] - 60);
  assert.equal(env.camera()[1], before[1], 'touch jitter does not shift the map vertically');
  env.pointer('pointerup', 160, 102);
  assert.equal(env.stage.classList.contains('dragging'), false);
});

test('Home leaves vertical touch scrolling and multi-touch to the browser', async (t) => {
  const env = await homeMap(t);
  const before = env.camera();
  env.pointer('pointerdown', 100, 100);
  env.pointer('pointermove', 103, 103);
  assert.deepEqual(env.camera(), before, 'small movements do not move the camera');
  env.pointer('pointermove', 104, 30);
  assert.deepEqual(env.camera(), before, 'vertical scrolling does not move the camera');
  env.pointer('pointerup', 104, 30);

  env.pointer('pointerdown', 100, 100);
  env.pointer('pointermove', 150, 100);
  const panned = env.camera();
  env.pointer('pointerdown', 200, 100, { pointerId: 2, isPrimary: false });
  env.pointer('pointermove', 180, 100);
  assert.deepEqual(env.camera(), panned, 'a second finger ends map dragging for native pinch');
  assert.equal(env.stage.classList.contains('dragging'), false);
});

test('Home keeps two-axis mouse dragging, keyboard zoom/reset, and cancellation', async (t) => {
  const env = await homeMap(t);
  const before = env.camera();
  env.pointer('pointerdown', 100, 100, { pointerType: 'mouse' });
  env.pointer('pointermove', 160, 130, { pointerType: 'mouse' });
  assert.equal(env.camera()[0], before[0] - 60);
  assert.equal(env.camera()[1], before[1] - 30);
  env.pointer('pointercancel', 160, 130, { pointerType: 'mouse' });
  const cancelled = env.camera();
  env.pointer('pointermove', 200, 170, { pointerType: 'mouse' });
  assert.deepEqual(env.camera(), cancelled);

  env.stage.dispatchEvent(Object.assign(new Event('keydown'), { key: '+' }));
  assert.ok(env.camera()[2] < before[2]);
  env.stage.dispatchEvent(Object.assign(new Event('keydown'), { key: '0' }));
  assert.deepEqual(env.camera(), before);
});

let instance = 0;
async function homeMap(t) {
  const elements = new Map();
  class Element extends EventTarget {
    constructor() {
      super();
      this.dataset = {};
      this.attributes = new Map();
      this.clientWidth = 390;
      this.clientHeight = 350;
      const classes = new Set();
      this.classList = {
        add: (name) => classes.add(name),
        remove: (name) => classes.delete(name),
        contains: (name) => classes.has(name),
      };
    }
    setAttribute(name, value) {
      this.attributes.set(name, value);
    }
    getAttribute(name) {
      return this.attributes.get(name);
    }
    setPointerCapture() {}
    getScreenCTM() {
      return { inverse: () => ({}) };
    }
  }
  const get = (selector) => {
    if (!elements.has(selector)) elements.set(selector, new Element());
    return elements.get(selector);
  };
  const globals = {
    document: { querySelector: get, querySelectorAll: () => [] },
    matchMedia: () => ({ matches: true }),
    cancelAnimationFrame() {},
    requestAnimationFrame() {},
    ResizeObserver: class {
      observe() {}
    },
    DOMPoint: class {
      constructor(x, y) {
        this.x = x;
        this.y = y;
      }
      matrixTransform() {
        return this;
      }
    },
  };
  for (const [key, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else delete globalThis[key];
    });
  }
  await import(`../site/home-map.js?interaction-test=${instance++}`);
  return {
    stage: get('#personal-map'),
    camera: () => get('#personal-svg').getAttribute('viewBox').split(' ').map(Number),
    pointer(type, x, y, overrides = {}) {
      get('#personal-svg').dispatchEvent(
        Object.assign(new Event(type), {
          button: 0,
          pointerId: 1,
          pointerType: 'touch',
          isPrimary: true,
          clientX: x,
          clientY: y,
          ...overrides,
        }),
      );
    },
  };
}
