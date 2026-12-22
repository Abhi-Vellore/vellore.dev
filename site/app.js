const stops = {
  princeton: {
    kicker: 'THE EDUCATION STOP',
    title: 'Princeton, New Jersey.',
    description:
      'Electrical and Computer Engineering, Class of 2025. A route through robotics, research, Bhangra, and Butler College.',
  },
  junction: {
    kicker: 'HOME TERRITORY',
    title: 'West Windsor, New Jersey.',
    description:
      'Jersey roots, a soft spot for the Dinky, and an interest in the way places connect.',
  },
  brunswick: {
    kicker: 'ALONG THE CORRIDOR',
    title: 'New Brunswick, New Jersey.',
    description:
      'One of the stops linking Princeton Junction and New York on NJ Transit’s Northeast Corridor line.',
  },
  newark: {
    kicker: 'A GOOD CONNECTION',
    title: 'Newark Penn Station.',
    description:
      'Where the Northeast Corridor meets PATH. Different routes, shared destinations — the appeal of a good system.',
  },
  secaucus: {
    kicker: 'THE TRANSFER STOP',
    title: 'Secaucus Junction.',
    description:
      'A meeting point for New Jersey’s rail network, and one more connection before the Hudson.',
  },
  nyc: {
    kicker: 'CURRENT STOP',
    title: 'New York, New York.',
    description: 'Working at the intersection of technology and operations at Crosby.',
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
    hour12: false,
  }).format(new Date());
  document.querySelector('#nyc-time').textContent = `NEW YORK · ${time} ET`;
  document.querySelector('#year').textContent = new Date().getFullYear();
}
updateClock();
setInterval(updateClock, 60000);

if ('IntersectionObserver' in window) {
  const navLinks = [...document.querySelectorAll('nav a')];
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          if (link.hash === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    },
    { rootMargin: '-15% 0px -55% 0px' },
  );
  document.querySelectorAll('main section[id]').forEach((section) => observer.observe(section));
}
