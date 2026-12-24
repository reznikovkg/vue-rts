export const toPoints = points => points.map(p => `${p.x},${p.y}`).join(' ');

export const rectOf = box => ({
  x: box.minX,
  y: box.minY,
  width: box.maxX - box.minX,
  height: box.maxY - box.minY
});

export const UPRIGHT = 'matrix(0.5 -0.5 1 1 0 0)';
