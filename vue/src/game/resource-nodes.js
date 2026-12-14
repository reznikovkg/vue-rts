import { createResource, RESOURCE_NODES } from './entities.js';
import { canPlaceUnit } from './placement.js';

// Четыре нейтральных месторождения рядом с каждой стартовой базой, на свободной суше.
export const createResourceNodes = (map, entities, anchors) => {
  const nodes = [];
  for (const anchor of anchors) {
    for (const [index, type] of Object.keys(RESOURCE_NODES).entries()) {
      const offsets = [[6, 0], [0, 6], [-6, 0], [0, -6]];
      const [dx, dy] = offsets[index];
      const x = Math.floor(anchor.x + dx) + 0.5;
      const y = Math.floor(anchor.y + dy) + 0.5;
      let spot = null;
      for (let r = 0; r <= 12 && !spot; r++) {
        for (let i = -r; i <= r && !spot; i++) {
          for (let j = -r; j <= r && !spot; j++) {
            if (Math.max(Math.abs(i), Math.abs(j)) !== r) {
              continue;
            }
            const p = {
              x: x + i,
              y: y + j
            };
            if (canPlaceUnit(map, [...entities, ...nodes], RESOURCE_NODES[type], p)) {
              spot = p;
            }
          }
        }
      }
      if (spot) {
        nodes.push(createResource(type, spot.x, spot.y));
      }
    }
  }
  return nodes;
};
