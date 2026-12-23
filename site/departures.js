const routes = [
  {
    href: '/',
    badge: 'H',
    name: 'Home',
    via: 'New Jersey roots. New York connections.',
    service: 'LOCAL',
    color: 'green',
  },
  {
    href: '/detours.html',
    badge: 'D',
    name: 'Detours',
    via: 'The things that don’t fit on a résumé.',
    service: 'NO FIXED ROUTE',
    color: 'red',
  },
  {
    href: '/travel.html',
    badge: 'T',
    name: 'Further afield',
    via: 'Photographs, places, and field notes.',
    service: 'EXPRESS',
    color: 'green',
  },
  {
    href: '/work.html',
    badge: 'W',
    name: 'Work & things',
    via: 'An interesting way to get here.',
    service: 'VIA PRINCETON',
    color: 'yellow',
  },
  {
    href: '/notebook.html',
    badge: 'N',
    name: 'Notebook',
    via: 'Thoughts still finding their words.',
    service: 'COMING SOON',
    color: 'red',
  },
  {
    href: '/now.html',
    badge: '↗',
    name: 'Now / hello',
    via: 'A good place for our paths to cross.',
    service: 'CONNECTION',
    color: 'yellow',
  },
];
const currentPath = location.pathname === '/index.html' ? '/' : location.pathname;
const board = document.createElement('section');
board.className = 'departures wrap';
board.setAttribute('aria-labelledby', 'departures-title');
const heading = document.createElement('div');
heading.className = 'departures-heading';
heading.innerHTML =
  '<div><p class="eyebrow">CONNECTIONS / ALL LINES RUN FROM HERE</p><h2 id="departures-title">Incoming trains<span aria-hidden="true"> ↗</span></h2></div><span class="junction-mark" aria-hidden="true"><i></i><i></i><i></i></span>';
board.append(heading);
const panel = document.createElement('div');
panel.className = 'departure-panel';
panel.innerHTML =
  '<div class="departure-columns" aria-hidden="true"><span>LINE</span><span>DESTINATION</span><span>SERVICE</span><span>TRACK</span></div>';
routes
  .filter((route) => route.href !== currentPath)
  .forEach((route, index) => {
    const link = document.createElement('a');
    link.href = route.href;
    link.className = `departure-row line-${route.color}`;
    link.dataset.train = route.name;
    const badge = document.createElement('span');
    badge.className = 'route-bullet';
    badge.textContent = route.badge;
    const copy = document.createElement('span');
    copy.className = 'departure-destination';
    const name = document.createElement('strong');
    name.textContent = route.name;
    const via = document.createElement('small');
    via.textContent = route.via;
    copy.append(name, via);
    const service = document.createElement('span');
    service.className = 'departure-service';
    service.textContent = route.service;
    const track = document.createElement('span');
    track.className = 'departure-track';
    track.textContent = `${String(index + 1).padStart(2, '0')} ↗`;
    track.setAttribute('aria-hidden', 'true');
    link.append(badge, copy, service, track);
    panel.append(link);
  });
const note = document.createElement('p');
note.className = 'departure-footnote';
note.textContent = 'Pick a line. See where it takes you.';
board.append(panel, note);
document.querySelector('main')?.append(board);

// Ordinary links remain ordinary: new tabs, keyboard modifiers, downloads,
// anchors and external links never wait for an animation.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let leaving = false;
function train(destination, arriving = false) {
  const overlay = document.createElement('div');
  overlay.className = `train-crossing ${arriving ? 'train-arriving' : 'train-departing'}`;
  overlay.setAttribute('aria-hidden', 'true');
  const sign = document.createElement('div');
  sign.className = 'train-station-sign';
  const small = document.createElement('small');
  small.textContent = arriving ? 'NOW ARRIVING' : 'NEXT STATION';
  const name = document.createElement('strong');
  name.textContent = destination;
  const copy = document.createElement('div');
  copy.append(small, name);
  const badge = document.createElement('span');
  badge.className = 'train-line';
  badge.textContent = routes.find((route) => route.name === destination)?.badge || '→';
  const direction = document.createElement('span');
  direction.className = 'train-direction';
  direction.textContent = '→';
  sign.append(badge, copy, direction);
  const window = document.createElement('div');
  window.className = 'carriage-window';
  const rail = document.createElement('div');
  rail.className = 'carriage-rail';
  overlay.append(window, sign, rail);
  document.body.append(overlay);
  return overlay;
}
try {
  const saved = JSON.parse(sessionStorage.getItem('atlas-arrival') || 'null');
  sessionStorage.removeItem('atlas-arrival');
  if (saved?.path === location.pathname && Date.now() - saved.at < 5000 && !motion.matches) {
    const overlay = train(saved.name, true);
    document.documentElement.classList.add('train-riding-in');
    const finish = () => {
      overlay.classList.add('carriage-opening');
      setTimeout(() => {
        overlay.remove();
        document.documentElement.classList.remove('train-riding-in', 'train-fallback');
      }, 80);
    };
    const fallback = () => {
      document.documentElement.classList.add('train-fallback');
      setTimeout(finish, 220);
    };
    if ('onpagereveal' in window) {
      window.addEventListener(
        'pagereveal',
        (event) => {
          const transition = event.viewTransition;
          if (!transition) return fallback();
          // Capture can be delayed by fonts, layout or the browser itself. Keep
          // the frame and slide styles until the real transition has finished.
          transition.ready.then(() => transition.finished.then(finish, finish), fallback);
        },
        { once: true },
      );
    } else fallback();
  }
} catch {
  /* Navigation never depends on browser storage. */
}
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (
    !link ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    link.hasAttribute('download') ||
    (link.target && link.target !== '_self') ||
    motion.matches ||
    leaving
  )
    return;
  const url = new URL(link.href);
  if (
    url.origin !== location.origin ||
    url.pathname === location.pathname ||
    !routes.some((route) => route.href === url.pathname)
  )
    return;
  event.preventDefault();
  leaving = true;
  const route = routes.find((route) => route.href === url.pathname);
  train(route.name);
  try {
    sessionStorage.setItem(
      'atlas-arrival',
      JSON.stringify({ path: url.pathname, name: route.name, at: Date.now() }),
    );
  } catch {
    /* Fall back to the departure only. */
  }
  // Navigate immediately. Cross-document view transitions carry the stationary
  // carriage frame across the load while the two stations move past its window.
  location.assign(url.href);
});
window.addEventListener('pageshow', () => {
  leaving = false;
  document.querySelectorAll('.train-departing').forEach((overlay) => overlay.remove());
});
