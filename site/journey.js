import { project } from './journey-data.js';
import { travelDestinations, destinationFor } from './travel-destinations.js';
import { clusterStops, fitStops } from './travel-utils.js';
import { initTravel } from './travel-notebook.js';
import { worldCamera, constrainCamera, MIN_CAMERA_WIDTH } from './travel-camera.js';
import { touchIntent } from './travel-gestures.js';

const stage = document.querySelector('#atlas-stage');
const canvas = document.querySelector('#atlas-canvas');
const svg = document.querySelector('#atlas-svg');
const pins = document.querySelector('#atlas-pins');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let visible = travelDestinations;
let camera;
let region = 'world';
let selected;
let animation;
const aspect = () => canvas.clientWidth / canvas.clientHeight;
const zoomButton = document.querySelector('#zoom-out');

function draw() {
  camera = constrainCamera(camera, aspect());
  svg.setAttribute('viewBox', `${camera.x} ${camera.y} ${camera.width} ${camera.height}`);
  zoomButton.disabled = camera.width >= worldCamera(aspect()).width - 0.01;
  for (const button of pins.children) {
    const [x, y] = button.point;
    button.style.left = `${((x - camera.x) / camera.width) * 100}%`;
    button.style.top = `${((y - camera.y) / camera.height) * 100}%`;
    button.hidden =
      x < camera.x || x > camera.x + camera.width || y < camera.y || y > camera.y + camera.height;
  }
}
function makePins() {
  const focused = pins.contains(document.activeElement)
    ? document.activeElement.dataset.place
    : null;
  pins.replaceChildren();
  for (const place of clusterStops(
    visible,
    canvas.clientWidth / camera.width,
    canvas.clientHeight / camera.height,
  )) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `travel-pin${place.members ? ' travel-cluster' : ''}`;
    button.dataset.place = place.id;
    button.point = place.point || project(place.coordinates);
    button.setAttribute(
      'aria-label',
      place.members
        ? `${place.label}: ${place.members.length} destinations. Zoom in.`
        : `Open ${place.label} notebook`,
    );
    if (!place.members) button.setAttribute('aria-pressed', String(selected === place.id));
    const dot = document.createElement('span');
    dot.className = 'travel-pin-dot';
    dot.textContent = place.members ? place.members.length : '';
    const label = document.createElement('span');
    label.className = 'travel-pin-label';
    label.textContent = place.label;
    button.append(dot, label);
    button.addEventListener('click', () => {
      if (place.members) move(fitStops(place.members, aspect(), MIN_CAMERA_WIDTH));
      else select(place.id);
    });
    pins.append(button);
  }
  draw();
  if (focused)
    (pins.querySelector(`[data-place="${CSS.escape(focused)}"]`) || stage).focus({
      preventScroll: true,
    });
}
function move(target, animate = true) {
  cancelAnimationFrame(animation);
  target = constrainCamera(target, aspect());
  if (!animate || reducedMotion.matches) {
    camera = target;
    makePins();
    return;
  }
  const start = { ...camera };
  const at = performance.now();
  function frame(now) {
    const t = Math.min(1, (now - at) / 420);
    const ease = 1 - (1 - t) ** 3;
    camera = Object.fromEntries(
      Object.keys(target).map((key) => [key, start[key] + (target[key] - start[key]) * ease]),
    );
    draw();
    if (t < 1) animation = requestAnimationFrame(frame);
    else makePins();
  }
  animation = requestAnimationFrame(frame);
}
function zoom(factor) {
  const width = camera.width / factor;
  move({
    x: camera.x + (camera.width - width) / 2,
    y: camera.y + (camera.height - width / aspect()) / 2,
    width,
  });
}
function fit() {
  move(
    visible.length === travelDestinations.length
      ? worldCamera(aspect())
      : fitStops(visible, aspect(), 24),
  );
}
function select(id, recenter = false) {
  const place = destinationFor(id);
  if (!place) return;
  selected = place.id;
  // Group the map marker, not the note key: old public links and drafts keep
  // opening their original notebook entries.
  notebook.select(id);
  if (recenter) move(fitStops([place], aspect(), 24));
  makePins();
}
camera = worldCamera(aspect());
const notebook = initTravel({
  onSelect: (id) => select(id, true),
  onFilter: (places) => {
    visible = places;
    if (selected && !places.some((place) => place.id === selected)) {
      selected = undefined;
      notebook.clear();
    }
    makePins();
    fit();
  },
  onCountry: (code) => {
    region = code === 'US' ? 'us' : 'world';
    document
      .querySelectorAll('[data-view]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === region)));
    fit();
  },
});
document.querySelector('#zoom-in').addEventListener('click', () => zoom(1.8));
document.querySelector('#zoom-out').addEventListener('click', () => zoom(1 / 1.8));
document.querySelector('#reset-map').addEventListener('click', fit);
document
  .querySelectorAll('[data-view]')
  .forEach((button) =>
    button.addEventListener('click', () =>
      notebook.filter(button.dataset.view === 'us' ? 'US' : 'all'),
    ),
  );

let drag;
canvas.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'touch' && !event.isPrimary) {
    drag = undefined;
    return;
  }
  if (event.target.closest('button') || event.button !== 0) return;
  cancelAnimationFrame(animation);
  drag = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    camera: { ...camera },
    touch: event.pointerType === 'touch',
  };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (drag.touch) {
    if (!drag.intent || drag.intent === 'pending') drag.intent = touchIntent(dx, dy);
    if (drag.intent === 'scroll') {
      drag = undefined;
      return;
    }
    if (drag.intent === 'pending') return;
  }
  camera = {
    ...drag.camera,
    x: drag.camera.x - ((event.clientX - drag.x) * drag.camera.width) / canvas.clientWidth,
    y: drag.touch ? drag.camera.y : drag.camera.y - (dy * drag.camera.height) / canvas.clientHeight,
  };
  draw();
});
function endDrag() {
  if (drag) {
    drag = undefined;
    makePins();
  }
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener(
  'wheel',
  (event) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    zoom(event.deltaY < 0 ? 1.3 : 1 / 1.3);
  },
  { passive: false },
);
stage.addEventListener('keydown', (event) => {
  if (event.target !== stage) return;
  const directions = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  };
  if (directions[event.key]) {
    event.preventDefault();
    const [x, y] = directions[event.key];
    move({
      ...camera,
      x: camera.x + x * camera.width * 0.12,
      y: camera.y + y * camera.height * 0.12,
    });
  } else if (['+', '=', '-', '0'].includes(event.key)) {
    event.preventDefault();
    if (event.key === '0') fit();
    else zoom(event.key === '-' ? 1 / 1.8 : 1.8);
  }
});
new ResizeObserver(() => {
  // ResizeObserver also reports the initial, unchanged box. Do not cancel a
  // deep-link camera animation unless the viewport's aspect really changed.
  if (Math.abs(camera.width / camera.height - aspect()) > 0.000001) {
    cancelAnimationFrame(animation);
    camera = constrainCamera(camera, aspect());
  }
  makePins();
}).observe(canvas);
makePins();
const requested = new URLSearchParams(location.search).get('place') || location.hash.slice(1);
if (destinationFor(requested)) select(requested, true);
