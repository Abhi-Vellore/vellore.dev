const stops = {
  princeton: {
    kicker: 'THE EDUCATION STOP',
    title: 'Princeton, New Jersey.',
    description:
      'Electrical and Computer Engineering, Class of 2025. A route through robotics, research, Bhangra, and Butler College.',
    href: '#about',
    link: 'A little more about me',
  },
  junction: {
    kicker: 'HOME TERRITORY',
    title: 'West Windsor, New Jersey.',
    description:
      'Jersey roots, a soft spot for the Dinky, and an interest in the way places connect.',
    href: '#about',
    link: 'Explore my Jersey roots',
  },
  brunswick: {
    kicker: 'ALONG THE CORRIDOR',
    title: 'New Brunswick, New Jersey.',
    description:
      'One of the stops linking Princeton Junction and New York on NJ Transit’s Northeast Corridor line.',
    href: '#detours',
    link: 'Take a worthwhile detour',
  },
  newark: {
    kicker: 'A GOOD CONNECTION',
    title: 'Newark Penn Station.',
    description:
      'Where the Northeast Corridor meets PATH. Different routes, shared destinations — the appeal of a good system.',
    href: '#contact',
    link: 'Make a connection',
  },
  secaucus: {
    kicker: 'THE TRANSFER STOP',
    title: 'Secaucus Junction.',
    description:
      'A meeting point for New Jersey’s rail network, and one more connection before the Hudson.',
    href: '#detours',
    link: 'Explore beyond the main line',
  },
  nyc: {
    kicker: 'CURRENT STOP',
    title: 'New York, New York.',
    description: 'Working at the intersection of technology and operations at Crosby.',
    href: '#work',
    link: 'Explore my work',
  },
};

document.querySelectorAll('[data-stop]').forEach((button) => {
  button.addEventListener('click', () => {
    const stop = stops[button.dataset.stop];
    document.querySelectorAll('[data-stop]').forEach((station) => {
      const selected = station === button;
      station.classList.toggle('selected', selected);
      station.setAttribute('aria-pressed', String(selected));
    });
    document.querySelector('#stop-kicker').textContent = stop.kicker;
    document.querySelector('#stop-title').textContent = stop.title;
    document.querySelector('#stop-description').textContent = stop.description;
    const link = document.querySelector('#stop-link');
    link.href = stop.href;
    link.textContent = `${stop.link} ↓`;
  });
});

const copyButton = document.querySelector('#copy-email');
copyButton.addEventListener('click', async () => {
  const status = document.querySelector('#copy-status');
  try {
    await navigator.clipboard.writeText('abhi.vellore@gmail.com');
    status.textContent = 'Email copied. See you in the inbox.';
  } catch {
    status.textContent = 'Select the email above to copy it, or click it to open your email app.';
  }
});

function updateClock() {
  const time = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date());
  document.querySelector('#nyc-time').textContent = `NEW YORK · ${time} ET`;
  document.querySelector('#year').textContent = new Date().getFullYear();
}
updateClock();
setInterval(updateClock, 60000);

const navLinks = [...document.querySelectorAll('nav a')];
const sections = navLinks.map((link) => document.querySelector(link.hash));
function updateNavigation() {
  const marker = Math.min(200, window.innerHeight * 0.35);
  let active = sections.findLast((section) => section.getBoundingClientRect().top <= marker);
  // The final section can never reach the marker on a tall viewport.
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  if (atBottom) active = sections.at(-1);
  navLinks.forEach((link) => {
    if (link.hash === `#${active?.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
let navigationFrame;
window.addEventListener(
  'scroll',
  () => {
    if (navigationFrame) return;
    navigationFrame = requestAnimationFrame(() => {
      navigationFrame = undefined;
      updateNavigation();
    });
  },
  { passive: true },
);
window.addEventListener('resize', updateNavigation);
window.addEventListener('hashchange', updateNavigation);
updateNavigation();

const motionButton = document.querySelector('#toggle-motion');
const jughandle = document.querySelector('#jughandle-svg');
const motion = document.querySelector('#jughandle-motion');
let motionStarted = false;
function setMotion(paused) {
  if (!paused && !motionStarted) {
    motion.beginElement();
    motionStarted = true;
    jughandle.classList.add('motion-started');
  }
  if (paused) jughandle.pauseAnimations();
  else jughandle.unpauseAnimations();
  motionButton.textContent = paused ? 'Resume motion' : 'Pause motion';
  motionButton.setAttribute('aria-pressed', String(paused));
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
setMotion(reducedMotion.matches);
motionButton.hidden = false;
motionButton.addEventListener('click', () => {
  setMotion(motionButton.getAttribute('aria-pressed') !== 'true');
});
reducedMotion.addEventListener('change', (event) => setMotion(event.matches));
