import { checkVictory } from './victory'

export const remainingGroups = (state) => {
  const aliveGroups = new Set()

  state.units.forEach(unit => aliveGroups.add(unit.groupId))
  state.buildings.forEach(building => aliveGroups.add(building.groupId))

  return [...aliveGroups]
}

export const finishIfGameOver = (state) => {
  if (state.result)
    return

  const result = checkVictory(state)

  if (result)
    state.result = result
}