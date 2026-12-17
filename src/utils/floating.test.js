import test from 'node:test';
import assert from 'node:assert/strict';
import { FAB_EDGE, FAB_SIZE, FAB_TOP, clampFab, snapFab } from './floating.js';

test('clampFab keeps button within mobile and centered desktop phone bounds', () => {
  const mobile = { left: 0, width: 320, height: 568 };
  assert.deepEqual(clampFab(-20, 10, mobile, false), { x: FAB_EDGE, y: FAB_TOP });
  assert.deepEqual(clampFab(400, 700, mobile, false), {
    x: 320 - FAB_SIZE - FAB_EDGE,
    y: 568 - FAB_SIZE - 24,
  });

  const desktopFrame = { left: 480, width: 480, top: 100, height: 900 };
  assert.deepEqual(clampFab(0, 50, desktopFrame, false), {
    x: 480 + FAB_EDGE,
    y: 100,
  });
  assert.deepEqual(clampFab(1200, 900, desktopFrame, false), {
    x: 480 + 480 - FAB_SIZE - FAB_EDGE,
    y: 900 - FAB_SIZE - 24,
  });
});

test('clampFab reserves extra bottom space when cart bar is visible', () => {
  const bounds = { left: 0, width: 390, height: 844 };
  const noCart = clampFab(300, 800, bounds, false);
  const withCart = clampFab(300, 800, bounds, true);
  assert.equal(noCart.y, 844 - FAB_SIZE - 24);
  assert.equal(withCart.y, 844 - FAB_SIZE - 104);
});

test('snapFab snaps to left or right container edge based on container midpoint', () => {
  const frame = { left: 480, width: 480, top: 100, height: 900 };
  const left = snapFab(600, 400, frame, false);
  assert.equal(left.side, 'left');
  assert.equal(left.x, 480 + FAB_EDGE);

  const right = snapFab(700, 400, frame, false);
  assert.equal(right.side, 'right');
  assert.equal(right.x, 480 + 480 - FAB_SIZE - FAB_EDGE);
});

test('clampFab and snapFab never invert bounds or return NaN on tiny viewports', () => {
  const tiny = { left: 0, width: 80, height: 120 };
  const clamped = clampFab(50, 50, tiny, true);
  assert.equal(clamped.x, FAB_EDGE);
  assert.equal(clamped.y, FAB_TOP);
  assert.ok(!Number.isNaN(clamped.x) && !Number.isNaN(clamped.y));

  const snapped = snapFab(50, 50, tiny, true);
  assert.equal(snapped.side, 'right');
  assert.equal(snapped.x, FAB_EDGE);
  assert.equal(snapped.y, FAB_TOP);
});
