import './departures.js';

const clock = document.querySelector('#local-time');
function tick() {
  const departureClock = document.querySelector('[data-departure-clock]');
  if (departureClock)
    departureClock.textContent =
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date()) + ' ET';
  if (clock)
    clock.textContent =
      'NEW YORK · ' +
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).format(new Date()) +
      ' ET';
}
tick();
setInterval(tick, 60000);
document.querySelector('#copy-email')?.addEventListener('click', async () => {
  const status = document.querySelector('#copy-status');
  try {
    await navigator.clipboard.writeText('abhi.vellore@gmail.com');
    status.textContent = 'Copied. See you in the inbox.';
  } catch {
    status.textContent = 'Copy abhi.vellore@gmail.com, or use the email link above.';
  }
});
