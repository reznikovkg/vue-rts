// Один кадр: берём состояние карты и текущие события, применяем приказы и
// возвращаем новое состояние. Компоненты ничего не рассчитывают сами.
import { advanceBattle } from './combat.js'
import { canAttack, isBuilding, isBuilt, isGatherer, isResource, isUnit, stepToTarget, typeOf } from './entities.js'
import { ORDER_TYPES, removeOrder } from './events.js'
import { advanceGathering } from './gathering.js'
import { advanceUnit, routeUnit } from './pathfinding.js'

export const advanceFrame = (entities, events, dt, map, relations = []) => {
  let nextEntities = entities.map((entity) => ({ ...entity }))
  let nextEvents = events.map((event) => ({ ...event }))
  const deliveries = []
  const byId = new Map(nextEntities.map((entity) => [entity.id, entity]))
  const firstOrder = (unit) => nextEvents.find((event) => event.unitId === unit.id)
  const finish = (event) => (nextEvents = removeOrder(nextEvents, event.id))

  // стройка идет сама: за buildTime секунд progress доходит от 0 до 1
  nextEntities.filter((entity) => isBuilding(entity) && !isBuilt(entity)).forEach((building) => {
    building.progress = Math.min(1, building.progress + dt / typeOf(building).buildTime)
  })

  // Устанавливаем актуальный приказ. Недействительные цели пропускаем,
  // чтобы они не блокировали следующие события в очереди.
  const activate = (unit) => {
    let event = firstOrder(unit)
    while (event?.type === ORDER_TYPES.ATTACK && !canAttack(unit, byId.get(event.targetId), relations)) {
      finish(event)
      event = firstOrder(unit)
    }

    if (event?.type === ORDER_TYPES.MOVE) {
      if (map) {
        if (unit.activeEventId !== event.id) routeUnit(map, nextEntities, unit, event.target, event.groupIds)
      } else unit.target = { ...event.target }
      unit.attackTargetId = null
      unit.attackCooldown = 0
    } else if (event?.type === ORDER_TYPES.ATTACK) {
      if (unit.activeEventId !== event.id) {
        unit.target = null
        unit.path = []
        unit.routeGoal = null
        unit.repathDelay = 0
      }
      if (unit.attackTargetId !== event.targetId) unit.attackCooldown = 0
      unit.attackTargetId = event.targetId
    } else if (event?.type === ORDER_TYPES.GATHER) {
      if (unit.activeEventId !== event.id) {
        unit.target = null
        unit.path = []
        unit.gatherDestinationId = null
      }
      unit.attackTargetId = null
      unit.attackCooldown = 0
    } else {
      unit.target = null
      unit.path = []
      unit.attackTargetId = null
      unit.attackCooldown = 0
    }
    unit.activeEventId = event?.id ?? null
    return event
  }

  const moveDistances = new Map()
  const gatheringIds = new Set()
  nextEntities.filter((unit) => isUnit(unit)).forEach((unit) => {
    const event = activate(unit)
    if (event?.type === ORDER_TYPES.MOVE) {
      moveDistances.set(unit.id, Math.hypot(unit.x - event.target.x, unit.y - event.target.y))
    }
    if (event?.type === ORDER_TYPES.GATHER) gatheringIds.add(unit.id)
  })

  // Движение и бой рассчитываются в одной симуляции, а не в SVG-компонентах.
  nextEntities = advanceBattle(nextEntities, dt, map, gatheringIds, relations)
  const aliveIds = new Set(nextEntities.map((entity) => entity.id))
  nextEvents = nextEvents.filter((event) => aliveIds.has(event.unitId))

  nextEntities.filter((unit) => isUnit(unit)).forEach((unit) => {
    const event = firstOrder(unit)
    if (!event) return

    if (event.type === ORDER_TYPES.GATHER) {
      if (isGatherer(unit)) {
        const target = byId.get(event.targetId)
        const resource = target && isResource(target) ? target : null
        const finished = advanceGathering({
          map,
          entities: nextEntities,
          worker: unit,
          order: event,
          resource,
          dt,
          deliveries,
        })
        if (!finished) return
      }
      finish(event)
      activate(unit)
      return
    }

    if (event.type === ORDER_TYPES.ATTACK) {
      // Атака завершается, когда цель погибла, перестала быть доступна или до нее не дотянуться.
      if (!canAttack(unit, byId.get(event.targetId), relations) || unit.attackTargetId === null) {
        finish(event)
        activate(unit)
      }
      return
    }

    if (unit.target) return // точка ещё не достигнута
    finish(event)

    // Если в одном кадре дошли до точки, используем оставшееся время
    // для следующего участка: между точками маршрута нет остановки.
    let remaining = map ? unit.remainingTime : Math.max(0, dt - moveDistances.get(unit.id) / typeOf(unit).speed)
    let next = activate(unit)
    while (next?.type === ORDER_TYPES.MOVE && remaining > 0) {
      const distance = Math.hypot(next.target.x - unit.x, next.target.y - unit.y)
      if (map) remaining = advanceUnit(map, nextEntities, unit, remaining)
      else Object.assign(unit, stepToTarget(unit, remaining))
      if (unit.target) break
      if (!map) remaining = Math.max(0, remaining - distance / typeOf(unit).speed)
      finish(next)
      next = activate(unit)
    }
  })

  nextEntities.filter((unit) => isUnit(unit)).forEach((unit) => delete unit.remainingTime)

  return { entities: nextEntities.filter((entity) => !isResource(entity) || entity.amount > 0), events: nextEvents, deliveries }
}
