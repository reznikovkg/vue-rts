import { directionOf } from './direction.js';
import { UNIT_TYPES } from './entity-types.js';

export const stepToTarget = (unit, dt) => {
  const next = {
    x: unit.x,
    y: unit.y,
    target: unit.target,
    path: unit.path,
    direction: unit.direction ?? 'south'
  };
  if (!unit.target) {
    return next;
  }
  const dx = unit.target.x - unit.x;
  const dy = unit.target.y - unit.y;
  const dist = Math.hypot(dx, dy);
  const step = UNIT_TYPES[unit.type].speed * dt;
  if (dist <= step) {
    next.x = unit.target.x;
    next.y = unit.target.y;
    next.target = unit.path[0] ?? null;
    next.path = unit.path.slice(1);
  } else {
    next.x += dx / dist * step;
    next.y += dy / dist * step;
  }
  next.direction = directionOf(next.x - unit.x, next.y - unit.y, next.direction);
  return next;
};
