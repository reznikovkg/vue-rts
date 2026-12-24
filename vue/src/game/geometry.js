export const distance = (from, to) => Math.hypot(to.x - from.x, to.y - from.y);

export const boundsOf = points => {
  const xs = points.map(point => point.x);
  const ys = points.map(point => point.y);
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys)
  };
};

export const boxCorners = (box, inset = 0) => {
  const left = box.minX + inset;
  const right = box.maxX - inset;
  const top = box.minY + inset;
  const bottom = box.maxY - inset;
  return [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom }
  ];
};

export const distanceToBox = (point, box) => {
  const nearestX = Math.min(box.maxX, Math.max(box.minX, point.x));
  const nearestY = Math.min(box.maxY, Math.max(box.minY, point.y));
  return Math.hypot(point.x - nearestX, point.y - nearestY);
};
