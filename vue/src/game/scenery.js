import { UPRIGHT } from './visuals.js';

const DECORATIONS = ['#bush', '#rock', '#stump'];
const noise = seed => Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
const byDepth = (first, second) => first.x + first.y - (second.x + second.y);

const sceneryItem = (x, y, href, scale) => {
  const position = `translate(${x.toFixed(2)} ${y.toFixed(2)})`;
  return { x, y, href, transform: `${position} ${UPRIGHT} scale(${scale.toFixed(2)})` };
};

export const terrainScenery = (terrain, type, href, options = {}) => {
  const { every = 1, minScale = 0.8, spread = 0.6 } = options;
  const items = [];

  for (const [cell, cellType] of Object.entries(terrain)) {
    if (cellType !== type) {
      continue;
    }
    const [x, y] = cell.split(',').map(Number);
    if ((x + y) % every !== 0) {
      continue;
    }

    const seed = items.length;
    const offsetX = x + 0.2 + noise(seed + 0.7) * 0.6;
    const offsetY = y + 0.2 + noise(seed + 0.8) * 0.6;
    const scale = minScale + noise(seed + 0.9) * spread;
    items.push(sceneryItem(offsetX, offsetY, href, scale));
  }

  return items.sort(byDepth);
};

export const scatterDecor = (bounds, isFree, step = 4) => {
  const items = [];
  for (let x = bounds.minX + 1; x < bounds.maxX - 1; x += step) {
    for (let y = bounds.minY + 1; y < bounds.maxY - 1; y += step) {
      const seed = items.length + x * 0.37 + y * 0.11;
      if (noise(seed) < 0.45) {
        continue;
      }

      const point = {
        x: x + noise(seed + 0.1) * step,
        y: y + noise(seed + 0.2) * step
      };
      if (!isFree(point)) {
        continue;
      }

      const index = Math.floor(noise(seed + 0.3) * DECORATIONS.length);
      const scale = 0.7 + noise(seed + 0.4) * 0.6;
      items.push(sceneryItem(point.x, point.y, DECORATIONS[index], scale));
    }
  }
  return items;
};
