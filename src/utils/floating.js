export const FAB_SIZE = 52;
export const FAB_EDGE = 14;
export const FAB_TOP = 92;
export const FAB_DRAG_THRESHOLD = 6;

export function clampFab(x, y, bounds, hasCart = false) {
  const { left = 0, width, top = FAB_TOP, height } = bounds;
  const bottom = hasCart ? 104 : 24;
  const minX = left + FAB_EDGE;
  const maxX = Math.max(minX, left + width - FAB_SIZE - FAB_EDGE);
  const minY = Math.max(FAB_TOP, top);
  const maxY = Math.max(minY, height - FAB_SIZE - bottom);
  return {
    x: Math.min(Math.max(minX, x), maxX),
    y: Math.min(Math.max(minY, y), maxY),
  };
}

export function snapFab(x, y, bounds, hasCart = false) {
  const { left = 0, width } = bounds;
  const side = x + FAB_SIZE / 2 < left + width / 2 ? 'left' : 'right';
  const targetX = side === 'left' ? left + FAB_EDGE : left + width - FAB_SIZE - FAB_EDGE;
  return { side, ...clampFab(targetX, y, bounds, hasCart) };
}
