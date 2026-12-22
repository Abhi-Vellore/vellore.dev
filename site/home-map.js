import { fitCamera } from './home-camera.js';

const stage = document.querySelector('#personal-map');
const svg = document.querySelector('#personal-svg');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const stops = {
  overview: {
    center: [720, 310],
    width: 1440,
    height: 620,
    kicker: '01 / HOME TERRITORY',
    title: 'It started with a wrong turn.',
    copy: 'Growing up in West Windsor, I was the kid watching for passing trains and hoping we’d take the longer route.',
    link: '/detours.html',
    action: 'A few worthwhile detours ↗',
  },
  home: {
    center: [410, 455],
    width: 660,
    height: 360,
    kicker: '01 / WEST WINDSOR, NEW JERSEY',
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
    title: 'An education in connections.',
    copy: 'Electrical & Computer Engineering, but also Bhangra, Butler College, robotics, and helping other students find their feet.',
    link: '/work.html',
    action: 'A few things I explored ↗',
  },
  nyc: {
    center: [1070, 185],
    width: 690,
    height: 370,
    kicker: '03 / NEW YORK · THE CURRENT CHAPTER',
    title: 'A city of possible turns.',
    copy: 'Applied Operations at Crosby, after stops at Scale AI and WestBridge. One part of the route, with plenty left to explore.',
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
document.querySelector('#map-pan').addEventListener('click', (event) => {
  const enabled = event.currentTarget.getAttribute('aria-pressed') !== 'true';
  event.currentTarget.setAttribute('aria-pressed', String(enabled));
  event.currentTarget.textContent = enabled ? 'Done moving' : 'Move map';
  stage.classList.toggle('pan-enabled', enabled);
});
let drag;
svg.addEventListener('pointerdown', (event) => {
  if (
    event.button !== 0 ||
    (event.pointerType === 'touch' && !stage.classList.contains('pan-enabled'))
  )
    return;
  cancelAnimationFrame(animation);
  drag = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    camera: { ...camera },
    matrix: svg.getScreenCTM().inverse(),
  };
  svg.setPointerCapture(event.pointerId);
  stage.classList.add('dragging');
});
svg.addEventListener('pointermove', (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  const start = new DOMPoint(drag.x, drag.y).matrixTransform(drag.matrix);
  const end = new DOMPoint(event.clientX, event.clientY).matrixTransform(drag.matrix);
  camera = {
    ...drag.camera,
    x: drag.camera.x - (end.x - start.x),
    y: drag.camera.y - (end.y - start.y),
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
