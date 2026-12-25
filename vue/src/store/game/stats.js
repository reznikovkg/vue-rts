// Статистика сеанса по каждой нации: ресурсы, потери персонажей и зданий.
export const ensureSessionStats = (state) => {
  if (!state.sessionStats) {
    state.sessionStats = {
      groups: {},
      prev: null,
      startedAt: Date.now(),
    }
  }

  const stats = state.sessionStats
  if (!stats.groups) stats.groups = {}
  if (!('prev' in stats)) stats.prev = null
  return stats
}

const ensureGroup = (stats, groupId) => {
  const id = Number(groupId) || 0
  if (!stats.groups[id]) {
    stats.groups[id] = { gathered: 0, unitsLost: 0, buildingsLost: 0 }
  }
  return stats.groups[id]
}

const sumPile = (pile) =>
  Object.values(pile || {}).reduce(
    (sum, value) => sum + Number(value || 0),
    0,
  )

const resourcesByGroup = (state) => {
  const totals = {}
  const groups = state.groupResources

  if (groups && typeof groups === 'object') {
    Object.entries(groups).forEach(([groupId, pile]) => {
      totals[groupId] = sumPile(pile)
    })
  }

  if (Object.keys(totals).length === 0 && state.resources) {
    totals[state.activeGroup || 1] = sumPile(state.resources)
  }

  return totals
}

export const totalResources = (state, groupId = state.activeGroup || 1) => {
  const groups = resourcesByGroup(state)
  return groups[groupId] ?? groups[String(groupId)] ?? 0
}

export const snapshotSession = (state) => {
  const stats = ensureSessionStats(state)

  const units = new Map()
  ;(state.units || []).forEach(unit => units.set(unit.id, unit.groupId))

  const buildings = new Map()
  ;(state.buildings || []).forEach((building) => {
    if (!building.isResourceNode) buildings.set(building.id, building.groupId)
  })

  const resources = resourcesByGroup(state)
  const previous = stats.prev

  if (previous) {
    const previousResources = previous.resources
    const activeGroup = String(state.activeGroup || 1)

    Object.entries(resources).forEach(([groupId, total]) => {
      let prevTotal = 0

      if (typeof previousResources === 'number') {
        prevTotal = groupId === activeGroup ? previousResources : 0
      } else if (previousResources && typeof previousResources === 'object') {
        prevTotal = Number(previousResources[groupId] || 0)
      }

      const delta = total - prevTotal
      if (delta > 0) {
        ensureGroup(stats, groupId).gathered += delta
      }
    })

    Object.entries(previous.units || {}).forEach(([id, groupId]) => {
      if (!units.has(Number(id))) ensureGroup(stats, groupId).unitsLost += 1
    })

    Object.entries(previous.buildings || {}).forEach(([id, groupId]) => {
      if (!buildings.has(Number(id))) {
        ensureGroup(stats, groupId).buildingsLost += 1
      }
    })
  }

  units.forEach(groupId => ensureGroup(stats, groupId))
  buildings.forEach(groupId => ensureGroup(stats, groupId))
  Object.keys(resources).forEach(groupId => ensureGroup(stats, groupId))

  stats.prev = {
    units: Object.fromEntries(units),
    buildings: Object.fromEntries(buildings),
    resources,
  }

  return stats
}

export const resetSessionStats = (state) => {
  state.sessionStats = null
  return snapshotSession(state)
}

export const statsRows = (state) => {
  const stats = ensureSessionStats(state)
  return Object.entries(stats.groups)
    .map(([groupId, values]) => ({
      groupId: Number(groupId),
      gathered: Math.round(values.gathered || 0),
      unitsLost: values.unitsLost || 0,
      buildingsLost: values.buildingsLost || 0,
    }))
    .sort((first, second) => first.groupId - second.groupId)
}
