import test from 'node:test';
import assert from 'node:assert/strict';
import { fitCamera } from '../site/home-camera.js';

test('the whole route remains visible at ultrawide, desktop, and mobile aspect ratios', () => {
  const scene = { center: [720, 310], width: 1440, height: 620 };
  for (const aspect of [3440 / 650, 2560 / 650, 1440 / 570, 390 / 350]) {
    const camera = fitCamera(scene, aspect);
    for (const [x, y] of [
      [300, 420],
      [420, 465],
      [1018, 180],
      [490, 580],
      [1090, 0],
    ]) {
      assert.ok(x >= camera.x && x <= camera.x + camera.width, 'horizontal bound at ' + aspect);
      assert.ok(y >= camera.y && y <= camera.y + camera.height, 'vertical bound at ' + aspect);
    }
    assert.ok(Math.abs(camera.width / camera.height - aspect) < 1e-10);
  }
});
