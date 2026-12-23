export const MIN_CAMERA_WIDTH = 4;

export function worldCamera(aspect) {
  const width = Math.max(1000, 500 * aspect);
  return { x: (1000 - width) / 2, y: (500 - width / aspect) / 2, width, height: width / aspect };
}

export function constrainCamera(camera, aspect) {
  const width = Math.max(MIN_CAMERA_WIDTH, Math.min(worldCamera(aspect).width, camera.width));
  const height = width / aspect;
  const centerX = camera.x + camera.width / 2;
  const centerY = camera.y + (camera.height || camera.width / aspect) / 2;
  return {
    x:
      width >= 1000 ? (1000 - width) / 2 : Math.max(0, Math.min(1000 - width, centerX - width / 2)),
    y:
      height >= 500
        ? (500 - height) / 2
        : Math.max(0, Math.min(500 - height, centerY - height / 2)),
    width,
    height,
  };
}
