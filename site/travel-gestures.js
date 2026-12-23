// Decide intent before changing the camera. Native vertical scroll/pinch owns
// the gesture unless the first meaningful movement is horizontal.
export function touchIntent(dx, dy) {
  if (Math.hypot(dx, dy) < 8) return 'pending';
  return Math.abs(dx) > Math.abs(dy) ? 'pan' : 'scroll';
}
