import './journey.js';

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

const navLinks = [...document.querySelectorAll('nav a[href^="#"]')];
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
