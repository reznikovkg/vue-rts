export const VICTORY_MODES = {
  destroy_all: {
    value: 'destroy_all',
    name: 'Уничтожить всех персонажей и здания'
  },
  eliminate_units: {
    value: 'eliminate_units',
    name: 'Уничтожить всех персонажей'
  },
  economy_gold: {
    value: 'economy_gold',
    name: 'Достичь заданного золота'
  }
}

const collectGroups = (...collections) => {
  const groups = new Set()
  collections.forEach((items) => {
    ;(items || []).forEach((item) => {
      if (item.groupId !== 0)
        groups.add(item.groupId)
    })
  })
  return [...groups]
}

const groupsWithUnits = (state) => collectGroups(state.units)

const groupsWithEntities = (state) => collectGroups(state.units, state.buildings)

const GROUP_COLLECTORS = {
  eliminate_units: groupsWithUnits,
  destroy_all: groupsWithEntities
}

const economyWinner = (state) => {
  const target = Number(state.victory?.goldTarget) || 500
  const perGroup = state.groupResources

  if (perGroup && typeof perGroup === 'object') {
    const winner = Object.keys(perGroup).find(
      groupId => Number(perGroup[groupId]?.gold || 0) >= target
    )

    if (winner !== undefined)
      return Number(winner)
  }

  const gold = Number(state.resources?.gold || 0)

  if (gold >= target)
    return state.activeGroup || 1

  return null
}

export const checkVictory = (state) => {
  const mode = state.victory?.mode || 'destroy_all'

  if (mode === 'economy_gold') {
    const winner = economyWinner(state)
    return winner === null ? null : { winner, mode }
  }

  const collect = GROUP_COLLECTORS[mode] || groupsWithEntities
  const groups = collect(state)

  if (groups.length <= 1) {
    return { winner: groups[0] ?? null, mode }
  }

  return null
}