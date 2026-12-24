export function fitCamera(stop, aspect) {
  // Fit both scene dimensions, rather than cropping vertically on wide screens.
  const width = Math.max(stop.width, stop.height * aspect);
  const height = width / aspect;
  return { x: stop.center[0] - width / 2, y: stop.center[1] - height / 2, width, height };
}
