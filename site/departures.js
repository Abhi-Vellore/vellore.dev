const routes = [
  { href: '/', badge: 'H', name: 'Home' },
  { href: '/detours.html', badge: 'D', name: 'Detours' },
  { href: '/travel.html', badge: 'T', name: 'Travel' },
  { href: '/work.html', badge: 'W', name: 'Work & things' },
  { href: '/notebook.html', badge: 'N', name: 'Notebook', soon: true },
  { href: '/now.html', badge: '@', name: 'Say hello' },
];
const currentPath = location.pathname === '/index.html' ? '/' : location.pathname;
const current = routes.find((route) => route.href === currentPath);
const board = document.createElement('section');
board.className = 'departures wrap';
board.setAttribute('aria-labelledby', 'departures-title');

const heading = document.createElement('div');
heading.className = 'departures-heading';
heading.innerHTML = '<h2 id="departures-title">Where to next?</h2><p>Pick a stop.</p>';
const panel = document.createElement('div');
panel.className = 'departure-panel';
const header = document.createElement('div');
header.className = 'departure-header';
const station = document.createElement('strong');
station.textContent = current?.name || 'Abhi Vellore';
const direction = document.createElement('span');
direction.textContent = 'Next trains →';
header.append(station, direction);
panel.append(header);

routes
  .filter((route) => route.href !== currentPath)
  .forEach((route, index) => {
    const link = document.createElement('a');
    link.href = route.href;
    link.className = 'departure-row';
    const ordinal = document.createElement('span');
    ordinal.className = 'departure-ordinal led';
    ordinal.textContent = String(index + 1) + '.';
    ordinal.setAttribute('aria-hidden', 'true');
    const badge = document.createElement('span');
    badge.className = 'route-bullet';
    badge.textContent = route.badge;
    badge.setAttribute('aria-hidden', 'true');
    const name = document.createElement('strong');
    name.className = 'departure-destination led';
    name.textContent = route.name;
    const status = document.createElement('span');
    status.className = 'departure-status led';
    status.textContent = route.soon ? 'Soon' : 'Now';
    if (route.soon) link.setAttribute('aria-label', 'Notebook — coming soon');
    link.append(ordinal, badge, name, status);
    panel.append(link);
  });
const footer = document.createElement('div');
footer.className = 'departure-footer';
const clock = document.createElement('time');
clock.dataset.departureClock = '';
const instruction = document.createElement('span');
instruction.textContent = 'Select a destination to go there.';
footer.append(clock, instruction);
panel.append(footer);
board.append(heading, panel);
document.querySelector('main')?.append(board);
function updateClock() {
  clock.textContent =
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date()) + ' ET';
}
updateClock();

// No carriage, waiting screen or artificial navigation delay. A brief blur of
// the old page gives way to the next page settling into focus.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let leaving = false;
function arrivalLabel(destination) {
  const label = document.createElement('div');
  label.className = 'station-handoff';
  label.setAttribute('aria-hidden', 'true');
  const badge = document.createElement('span');
  badge.className = 'arrival-bullet';
  badge.textContent = routes.find((route) => route.name === destination)?.badge || '→';
  const copy = document.createElement('div');
  const small = document.createElement('small');
  small.textContent = 'Arriving at';
  const name = document.createElement('strong');
  name.textContent = destination;
  copy.append(small, name);
  label.append(badge, copy);
  document.body.append(label);
  return label;
}
try {
  const saved = JSON.parse(sessionStorage.getItem('atlas-arrival') || 'null');
  sessionStorage.removeItem('atlas-arrival');
  if (saved?.path === location.pathname && Date.now() - saved.at < 5000 && !motion.matches) {
    const label = arrivalLabel(saved.name);
    document.documentElement.classList.add('train-riding-in');
    const finish = () => {
      label.classList.add('station-caption-out');
      setTimeout(() => {
        label.remove();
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
          transition.ready.then(() => transition.finished.then(finish, finish), fallback);
        },
        { once: true },
      );
    } else fallback();
  }
} catch {
  // Ordinary navigation remains available when storage is blocked.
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
  const route = routes.find((route) => route.href === url.pathname);
  if (url.origin !== location.origin || url.pathname === location.pathname || !route) return;
  event.preventDefault();
  leaving = true;
  try {
    sessionStorage.setItem(
      'atlas-arrival',
      JSON.stringify({
        path: url.pathname,
        name: route.name,
        at: Date.now(),
      }),
    );
  } catch {
    // Native page navigation never depends on storage.
  }
  location.assign(url.href);
});
window.addEventListener('pageshow', (event) => {
  leaving = false;
  if (event.persisted) {
    document.querySelectorAll('.station-handoff').forEach((label) => label.remove());
    document.documentElement.classList.remove('train-riding-in', 'train-fallback');
  }
});
