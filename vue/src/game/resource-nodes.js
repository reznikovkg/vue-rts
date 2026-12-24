import { createResource, RESOURCE_NODES } from './entities.js';
import { findNearbyPoint } from './grid-search.js';
import { canPlaceUnit } from './placement.js';

const MAX_SEARCH_RADIUS = 12;
const RESOURCE_OFFSETS = [
  { x: 6, y: 0 },
  { x: 0, y: 6 },
  { x: -6, y: 0 },
  { x: 0, y: -6 },
];

const resourceCenter = (anchor, offset) => ({
  x: Math.floor(anchor.x + offset.x) + 0.5,
  y: Math.floor(anchor.y + offset.y) + 0.5,
});

const placeBaseResources = (map, occupied, anchor) => {
  const nodes = [];
  Object.keys(RESOURCE_NODES).forEach((type, index) => {
    const center = resourceCenter(anchor, RESOURCE_OFFSETS[index]);
    const spot = findNearbyPoint(center, MAX_SEARCH_RADIUS, point =>
      canPlaceUnit(map, occupied, RESOURCE_NODES[type], point)
    );
    if (!spot) {
      return;
    }

    const node = createResource(type, spot.x, spot.y);
    occupied.push(node);
    nodes.push(node);
  });
  return nodes;
};

export const createResourceNodes = (map, entities, anchors) => {
  const occupied = [...entities];
  return anchors.flatMap(anchor => placeBaseResources(map, occupied, anchor));
};
