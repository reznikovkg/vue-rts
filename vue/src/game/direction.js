export const DIRECTIONS = [
  'east', 'southEast', 'south', 'southWest',
  'west', 'northWest', 'north', 'northEast'
];

const ANGLE_STEP = 2 * Math.PI / DIRECTIONS.length;

export const directionAngle = direction => Math.max(0, DIRECTIONS.indexOf(direction)) * ANGLE_STEP;

export const directionOf = (dx, dy, fallback = 'south') => {
  if (Math.hypot(dx, dy) < 1e-9) {
    return fallback;
  }
  const sector = Math.round(Math.atan2(dy, dx) / ANGLE_STEP);
  return DIRECTIONS[(sector + DIRECTIONS.length) % DIRECTIONS.length];
};
