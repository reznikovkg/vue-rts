import { DIRECTIONS } from './direction.js';
import { boxFaces, toPoints } from './visuals.js';

export const unitLook = (unit, size) => {
  const half = size / 2;
  const height = size * 0.8;
  const box = {
    minX: unit.x - half,
    maxX: unit.x + half,
    minY: unit.y - half,
    maxY: unit.y + half
  };
  const angle = Math.max(0, DIRECTIONS.indexOf(unit.direction ?? 'south')) * Math.PI / 4;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const top = {
    x: unit.x - height,
    y: unit.y - height
  };
  const at = (forward, side) => ({
    x: top.x + size * (dx * forward - dy * side),
    y: top.y + size * (dy * forward + dx * side)
  });
  // Светлая стрелка на крыше показывает перед; задняя часть отмечена темной полосой.
  const arrow = toPoints([at(.43, 0), at(.05, -.22), at(.05, -.08), at(-.30, -.08), at(-.30, .08),
    at(.05, .08), at(.05, .22)]);
  const back = toPoints([at(-.43, -.16), at(-.36, -.16), at(-.36, .16), at(-.43, .16)]);
  const wallShade = projection => projection > .25 ? 'front' : projection < -.25 ? 'back' : 'side';
  return {
    ...boxFaces(box, height),
    arrow,
    back,
    leftSide: wallShade(dy),
    rightSide: wallShade(dx)
  };
};
