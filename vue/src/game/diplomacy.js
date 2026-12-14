import { isUnit, typeOf } from './entities.js'
import { ORDER_TYPES, removeOrder } from './events.js'
import { areAllied } from './groups.js'
import { remainingGroups } from './result.js'

const ALLIANCE_STRENGTH_RATIO = 0.75

export const councilMembers = (entities, groupId) => entities.filter((entity) =>
  entity.groupId === groupId && entity.hp > 0 && isUnit(entity))

export const findLeader = (members) => members.find((unit) => unit.type === 'fast') ??
  members.find((unit) => !typeOf(unit).ship) ?? members[0]

// здоровье учитывает здания и потери, атака добавляет вес боевым отрядам
export const clanStrength = (entities, groupId) => entities.reduce((strength, entity) => {
  if (entity.groupId !== groupId || !(entity.hp > 0)) return strength
  if (!isUnit(entity)) return strength + entity.hp / 4
  const stats = typeOf(entity)
  const { attack, attackSpeed } = stats[stats.combat] // сила по основной атаке
  return strength + entity.hp + attack * attackSpeed * 5
}, 0)

export const acceptsAlliance = (entities, relations, from, to) => {
  const proposerStrength = clanStrength(entities, from)
  const recipientStrength = clanStrength(entities, to)
  if (proposerStrength >= recipientStrength * ALLIANCE_STRENGTH_RATIO) return true

  return remainingGroups(entities).some((id) => {
    if (id === from || id === to) return false
    if (areAllied(relations, from, id) || areAllied(relations, to, id)) return false
    return clanStrength(entities, id) > recipientStrength
  })
}

export const cancelAlliedAttacks = (entities, events, relations) => {
  const byId = new Map(entities.map((entity) => [entity.id, entity]))
  const cancelled = events.filter((event) => {
    if (event.type !== ORDER_TYPES.ATTACK) return false

    const attacker = byId.get(event.unitId)
    const target = byId.get(event.targetId)
    return areAllied(relations, attacker?.groupId, target?.groupId)
  })

  const unitIds = cancelled
    .filter((event) => byId.get(event.unitId)?.activeEventId === event.id)
    .map((event) => event.unitId)

  return {
    events: cancelled.reduce((queue, event) => removeOrder(queue, event.id), events),
    unitIds,
  }
}
