import {
  canAttack, COMBAT_TYPES, isBuilding, isObstacle, isResource, isUnit, stepToTarget, typeOf,
} from './entities.js'
import { TERRAIN_TYPES } from './map.js'
import { advanceUnit, routeUnit } from './pathfinding.js'
import { canUseUnitTerrain } from './placement.js'

// ближняя атака: расстояние от края объекта, а не от его центра
const ATTACK_RANGE = 0.65

export const distanceToTarget = (unit, target) => {
  if (isBuilding(target)) {
    const half = typeOf(target).size / 2
    const dx = Math.max(0, Math.abs(unit.x - target.x) - half)
    const dy = Math.max(0, Math.abs(unit.y - target.y) - half)
    return Math.hypot(dx, dy)
  }

  return Math.max(0, Math.hypot(unit.x - target.x, unit.y - target.y) - typeOf(target).size / 2)
}

// цель на чужой местности (сирена в реке, оборотень на берегу) достать можно только у кромки:
// вокруг цели на расстоянии удара должна быть хоть одна точка, где атакующий может стоять
const canReach = (map, unit, enemy, contactDistance) => {
  const type = typeOf(unit)
  if ((typeOf(enemy).terrain ?? TERRAIN_TYPES.LAND) === type.terrain) return true
  const radius = typeOf(enemy).size / 2 + contactDistance - 0.05
  const angles = Array.from({ length: 16 }, (_, index) => (index * Math.PI) / 8)
  return angles.some((angle) => canUseUnitTerrain(map, [], type, {
    x: enemy.x + Math.cos(angle) * radius,
    y: enemy.y + Math.sin(angle) * radius,
  }))
}

// дистанция ближнего удара от центра персонажа до края цели
export const meleeReach = (unit) => ATTACK_RANGE + typeOf(unit).size / 2

// чем бить: вплотную - ближней атакой, иначе основной, а если она не годится - запасной;
// атака не годится, если не действует на цель или с дистанции удара цель не достать
const chooseAttack = (map, unit, enemy) => {
  const stats = typeOf(unit)
  const melee = { ...stats.melee, reach: meleeReach(unit) }
  const ranged = { ...stats.ranged, reach: stats.ranged.range + stats.size / 2, ranged: true }
  const usable = [melee, ranged].filter((attack) =>
    !attack.ignores?.includes(enemy.type) && (!map || canReach(map, unit, enemy, attack.reach)))
  const close = usable.includes(melee) && distanceToTarget(unit, enemy) <= melee.reach + 1e-6
  const main = stats.combat === COMBAT_TYPES.RANGED ? ranged : melee
  if (close) return melee
  return usable.includes(main) ? main : usable[0] ?? null
}

let nextShotId = 1

// снаряды в полете: долетел - урон, цель погибла раньше - выстрел пропал
const flyShots = (shots, byId, dt) => shots.filter((shot) => {
  const target = byId.get(shot.targetId)
  if (!target || target.hp <= 0) return false
  shot.time -= dt
  if (shot.time > 0) return true
  target.hp = Math.max(0, target.hp - shot.damage)
  return false
})

// шаг симуляции: движение и атака зависят от dt, а не от частоты кадров
export const advanceBattle = (entities, dt, map, gatheringIds, relations = []) => {
  const byId = new Map(entities.map((entity) => [entity.id, entity]))

  entities.filter((unit) => isUnit(unit)).forEach((unit) => {
    if (unit.hp <= 0) return
    unit.shots = flyShots(unit.shots ?? [], byId, dt)

    // свободное перемещение без приказа атаковать
    if (unit.attackTargetId === null) {
      if (gatheringIds?.has(unit.id)) return // маршрут добычи зависит от запаса и груза
      if (map) unit.remainingTime = advanceUnit(map, entities, unit, dt)
      else if (unit.target) Object.assign(unit, stepToTarget(unit, dt))
      return
    }

    const enemy = byId.get(unit.attackTargetId)
    const stats = typeOf(unit)
    const attack = canAttack(unit, enemy, relations) ? chooseAttack(map, unit, enemy) : null
    // цель погибла, стала союзником или до нее не дотянуться ни одной атакой - приказ снимается
    if (!attack) {
      unit.attackTargetId = null
      unit.attackCooldown = 0
      unit.target = null
      unit.path = []
      return
    }
    const contactDistance = attack.reach
    const distance = distanceToTarget(unit, enemy)

    if (distance > contactDistance) {
      // догоняем текущую позицию цели, в том числе движущейся
      const dx = enemy.x - unit.x
      const dy = enemy.y - unit.y
      const length = Math.hypot(dx, dy)
      const step = Math.min(stats.speed * dt, distance - contactDistance)

      if (map) {
        const moved = !unit.routeGoal || Math.hypot(unit.routeGoal.x - enemy.x, unit.routeGoal.y - enemy.y) > 0.5
        if ((moved || !unit.target) && !unit.repathDelay) {
          // для атаки достаточно любой свободной точки в радиусе удара
          routeUnit(map, entities.filter((entity) => isObstacle(entity)), unit, enemy, [],
            (point) => distanceToTarget(point, enemy) <= contactDistance + 1e-6)
          // у каждого своя добавка к паузе, чтобы бойцы не считали путь все в один кадр
          unit.repathDelay = 0.5 + (unit.id % 7) * 0.03
        }
        advanceUnit(map, entities, unit, Math.min(dt, (distance - contactDistance) / stats.speed))
      } else if (length > 0 && step > 0) {
        unit.x += (dx / length) * step
        unit.y += (dy / length) * step
      }

      // Если достигли дистанции удара в этом же кадре, сразу атакуем.
      if (distanceToTarget(unit, enemy) > contactDistance + 1e-6) {
        unit.attackCooldown = 0
        return
      }
    }

    unit.target = null
    unit.path = []
    // наносим фиксированный урон не чаще, чем attackSpeed ударов в секунду:
    // ближний удар - сразу, дальний - снарядом, урон придет, когда он долетит
    unit.attackCooldown -= dt
    if (unit.attackCooldown <= 0) {
      if (attack.ranged) {
        const time = distanceToTarget(unit, enemy) / attack.projectileSpeed
        unit.shots.push({ id: nextShotId++, targetId: enemy.id, damage: attack.attack, time, flight: time })
      } else {
        enemy.hp = Math.max(0, enemy.hp - attack.attack)
      }
      unit.attackCooldown += 1 / attack.attackSpeed
      if (enemy.hp === 0) {
        unit.attackTargetId = null
        unit.attackCooldown = 0
      }
    }
  })

  // удаляем уничтоженные объекты и выработанные ресурсы, отменяем приказы на исчезнувшие цели
  const alive = entities.filter((entity) => {
    if (isResource(entity)) return entity.amount > 0
    return entity.hp > 0
  })
  const aliveIds = new Set(alive.map((entity) => entity.id))
  alive.filter((unit) => isUnit(unit)).forEach((unit) => {
    if (unit.attackTargetId !== null && !aliveIds.has(unit.attackTargetId)) {
      unit.attackTargetId = null
      unit.attackCooldown = 0
    }
  })

  return alive
}
