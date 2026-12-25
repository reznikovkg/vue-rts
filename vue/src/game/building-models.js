import { boxCorners } from './geometry.js';
import { toPoints } from './visuals.js';

const at = (x, y, height = 0) => ({ x: x - height, y: y - height });
const face = (part, points) => ({ part, points: toPoints(points) });

const centerOf = bounds => ({
  x: (bounds.minX + bounds.maxX) / 2,
  y: (bounds.minY + bounds.maxY) / 2
});

const shrink = (bounds, inset) => ({
  minX: bounds.minX + inset,
  minY: bounds.minY + inset,
  maxX: bounds.maxX - inset,
  maxY: bounds.maxY - inset
});

const onLeft = (part, { maxY }, left, right, bottom, top) =>
  face(part, [
    at(left, maxY, bottom),
    at(right, maxY, bottom),
    at(right, maxY, top),
    at(left, maxY, top)
  ]);

const onRight = (part, { maxX }, back, front, bottom, top) =>
  face(part, [
    at(maxX, back, bottom),
    at(maxX, front, bottom),
    at(maxX, front, top),
    at(maxX, back, top)
  ]);

const walls = (bounds, top, bottom = 0) => [
  onLeft('wall-left', bounds, bounds.minX, bounds.maxX, bottom, top),
  onRight('wall-right', bounds, bounds.minY, bounds.maxY, bottom, top)
];

const lid = (bounds, height, part = 'roof') =>
  face(part, boxCorners(bounds).map(({ x, y }) => at(x, y, height)));

const gable = (bounds, height, rise) => {
  const { minX, maxX, minY, maxY } = bounds;
  const middle = (minY + maxY) / 2;
  const leftRidge = at(minX, middle, height + rise);
  const rightRidge = at(maxX, middle, height + rise);
  const backRight = at(maxX, minY, height);
  const frontRight = at(maxX, maxY, height);

  return [
    face('roof-back', [at(minX, minY, height), backRight, rightRidge, leftRidge]),
    face('wall-right', [backRight, frontRight, rightRidge]),
    face('roof', [at(minX, maxY, height), frontRight, rightRidge, leftRidge])
  ];
};

const spire = (bounds, height, rise) => {
  const center = centerOf(bounds);
  const peak = at(center.x, center.y, height + rise);
  const [backLeft, backRight, frontRight, frontLeft] = boxCorners(bounds)
    .map(({ x, y }) => at(x, y, height));

  return [
    face('roof-back', [backLeft, backRight, peak]),
    face('roof-back', [backLeft, frontLeft, peak]),
    face('roof', [frontLeft, frontRight, peak]),
    face('roof-side', [backRight, frontRight, peak])
  ];
};

const flagAt = (point, height) => {
  const top = at(point.x, point.y, height + 0.9);
  return {
    pole: {
      x1: at(point.x, point.y, height).x,
      y1: at(point.x, point.y, height).y,
      x2: top.x,
      y2: top.y
    },
    cloth: toPoints([[0, 0], [0.325, -0.225], [0.675, 0.125], [0.35, 0.35]].map(([dx, dy]) => ({
      x: top.x + dx,
      y: top.y + dy
    })))
  };
};

