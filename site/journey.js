import { places, chapters, project } from './journey-data.js';
import { travelStops } from './travel-data.js';
import { clusterStops, fitStops } from './travel-utils.js';
import { initTravel } from './travel-notebook.js';

const atlas = document.querySelector('[data-atlas]');
if (atlas) {
  const isTravel = atlas.dataset.atlas === 'travel';
  const svg = document.querySelector('#atlas-svg');
  const stage = document.querySelector('#atlas-stage');
  const canvas = document.querySelector('#atlas-canvas');
  const pinLayer = document.querySelector('#atlas-pins');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const presets = {
    corridor: { x: -20, y: 0, width: 640, height: 600 },
    us: { x: 100, y: 95, width: 260, height: 185 },
    world: { x: 0, y: 0, width: 1000, height: 500 },
  };
  let region = isTravel ? 'world' : 'corridor';
  let camera = { ...presets[region] };
  let selected = isTravel ? undefined : 'junction';
  let filteredTravel = travelStops;
  let travel;
  let lastCorridorPlace = 'junction';
  let cameraFrame;
  let pins = [];
  const stepContainer = document.querySelector('#journey-steps');
  let stepIds = isTravel ? travelStops.map((place) => place.id) : chapters;
  const data = isTravel
    ? Object.fromEntries(travelStops.map((place) => [place.id, place]))
    : places;
  if (isTravel && !stepIds.length) {
    const note = document.createElement('p');
    note.className = 'travel-rail-note';
    note.textContent = 'A little curiosity. A longer route home.';
    stepContainer.append(note);
    document.querySelector('#previous-stop')?.setAttribute('hidden', '');
    document.querySelector('#next-stop')?.setAttribute('hidden', '');
  }

  function updatePins() {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const rect = canvas.getBoundingClientRect();
    const occupied = [];
    const positioned = pins.map((pin) => ({
      ...pin,
      position: new DOMPoint(...pin.point).matrixTransform(matrix),
    }));
    for (const { button, position } of [...positioned].sort(
      (a, b) =>
        Number(b.button.getAttribute('aria-pressed') === 'true') -
        Number(a.button.getAttribute('aria-pressed') === 'true'),
    )) {
      const left = position.x - rect.left;
      const top = position.y - rect.top;
      button.style.left = `${left}px`;
      button.style.top = `${top}px`;
      button.hidden = left < -22 || top < -22 || left > rect.width + 22 || top > rect.height + 22;
      if (!button.hidden) {
        const label = button.querySelector('.pin-label');
        label.hidden = false;
        label.style.translate = 'none';
        const bounds = label.getBoundingClientRect();
        const shift =
          bounds.left < rect.left + 8
            ? rect.left + 8 - bounds.left
            : Math.min(0, rect.right - 8 - bounds.right);
        label.style.translate = `${shift}px 0`;
        if (isTravel) {
          const box = label.getBoundingClientRect();
          label.hidden =
            positioned.some(
              (other) =>
                other.button !== button &&
                box.left < other.position.x + 22 &&
                box.right > other.position.x - 22 &&
                box.top < other.position.y + 22 &&
                box.bottom > other.position.y - 22,
            ) ||
            occupied.some(
              (other) =>
                box.left < other.right + 8 &&
                box.right > other.left - 8 &&
                box.top < other.bottom + 8 &&
                box.bottom > other.top - 8,
            );
          if (!label.hidden) occupied.push(box);
        }
        const fact = button.querySelector('.pin-fact');
        if (fact && stage.dataset.detail === 'close') {
          fact.style.translate = 'none';
          fact.style.top = '62px';
          fact.style.bottom = 'auto';
          if (fact.getBoundingClientRect().bottom > rect.bottom - 12) {
            fact.style.top = 'auto';
            fact.style.bottom = '62px';
          }
          const box = fact.getBoundingClientRect();
          fact.style.translate = `${box.left < rect.left + 8 ? rect.left + 8 - box.left : Math.min(0, rect.right - 8 - box.right)}px 0`;
        }
      }
    }
  }
  function draw() {
    svg.setAttribute('viewBox', `${camera.x} ${camera.y} ${camera.width} ${camera.height}`);
    stage.dataset.detail = camera.width < presets[region].width * 0.8 ? 'close' : 'overview';
    updatePins();
  }
  function moveCamera(next, animate = false) {
    cancelAnimationFrame(cameraFrame);
    if (!animate || reducedMotion.matches) {
      camera = next;
      draw();
      if (isTravel) makePins();
      return;
    }
    const from = { ...camera };
    const start = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - start) / 420);
      const eased = 1 - (1 - t) ** 3;
      for (const key of Object.keys(next))
        camera[key] = from[key] + (next[key] - from[key]) * eased;
      draw();
      if (t < 1) cameraFrame = requestAnimationFrame(frame);
      else if (isTravel) makePins();
    }
    cameraFrame = requestAnimationFrame(frame);
  }
  function makePins() {
    const focused = pinLayer.contains(document.activeElement)
      ? document.activeElement.dataset.place
      : null;
    pinLayer.replaceChildren();
    pins = [];
    let visiblePlaces;
    if (isTravel) {
      const matrix = svg.getScreenCTM();
      visiblePlaces = clusterStops(filteredTravel, matrix?.a || 1, matrix?.d || 1);
    } else if (region === 'corridor')
      visiblePlaces = Object.entries(places)
        .filter(([, place]) => place.point)
        .map(([id, place]) => ({ id, ...place }));
    else
      visiblePlaces = [
        { id: 'sf', ...places.sf, point: project(places.sf.coordinates) },
        {
          id: 'corridor',
          label: 'The Northeast Corridor',
          point: project([-74.1, 40.6]),
          cluster: true,
          labelPosition: 'below',
        },
      ];
    for (const place of visiblePlaces) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `map-pin pin-${place.labelPosition || 'above'}`;
      button.dataset.place = place.id;
      if (place.members) {
        button.classList.add('cluster-pin');
        button.setAttribute(
          'aria-label',
          `${place.label}: ${place.members.length} places. Zoom in to explore.`,
        );
      } else button.setAttribute('aria-label', place.label);
      button.setAttribute(
        'aria-controls',
        place.cluster || place.members ? 'atlas-canvas' : 'place-details',
      );
      if (!place.cluster)
        button.setAttribute(
          'aria-pressed',
          String(selected === place.id || !!place.members?.some((p) => p.id === selected)),
        );
      if (place.kind === 'transit') button.classList.add('transit-pin');
      const dot = document.createElement('span');
      dot.className = 'pin-dot';
      dot.setAttribute('aria-hidden', 'true');
      if (place.members) dot.textContent = place.members.length;
      const label = document.createElement('span');
      label.className = 'pin-label';
      label.textContent = place.label;
      button.append(dot, label);
      if (!isTravel && place.note) {
        const fact = document.createElement('span');
        fact.className = 'pin-fact';
        fact.textContent = place.note;
        fact.setAttribute('aria-hidden', 'true');
        button.append(fact);
      }
      button.addEventListener('click', () => {
        if (place.members) {
          const next = fitStops(place.members, canvas.clientWidth / canvas.clientHeight, 0.8);
          if (next.width >= camera.width * 0.95) selectPlace(place.members[0].id, true);
          else moveCamera(next, true);
        } else if (place.cluster) selectPlace(lastCorridorPlace);
        else selectPlace(place.id);
      });
      pinLayer.append(button);
      pins.push({ button, point: place.point });
    }
    updatePins();
    if (focused)
      (pinLayer.querySelector(`[data-place="${CSS.escape(focused)}"]`) || stage).focus({
        preventScroll: true,
      });
  }
  function setView(nextRegion) {
    cancelAnimationFrame(cameraFrame);
    const changed = region !== nextRegion;
    region = nextRegion;
    stage.dataset.region = region;
    updateProjection();
    document.querySelector('#corridor-layer').toggleAttribute('hidden', region !== 'corridor');
    document.querySelector('#geographic-layer').toggleAttribute('hidden', region === 'corridor');
    document.querySelector('#overview-route')?.toggleAttribute('hidden', isTravel);
    document
      .querySelectorAll('[data-view]')
      .forEach((button) =>
        button.setAttribute('aria-pressed', String(button.dataset.view === region)),
      );
    document.querySelector('#map-caption').textContent =
      region === 'corridor'
        ? 'SELECTED STOPS · SCHEMATIC, NOT TO SCALE'
        : isTravel
          ? 'ALL THE PLACES · CLUSTERS OPEN AS YOU ZOOM'
          : 'HOME, SCHOOL & WORK · TWO COASTS';
    if (changed) {
      camera =
        isTravel && (region === 'us' || filteredTravel.length < travelStops.length)
          ? fitStops(filteredTravel, canvas.clientWidth / canvas.clientHeight)
          : { ...presets[region] };
      draw();
      if (!reducedMotion.matches)
        svg.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 360 });
    } else
      moveCamera(
        isTravel && (region === 'us' || filteredTravel.length < travelStops.length)
          ? fitStops(filteredTravel, canvas.clientWidth / canvas.clientHeight)
          : { ...presets[region] },
        true,
      );
    makePins();
  }
  function selectPlace(id, recenter = false) {
    selected = id;
    const place = data[id];
    if (!place) return;
    if (!isTravel && place.region !== region) setView(place.region);
    else if (recenter) {
      const point = place.point || project(place.coordinates);
      moveCamera(
        isTravel
          ? fitStops([place], canvas.clientWidth / canvas.clientHeight)
          : { ...camera, x: point[0] - camera.width / 2, y: point[1] - camera.height / 2 },
        true,
      );
    }
    if (!isTravel && place.region === 'corridor') lastCorridorPlace = id;
    document.querySelector('#place-kicker').textContent =
      place.kicker ||
      `${place.country} / ${place.kind === 'transit' ? 'IN TRANSIT' : 'FIELD NOTES'}`;
    document.querySelector('#place-title').textContent = place.title || place.label;
    document.querySelector('#place-description').textContent = place.description;
    const link = document.querySelector('#place-link');
    if (link) {
      link.hidden = !place.section;
      if (place.section) {
        link.href = place.section;
        link.textContent = `${place.link} ↓`;
      }
    }
    pinLayer
      .querySelectorAll('[aria-pressed]')
      .forEach((button) =>
        button.setAttribute('aria-pressed', String(button.dataset.place === id)),
      );
    stepContainer.querySelectorAll('button').forEach((button) => {
      if (button.dataset.place === id) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    const chapter = stepIds.indexOf(id);
    const count = document.querySelector('#journey-count');
    if (count)
      count.textContent =
        chapter < 0
          ? 'ALONG THE WAY'
          : `${String(chapter + 1).padStart(2, '0')} / ${String(stepIds.length).padStart(2, '0')}`;
    const previous = document.querySelector('#previous-stop');
    const next = document.querySelector('#next-stop');
    if (previous) previous.disabled = chapter <= 0;
    if (next) next.disabled = chapter === stepIds.length - 1;
    if (isTravel) travel?.select(id);
  }
  for (const [index, id] of (isTravel ? [] : stepIds).entries()) {
    const place = data[id];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'journey-step';
    button.dataset.place = id;
    const number = document.createElement('span');
    number.className = 'step-number mono';
    number.textContent = String(index + 1).padStart(2, '0');
    const copy = document.createElement('span');
    const title = document.createElement('strong');
    title.textContent = place.chapter || place.label;
    const note = document.createElement('small');
    note.textContent = place.note || 'TRAVEL';
    copy.append(title, note);
    button.append(number, copy);
    button.addEventListener('click', () => selectPlace(id, true));
    stepContainer.append(button);
  }
  function zoom(
    factor,
    center = new DOMPoint(camera.x + camera.width / 2, camera.y + camera.height / 2),
    animate = true,
  ) {
    const base = presets[region];
    const width = Math.max(
      isTravel ? 0.8 : base.width / 5,
      Math.min(base.width * 1.8, camera.width / factor),
    );
    const ratio = width / camera.width;
    moveCamera(
      {
        x: center.x - (center.x - camera.x) * ratio,
        y: center.y - (center.y - camera.y) * ratio,
        width,
        height: camera.height * ratio,
      },
      animate,
    );
  }
  document.querySelector('#zoom-in').addEventListener('click', () => zoom(1.5));
  document.querySelector('#zoom-out').addEventListener('click', () => zoom(1 / 1.5));
  document.querySelector('#reset-map').addEventListener('click', () => setView(region));
  document.querySelectorAll('[data-view]').forEach((button) =>
    button.addEventListener('click', () => {
      if (
        !isTravel &&
        button.dataset.view === 'corridor' &&
        places[selected]?.region !== 'corridor'
      )
        selectPlace(lastCorridorPlace);
      else {
        if (isTravel) travel.filter(button.dataset.view === 'us' ? 'US' : 'all');
        setView(button.dataset.view);
      }
    }),
  );
  document
    .querySelector('#previous-stop')
    ?.addEventListener('click', () =>
      selectPlace(stepIds[Math.max(0, stepIds.indexOf(selected) - 1)], true),
    );
  document
    .querySelector('#next-stop')
    ?.addEventListener('click', () =>
      selectPlace(stepIds[Math.min(stepIds.length - 1, stepIds.indexOf(selected) + 1)], true),
    );
  const panToggle = document.querySelector('#pan-toggle');
  panToggle.addEventListener('click', () => {
    const enabled = panToggle.getAttribute('aria-pressed') !== 'true';
    panToggle.setAttribute('aria-pressed', String(enabled));
    stage.classList.toggle('pan-enabled', enabled);
    panToggle.textContent = enabled ? 'Done moving' : 'Move map';
  });
  let drag;
  canvas.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button') || event.button !== 0) return;
    // Touch scrolling belongs to the page until the visitor opts into map movement.
    if (event.pointerType === 'touch' && !stage.classList.contains('pan-enabled')) return;
    cancelAnimationFrame(cameraFrame);
    drag = {
      x: event.clientX,
      y: event.clientY,
      camera: { ...camera },
      scale: svg.getScreenCTM().a,
      scaleY: svg.getScreenCTM().d,
      id: event.pointerId,
    };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    camera = {
      ...drag.camera,
      x: drag.camera.x - (event.clientX - drag.x) / drag.scale,
      y: drag.camera.y - (event.clientY - drag.y) / drag.scaleY,
    };
    draw();
  });
  function endDrag() {
    drag = undefined;
    canvas.classList.remove('dragging');
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener(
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
    const delta = camera.width * 0.08;
    const directions = {
      ArrowLeft: [-delta, 0],
      ArrowRight: [delta, 0],
      ArrowUp: [0, -delta],
      ArrowDown: [0, delta],
    };
    if (directions[event.key]) {
      event.preventDefault();
      const [x, y] = directions[event.key];
      moveCamera({ ...camera, x: camera.x + x, y: camera.y + y }, true);
    } else if (['+', '=', '-', '0'].includes(event.key)) {
      event.preventDefault();
      if (event.key === '0') setView(region);
      else zoom(event.key === '-' ? 1 / 1.5 : 1.5);
    }
  });
  function updateProjection() {
    // Vertical room keeps touch targets separate on the local schematic.
    // Geographic views always retain the projection's aspect ratio.
    svg.setAttribute(
      'preserveAspectRatio',
      region === 'corridor' && window.innerWidth <= 760 ? 'none' : 'xMidYMid meet',
    );
    updatePins();
    if (isTravel) makePins();
  }
  if (isTravel) {
    travel = initTravel({
      onSelect: (id) => selectPlace(id, true),
      onFilter: (filtered) => {
        filteredTravel = filtered;
        stepIds = filtered.map((p) => p.id);
        if (selected && !stepIds.includes(selected)) {
          selected = undefined;
          travel?.clear();
        }
        makePins();
        const chapter = stepIds.indexOf(selected);
        document.querySelector('#journey-count').textContent =
          chapter < 0 ? `${stepIds.length} PLACES` : `${chapter + 1} / ${stepIds.length}`;
        document.querySelector('#previous-stop').disabled = chapter <= 0;
        document.querySelector('#next-stop').disabled =
          !stepIds.length || chapter === stepIds.length - 1;
      },
      onCountry: (country) => {
        if (country === 'all') setView('world');
        else moveCamera(fitStops(filteredTravel, canvas.clientWidth / canvas.clientHeight), true);
      },
    });
  }
  new ResizeObserver(updateProjection).observe(canvas);
  setView(region);
  if (isTravel) {
    const id = new URLSearchParams(location.search).get('place') || location.hash.slice(1);
    if (data[id]) selectPlace(id, true);
    else {
      document.querySelector('#previous-stop').disabled = true;
      document.querySelector('#next-stop').disabled = false;
    }
  }
  if (selected) selectPlace(selected);
}
