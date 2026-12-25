import { DIRECTIONS } from './direction.js';

const poses = Object.fromEntries(DIRECTIONS.map((direction, index) => {
  const angle = index * 45;
  const facingLeft = angle >= 90 && angle <= 225;
  return [direction, {
    heading: `rotate(${angle})`,
    deck: `scale(1 .5) rotate(${angle + 45})`,
    portrait: facingLeft ? 'scale(-1 1)' : 'scale(1 1)'
  }];
}));

export const unitPose = direction => poses[direction] ?? poses.south;

export const figureScale = type => type.ship ? type.size * Math.SQRT2 / 40 : 1 / 32;