const BUILDING_MODELS = {
  market: {
    material: 'wood',
    top: 1.5,
    draw: (bounds, height) => ({
      faces: [...walls(bounds, height), ...gable(bounds, height, 0.4)],
      flag: flagAt({
        x: bounds.maxX - 0.3,
        y: bounds.maxY - 0.3
      }, height)
    })
  },
  warehouse: {
    material: 'wood',
    top: 1.2,
    draw: (bounds, height) => ({
      faces: [...walls(bounds, height), ...gable(bounds, height, 0.3)]
    })
  },

  tower: {
    material: 'wood',
    top: 2.6,
    draw: (bounds, height) => {
      const deck = height * 0.7;
      const cabin = shrink(bounds, 0.12);
      const center = centerOf(bounds);
      return {
        faces: [
          ...walls(shrink(bounds, 0.32), deck),
          ...walls(bounds, deck + 0.08, deck),
          lid(bounds, deck + 0.08, 'deck'),
          ...walls(cabin, deck + 0.5, deck + 0.08),
          onLeft('window', cabin, center.x - 0.15, center.x + 0.15, deck + 0.2, deck + 0.4),
          ...spire(shrink(bounds, 0.05), deck + 0.5, 0.45)
        ],
        flag: flagAt(center, deck + 0.95)
      };
    }
  },

  house: {
    material: 'wood',
    top: 2.2,
    draw: (bounds, height) => {
      const center = centerOf(bounds);
      const chimney = {
        minX: bounds.maxX - 0.6,
        maxX: bounds.maxX - 0.3,
        minY: bounds.minY + 0.3,
        maxY: bounds.minY + 0.6
      };
      const [back, gableEnd, front] = gable(bounds, height, 0.8);
      return {
        faces: [
          ...walls(bounds, height),
          onLeft('door', bounds, center.x - 0.22, center.x + 0.22, 0, 0.62),
          onRight('window', bounds, center.y - 0.2, center.y + 0.2, 0.35, 0.65),
          back,
          ...walls(chimney, height + 1),
          lid(chimney, height + 1, 'wall-right'),
          gableEnd,
          front
        ],
        chimney: at((chimney.minX + chimney.maxX) / 2, (chimney.minY + chimney.maxY) / 2, height + 1)
      };
    }
  },

  barracks: {
    material: 'earth',
    top: 1.6,
    draw: bounds => {
      const center = centerOf(bounds);
      const upper = shrink(bounds, 0.5);
      return {
        faces: [
          ...walls(bounds, 0.5),
          lid(bounds, 0.5, 'moss'),
          onLeft('door', bounds, center.x - 0.45, center.x + 0.45, 0, 0.42),
          ...walls(upper, 0.9, 0.5),
          ...spire(upper, 0.9, 0.55)
        ],
        flag: flagAt(center, 1.45)
      };
    }
  },

  castle: {
    material: 'stone',
    top: 4,
    draw: (bounds, height) => {
      const main = shrink(bounds, 0.45);
      const center = centerOf(bounds);
      const left = {
        minX: bounds.minX,
        maxX: bounds.minX + 1.1,
        minY: bounds.maxY - 1.1,
        maxY: bounds.maxY
      };
      const right = {
        minX: bounds.maxX - 1.1,
        maxX: bounds.maxX,
        minY: bounds.minY,
        maxY: bounds.minY + 1.1
      };
      const wall = height * 0.75;
      const tower = height + 0.2;
      const towerCenter = centerOf(right);
      return {
        faces: [
          ...walls(main, wall),
          onLeft('door', main, center.x - 0.3, center.x + 0.3, 0, 0.8),
          onLeft('window', main, center.x - 0.95, center.x - 0.65, 0.9, 1.4),
          onLeft('window', main, center.x + 0.65, center.x + 0.95, 0.9, 1.4),
          onRight('window', main, center.y - 0.8, center.y - 0.5, 0.9, 1.4),
          onRight('window', main, center.y + 0.5, center.y + 0.8, 0.9, 1.4),
          ...gable(main, wall, 1.1),
          ...walls(left, tower),
          onRight('window', left, left.minY + 0.4, left.maxY - 0.4, 1.4, 1.8),
          ...spire(left, tower, 1.2),
          ...walls(right, tower),
          onLeft('window', right, right.minX + 0.4, right.maxX - 0.4, 1.4, 1.8),
          ...spire(right, tower, 1.2)
        ],
        flag: flagAt(towerCenter, tower + 1.2),
        chimney: at(center.x - 0.6, center.y - 0.6, wall + 0.9)
      };
    }
  },

  shipyard: {
    material: 'wood',
    top: 1.3,
    draw: (bounds, height, parts) => ({
      faces: parts.flatMap(part => [...walls(part, height), ...gable(part, height, 0.5)])
    })
  },

  waterBase: {
    material: 'wood',
    top: 1.6,
    draw: bounds => {
      const hut = {
        minX: bounds.minX + 0.2,
        maxX: bounds.minX + 1.4,
        minY: bounds.minY + 0.2,
        maxY: bounds.minY + 1.4
      };
      return {
        faces: [
          ...walls(bounds, 0.25),
          lid(bounds, 0.25, 'deck'),
          ...walls(hut, 1, 0.25),
          onRight('window', hut, hut.minY + 0.4, hut.maxY - 0.4, 0.5, 0.8),
          ...gable(hut, 1, 0.55)
        ],
        flag: flagAt({
          x: bounds.maxX - 0.3,
          y: bounds.maxY - 0.3
        }, 0.25)
      };
    }
  }
};

export const materialOf = type => BUILDING_MODELS[type].material;

const scaffold = (bounds, height, progress) => {
  const builtHeight = height * progress;
  const posts = boxCorners(bounds).map(({ x, y }) =>
    face('scaffold', [at(x, y), at(x, y, height)])
  );

  return [
    ...walls(bounds, builtHeight),
    lid(bounds, builtHeight, 'bare'),
    ...posts,
    lid(bounds, height, 'scaffold')
  ];
};

export const buildingLook = (building, height, parts) => {
  if ((building.progress ?? 1) < 1) {
    return { faces: parts.flatMap(part => scaffold(part, height, building.progress)) };
  }
  return BUILDING_MODELS[building.type].draw(parts[0], height, parts);
};

export const buildingTop = (building, height) => {
  const progress = building.progress ?? 1;
  return progress < 1 ? height * progress : BUILDING_MODELS[building.type].top;
};
