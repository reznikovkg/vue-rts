import { BUILDING_TYPES, UNIT_TYPES } from './entities.js';
import { canPlaceUnit, shipyardLayout, toBox } from './placement.js';
import { perimeterCells } from './grid-search.js';

const MAX_RING = 10;

const ringCells = (box, ring) => {
  const minX = box.minX - ring;
  const maxX = box.maxX + ring - 1;
  const minY = box.minY - ring;
  const maxY = box.maxY + ring - 1;
  return Array.from(perimeterCells(minX, minY, maxX, maxY), cell => ({
    x: cell.x + 0.5,
    y: cell.y + 0.5,
  }));
};

export const findSpawnPoint = (map, entities, building, unitType) => {
  const box = toBox(building.x, building.y, BUILDING_TYPES[building.type].size);
  const distance = p => Math.hypot(p.x - building.x, p.y - building.y);
  if (building.type === 'shipyard') {
    const dock = shipyardLayout(building).dock;
    const point = {
      x: (dock.minX + dock.maxX) / 2,
      y: (dock.minY + dock.maxY) / 2
    };
    if (canPlaceUnit(map, entities, UNIT_TYPES[unitType], point)) {
      return point;
    }
  }
  const isFront = point => point.x > box.maxX || point.y > box.maxY;
  const isFree = point => canPlaceUnit(map, entities, UNIT_TYPES[unitType], point);
  const preferFront = (first, second) =>
    Number(isFront(second)) - Number(isFront(first)) || distance(first) - distance(second);

  for (let ring = 1; ring <= MAX_RING; ring++) {
    const free = ringCells(box, ring).filter(isFree).sort(preferFront);
    if (free.length) {
      return free[0];
    }
  }
  return null;
};
