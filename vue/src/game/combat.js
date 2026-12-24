import { canAttack, isBuilding, isUnit, stepToTarget, typeOf } from './entities.js';
import { advanceUnit, routeUnit } from './pathfinding.js';
import { directionOf } from './direction.js';

export const attackRangeOf = unit => typeOf(unit).attackRange ?? 0.65;

export const distanceToTarget = (unit, target) => {
  if (isBuilding(target)) {
    const half = typeOf(target).size / 2;
    const dx = Math.max(0, Math.abs(unit.x - target.x) - half);
    const dy = Math.max(0, Math.abs(unit.y - target.y) - half);
    return Math.hypot(dx, dy);
  }
  return Math.max(0, Math.hypot(unit.x - target.x, unit.y - target.y) - typeOf(target).size / 2);
};

const moveFreely = (map, entities, unit, dt) => {
  if (map) {
    unit.remainingTime = advanceUnit(map, entities, unit, dt);
  } else if (unit.target) {
    Object.assign(unit, stepToTarget(unit, dt));
  }
};

const chaseOnMap = (map, entities, unit, enemy, dt, contactDistance, distance) => {
  const moved = !unit.routeGoal
    || Math.hypot(unit.routeGoal.x - enemy.x, unit.routeGoal.y - enemy.y) > 0.5;
  if ((moved || !unit.target) && !unit.repathDelay) {
    const reached = point => distanceToTarget(point, enemy) <= contactDistance + 1e-6;
    const obstacles = entities.filter(entity => entity.hp > 0);
    routeUnit(map, obstacles, unit, enemy, [], reached);

    unit.repathDelay = 0.5 + unit.id % 7 * 0.03;
  }
  const moveTime = Math.min(dt, (distance - contactDistance) / typeOf(unit).speed);
  advanceUnit(map, entities, unit, moveTime);
};

const chaseDirectly = (unit, enemy, dt, contactDistance, distance) => {
  const dx = enemy.x - unit.x;
  const dy = enemy.y - unit.y;
  const length = Math.hypot(dx, dy);
  const step = Math.min(typeOf(unit).speed * dt, distance - contactDistance);
  if (!(length > 0 && step > 0)) {
    return;
  }
  unit.direction = directionOf(dx, dy, unit.direction);
  unit.x += dx / length * step;
  unit.y += dy / length * step;
};

export const resetAttack = unit => {
  unit.attackTargetId = null;
  unit.attackCooldown = 0;
};

const strike = (unit, enemy, dt, onKill) => {
  unit.direction = directionOf(enemy.x - unit.x, enemy.y - unit.y, unit.direction);
  unit.target = null;
  unit.path = [];
  unit.attackCooldown -= dt;
  if (unit.attackCooldown > 0) {
    return;
  }
  const stats = typeOf(unit);
  enemy.hp = Math.max(0, enemy.hp - stats.attack);
  unit.attackCooldown += 1 / stats.attackSpeed;
  if (enemy.hp === 0) {
    onKill({ groupId: unit.groupId, targetId: enemy.id, kind: enemy.kind });
    resetAttack(unit);
  }
};

const advanceAttack = (map, entities, unit, enemy, dt, onKill) => {
  const contactDistance = attackRangeOf(unit) + typeOf(unit).size / 2;
  const distance = distanceToTarget(unit, enemy);
  if (distance > contactDistance) {
    if (map) {
      chaseOnMap(map, entities, unit, enemy, dt, contactDistance, distance);
    } else {
      chaseDirectly(unit, enemy, dt, contactDistance, distance);
    }
    if (distanceToTarget(unit, enemy) > contactDistance + 1e-6) {
      unit.attackCooldown = 0;
      return;
    }
  }
  strike(unit, enemy, dt, onKill);
};

export const advanceBattle = (
  entities, dt, map, relations, onKill = () => {}, workingIds = new Set()
) => {
  const byId = new Map(entities.map(entity => [entity.id, entity]));
  for (const unit of entities) {
    if (!isUnit(unit) || unit.hp <= 0 || workingIds.has(unit.id)) {
      continue;
    }
    if (unit.attackTargetId === null) {
      moveFreely(map, entities, unit, dt);
      continue;
    }
    const enemy = byId.get(unit.attackTargetId);
    if (!canAttack(unit, enemy, relations)) {
      resetAttack(unit);
      continue;
    }
    advanceAttack(map, entities, unit, enemy, dt, onKill);
  }

  const alive = entities.filter(entity => entity.hp > 0);
  const aliveIds = new Set(alive.map(entity => entity.id));
  alive.filter(isUnit).forEach(unit => {
    if (unit.attackTargetId !== null && !aliveIds.has(unit.attackTargetId)) {
      resetAttack(unit);
    }
  });
  return alive;
};
