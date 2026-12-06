import { distanceToTarget } from './combat.js'
import { isResource, isWorker, typeOf } from './entities.js'
import { advanceUnit, routeUnit } from './pathfinding.js'

const EPS = 1e-9
const inReach = (unit, target, point = unit) => distanceToTarget(point, target) <= typeOf(unit).size / 2 + 0.85

export const stopWorkMovement = (unit) => {
  unit.target = null
  unit.path = []
  unit.routeGoal = null
  unit.repathDelay = 0
  unit.workTargetId = null
}

// Возвращает время, оставшееся после подхода к объекту. Без пути не добываем.
export const approach = (map, entities, unit, target, dt) => {
  if (inReach(unit, target)) {
    stopWorkMovement(unit)
    return dt
  }
  if (!map) return 0
  if (unit.workTargetId !== target.id) stopWorkMovement(unit)
  if (!unit.target) {
    unit.repathDelay = Math.max(0, unit.repathDelay - dt)
    if (unit.repathDelay > 0) return 0
    routeUnit(map, entities, unit, target, [], point => inReach(unit, target, point))
    unit.workTargetId = target.id
  }
  const left = advanceUnit(map, entities, unit, dt)
  if (!inReach(unit, target)) return 0
  stopWorkMovement(unit)
  return left
}

// Один приказ сбора: до заполнения груза или исчерпания месторождения.
// Прогресс хранится в событии, а груз — в объекте карты; таймеров вне стора нет.
export const advanceGathering = (map, entities, unit, event, dt) => {
  const source = entities.find(e => e.id === event.targetId && isResource(e) && e.remaining > 0)
  if (!isWorker(unit) || !source) return true
  const { capacity, gatherRate } = typeOf(unit)
  if (unit.cargo.amount >= capacity || (unit.cargo.amount && unit.cargo.type !== source.type)) return true
  const time = approach(map, entities, unit, source, dt)
  if (time <= 0) return false
  const progress = (event.gatherProgress ?? 0) + time * gatherRate
  const amount = Math.min(Math.floor(progress + EPS), capacity - unit.cargo.amount, source.remaining)
  event.gatherProgress = Math.max(0, progress - amount)
  if (amount > 0) {
    unit.cargo = { type: source.type, amount: unit.cargo.amount + amount }
    source.remaining -= amount
  }
  return unit.cargo.amount >= capacity || source.remaining === 0
}
