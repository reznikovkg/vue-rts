export function* perimeterCells(minX, minY, maxX, maxY) {
  for (let x = minX; x <= maxX; x++) {
    if (x === minX || x === maxX) {
      for (let y = minY; y <= maxY; y++) {
        yield { x, y };
      }
      continue;
    }

    yield { x, y: minY };
    if (minY !== maxY) {
      yield { x, y: maxY };
    }
  }
}

export const ringOffsets = radius =>
  perimeterCells(-radius, -radius, radius, radius);

export function* nearbyPoints(center, maxRadius) {
  for (let radius = 0; radius <= maxRadius; radius++) {
    for (const offset of ringOffsets(radius)) {
      yield { x: center.x + offset.x, y: center.y + offset.y };
    }
  }
}

export const findNearbyPoint = (center, maxRadius, isAvailable) => {
  for (const point of nearbyPoints(center, maxRadius)) {
    if (isAvailable(point)) {
      return point;
    }
  }
  return null;
};
