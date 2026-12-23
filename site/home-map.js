import { fitCamera } from './home-camera.js';
import { touchIntent } from './travel-gestures.js';

const stage = document.querySelector('#personal-map');
const svg = document.querySelector('#personal-svg');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const stops = {
  overview: {
    center: [720, 310],
    width: 1440,
    height: 620,
    kicker: 'A FEW PLACES ALONG THE WAY',
    title: 'Home, school, and now.',
    copy: 'I grew up in West Windsor, studied at Princeton, and now live and work in New York.',
    link: '/detours.html',
    action: 'A few worthwhile detours ↗',
  },
  home: {
    center: [410, 455],
    width: 660,
    height: 360,
    kicker: '01 / WEST WINDSOR',
    title: 'The passenger-seat years.',
    copy: 'Jughandles, five-way intersections, and a train just out of view. My fascination with how places connect started close to home.',
    link: '/detours.html',
    action: 'Follow the side roads ↗',
  },
  princeton: {
    center: [330, 385],
    width: 680,
    height: 340,
    kicker: '02 / PRINCETON · CLASS OF 2025',
    title: 'Princeton, ECE ’25.',
    copy: 'Electrical & Computer Engineering, but also Bhangra, Butler College, robotics, and helping other students find their feet.',
    link: '/work.html',
    action: 'A few things I explored ↗',
  },
  nyc: {
    center: [1070, 185],
    width: 690,
    height: 370,
    kicker: '03 / NEW YORK · THE CURRENT CHAPTER',
    title: 'New York, these days.',
    copy: 'This is home now. I work in Applied Operations at Crosby, after stops at WestBridge and Scale AI.',
    link: '/work.html',
    action: 'The work route ↗',
  },
};
let camera;
let animation;
let selected = 'overview';
function targetFor(stop) {
  return fitCamera(stop, svg.clientWidth / svg.clientHeight);
}
function maxWidth() {
  return Math.max(2100, targetFor(stops.overview).width * 1.5);
}
function draw() {
  svg.setAttribute('viewBox', [camera.x, camera.y, camera.width, camera.height].join(' '));
  stage.dataset.zoomed = String(camera.width < 1000);
  document.querySelector('#map-in').disabled = camera.width <= 320;
  document.querySelector('#map-out').disabled = camera.width >= maxWidth();
}
function move(next, animate = true) {
  cancelAnimationFrame(animation);
  if (!camera || reducedMotion.matches || !animate) {
    camera = next;
    draw();
    return;
  }
  const from = { ...camera };
  const start = performance.now();
  function frame(now) {
    const progress = Math.min(1, (now - start) / 550);
    const t = 1 - Math.pow(1 - progress, 3);
    for (const key of ['x', 'y', 'width', 'height'])
      camera[key] = from[key] + (next[key] - from[key]) * t;
    draw();
    if (progress < 1) animation = requestAnimationFrame(frame);
  }
  animation = requestAnimationFrame(frame);
}
function selectStop(id) {
  selected = id;
  const stop = stops[id];
  document.querySelector('#stop-kicker').textContent = stop.kicker;
  document.querySelector('#stop-title').textContent = stop.title;
  document.querySelector('#stop-copy').textContent = stop.copy;
  const link = document.querySelector('#stop-link');
  link.href = stop.link;
  link.textContent = stop.action;
  document
    .querySelectorAll('[data-stop]')
    .forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.stop === id)));
  move(targetFor(stop));
}
document
  .querySelectorAll('[data-stop]')
  .forEach((button) => button.addEventListener('click', () => selectStop(button.dataset.stop)));
function zoom(
  factor,
  center = { x: camera.x + camera.width / 2, y: camera.y + camera.height / 2 },
  animate = true,
) {
  const width = Math.max(320, Math.min(maxWidth(), camera.width / factor));
  const ratio = width / camera.width;
  move(
    {
      x: center.x - (center.x - camera.x) * ratio,
      y: center.y - (center.y - camera.y) * ratio,
      width,
      height: camera.height * ratio,
    },
    animate,
  );
}
document.querySelector('#map-in').addEventListener('click', () => zoom(1.5));
document.querySelector('#map-out').addEventListener('click', () => zoom(1 / 1.5));
document.querySelector('#map-reset').addEventListener('click', () => selectStop('overview'));
let drag;
svg.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'touch' && !event.isPrimary) {
    endDrag();
    return;
  }
  if (event.button !== 0) return;
  cancelAnimationFrame(animation);
  drag = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    camera: { ...camera },
    matrix: svg.getScreenCTM().inverse(),
    touch: event.pointerType === 'touch',
  };
  svg.setPointerCapture(event.pointerId);
  stage.classList.add('dragging');
});
svg.addEventListener('pointermove', (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  if (drag.touch) {
    if (!drag.intent || drag.intent === 'pending')
      drag.intent = touchIntent(event.clientX - drag.x, event.clientY - drag.y);
    if (drag.intent === 'scroll') {
      endDrag();
      return;
    }
    if (drag.intent === 'pending') return;
  }
  const start = new DOMPoint(drag.x, drag.y).matrixTransform(drag.matrix);
  const end = new DOMPoint(event.clientX, event.clientY).matrixTransform(drag.matrix);
  camera = {
    ...drag.camera,
    x: drag.camera.x - (end.x - start.x),
    y: drag.touch ? drag.camera.y : drag.camera.y - (end.y - start.y),
  };
  draw();
});
function endDrag() {
  drag = undefined;
  stage.classList.remove('dragging');
}
svg.addEventListener('pointerup', endDrag);
svg.addEventListener('pointercancel', endDrag);
svg.addEventListener('lostpointercapture', endDrag);
svg.addEventListener(
  'wheel',
  (event) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const center = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      svg.getScreenCTM().inverse(),
    );
    zoom(event.deltaY < 0 ? 1.12 : 1 / 1.12, center, false);
  },
  { passive: false },
);
stage.addEventListener('keydown', (event) => {
  if (event.target !== stage) return;
  const delta = camera.width * 0.1;
  const directions = {
    ArrowLeft: [-delta, 0],
    ArrowRight: [delta, 0],
    ArrowUp: [0, -delta],
    ArrowDown: [0, delta],
  };
  if (directions[event.key]) {
    event.preventDefault();
    const [x, y] = directions[event.key];
    move({ ...camera, x: camera.x + x, y: camera.y + y });
  } else if (['+', '=', '-', '0'].includes(event.key)) {
    event.preventDefault();
    if (event.key === '0') selectStop('overview');
    else zoom(event.key === '-' ? 1 / 1.5 : 1.5);
  }
});
let lastWidth = stage.clientWidth;
new ResizeObserver(() => {
  if (stage.clientWidth === lastWidth) return;
  lastWidth = stage.clientWidth;
  move(targetFor(stops[selected]), false);
}).observe(stage);
move(targetFor(stops.overview), false);
