import { canAttack, isUnit, typeOf } from './entities.js'
import { removeOrder, ORDER_TYPES } from './events.js'
import { areEnemies, relationKey, RELATIONS } from './relations.js'

// Сила измеряется текущим здоровьем и боевой мощью, а не числом сущностей.
export const nationStrength = (entities, groupId) => entities.reduce((sum,e) => {
  if(e.groupId !== groupId || e.hp <= 0) return sum
  const type = typeOf(e)
  return sum + e.hp + (isUnit(e) ? (type.attack ?? 0)*(type.attackSpeed ?? 0) : 0)
},0)

export const decideAlliance = (entities, groups, relations, requester, recipient) => {
  const strength = nationStrength(entities,recipient)
  // Более сильный общий/иной враг получателя имеет приоритет над отказом.
  if(groups.some(g => g.id !== requester && areEnemies(relations,recipient,g.id) && nationStrength(entities,g.id)>strength)) return true
  return strength <= nationStrength(entities,requester)
}

export const changeRelation = (state, requester, recipient, relation) => {
  if(requester === recipient || ![RELATIONS.ALLY, RELATIONS.ENEMY].includes(relation) ||
    ![requester,recipient].every(id => state.groups.some(g => g.id === id))) return false
  if(relation === RELATIONS.ALLY && !decideAlliance(state.entities,state.groups,state.relations,requester,recipient)) return false
  state.relations = { ...state.relations, [relationKey(requester,recipient)]: relation }
  // Союз прекращает старые приказы атаки сразу, включая очереди Shift.
  const byId = new Map(state.entities.map(e => [e.id,e]))
  const cancelled = state.events.filter(e => e.type === ORDER_TYPES.ATTACK && !canAttack(byId.get(e.unitId),byId.get(e.targetId),state.relations))
  cancelled.forEach(e => { state.events = removeOrder(state.events,e.id) })
  state.entities.filter(isUnit).forEach(unit => {
    if(unit.attackTargetId != null && !canAttack(unit,byId.get(unit.attackTargetId),state.relations)) {
      unit.attackTargetId = null; unit.attackCooldown = 0; unit.target = null; unit.path = []; unit.routeGoal = null; unit.repathDelay = 0; unit.activeEventId = null
    }
  })
  return true
}
