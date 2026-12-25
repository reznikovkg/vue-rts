export const NATIONS = {
  1: { id: 1, name: 'Синяя империя', color: '#4f7cff' },
  2: { id: 2, name: 'Красный легион', color: '#ff5b54' },
  3: { id: 3, name: 'Золотой союз', color: '#f2c94c' }
}

export const RELATION = {
  WAR: 'war',
  ALLY: 'ally',
  NEUTRAL: 'neutral'
}

export const RELATION_LABELS = {
  war: 'Война',
  ally: 'Союз',
  neutral: 'Нейтралитет'
}

const pairKey = (first, second) =>
  [first, second].sort((a, b) => a - b).join(':')

export const nationName = (groupId) => {
  if (!groupId)
    return ''
  return NATIONS[groupId]?.name || `Нация ${groupId}`
}

export const nationIds = () =>
  Object.keys(NATIONS).map(Number)

export const ensureNationsState = (state) => {
  if (!state.nations) {
    state.nations = {
      relations: {},
      pendingAlliance: [],
      messages: [],
      nextRequestId: 1
    }
  }

  const nations = state.nations
  if (!nations.relations) nations.relations = {}
  if (!Array.isArray(nations.pendingAlliance)) nations.pendingAlliance = []
  if (!Array.isArray(nations.messages)) nations.messages = []
  if (!nations.nextRequestId) nations.nextRequestId = 1

  const ids = nationIds()
  ids.forEach((first) => {
    ids.forEach((second) => {
      if (second <= first)
        return
      const key = pairKey(first, second)
      if (!nations.relations[key]) nations.relations[key] = RELATION.WAR
    })
  })

  return nations
}

export const getRelation = (state, first, second) => {
  if (first === second)
    return RELATION.ALLY
  const nations = ensureNationsState(state)
  return nations.relations[pairKey(first, second)] || RELATION.WAR
}

export const areAllied = (state, first, second) =>
  getRelation(state, first, second) === RELATION.ALLY

export const areAtWar = (state, first, second) =>
  getRelation(state, first, second) === RELATION.WAR

const findCommandTarget = (state, command) => {
  const collection = command.targetType === 'building'
    ? state.buildings
    : state.units
  return (collection || []).find(entity => entity.id === command.targetId)
}

const cancelAttacksOnAllies = (state) => {
  const attacksAlly = (unit, command) => {
    if (!command || command.type !== 'attack')
      return false
    const target = findCommandTarget(state, command)
    return Boolean(target) && areAllied(state, unit.groupId, target.groupId)
  }

  ;(state.units || []).forEach((unit) => {
    if (Array.isArray(unit.commandQueue)) {
      unit.commandQueue = unit.commandQueue.filter(
        command => !attacksAlly(unit, command)
      )
    }

    if (attacksAlly(unit, unit.activeCommand)) {
      unit.activeCommand = null
      unit.target = null
      unit.path = []
      if ((state.selectedUnitIds || []).includes(unit.id))
        state.targetPosition = null
    }
  })
}

export const setRelation = (state, first, second, relation) => {
  if (first === second)
    return
  const nations = ensureNationsState(state)
  nations.relations[pairKey(first, second)] = relation
  if (relation === RELATION.ALLY)
    cancelAttacksOnAllies(state)
}

export const declareWar = (state, first, second) => {
  setRelation(state, first, second, RELATION.WAR)
  ensureNationsState(state).messages.push(
    `${nationName(first)} объявила войну ${nationName(second)}`
  )
}

export const requestAlliance = (state, from, to) => {
  if (from === to)
    return null
  const nations = ensureNationsState(state)
  if (getRelation(state, from, to) === RELATION.ALLY)
    return null
  if (nations.pendingAlliance.some(
    request => request.from === from && request.to === to
  )) {
    return null
  }

  const request = {
    id: nations.nextRequestId++,
    from,
    to,
    createdAt: Date.now()
  }
  nations.pendingAlliance.push(request)
  nations.messages.push(
    `${nationName(from)} предложила союз ${nationName(to)}`
  )
  return request
}

export const acceptAlliance = (state, from, to) => {
  setRelation(state, from, to, RELATION.ALLY)
  ensureNationsState(state).messages.push(
    `${nationName(to)} согласилась на союз с ${nationName(from)}`
  )
}

export const refuseAlliance = (state, from, to, reason = '') => {
  ensureNationsState(state).messages.push(
    `${nationName(to)} отклонила союз с ${nationName(from)}` +
    (reason ? ` (${reason})` : '')
  )
}

export const resolveAllianceRequest = (state, request, accepted, reason = '') => {
  const nations = ensureNationsState(state)
  nations.pendingAlliance = nations.pendingAlliance.filter(
    item => item.id !== request.id
  )
  if (accepted)
    acceptAlliance(state, request.from, request.to)
  else
    refuseAlliance(state, request.from, request.to, reason)
}

export const otherNations = (groupId) =>
  nationIds()
    .filter(id => id !== groupId)
    .map(id => NATIONS[id])

export const warsOf = (state, groupId) =>
  nationIds().filter(
    id => id !== groupId && areAtWar(state, groupId, id)
  )

export const nationStrength = (state, groupId) => {
  const unitPower = (state.units || [])
    .filter(unit => unit.groupId === groupId)
    .reduce((sum, unit) => sum + (unit.health || 0) + (unit.attackPower || 0) * 8, 0)

  const buildingPower = (state.buildings || [])
    .filter(building => building.groupId === groupId && !building.isResourceNode)
    .reduce((sum, building) => sum + (building.health || 0) * 0.5, 0)

  const gold = Number(
    state.groupResources?.[groupId]?.gold ??
    (groupId === (state.activeGroup || 1) ? state.resources?.gold : 0) ??
    0
  )

  return unitPower + buildingPower + gold
}