// Оси мира: x растет на восток, y — на юг.
export const DIRECTIONS = ['east', 'southEast', 'south', 'southWest', 'west', 'northWest', 'north',
  'northEast'];

export const directionOf = (dx, dy, fallback = 'south') => {
  if (Math.hypot(dx, dy) < 1e-9) {
    return fallback;
  }
  return DIRECTIONS[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
};
