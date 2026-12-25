import { TILE_SIZE, createTerrain } from './terrain'
import { createUnit } from './units'
import { createBuilding } from './buildings'

export const createInitialState = (scenario = 'skirmish') => {
  const state = {
    terrain: createTerrain(),
    buildings: [],
    units: [],
    selectedUnitIds: [],
    selectedBuildingId: null,
    targetPosition: null,
    activeGroup: 1,
    buildMode: null,
    isPaused: false,
    scenario,
    result: null,
    nextUnitId: 1,
    nextBuildingId: 1,
    economy: null,
    fog: null,
    nations: null,
    sessionStats: null,
    victory: { mode: 'destroy_all', goldTarget: 500 },
    customScenario: false,
    startingResources: null,
    mapSize: null,
    resources: null,
    revision: 0,
  }

  if (scenario === 'crossfire') {
    state.buildings.push(createBuilding(state.nextBuildingId++, 1, 'barracks', -8, 0))
    state.buildings.push(createBuilding(state.nextBuildingId++, 2, 'barracks', 8, 0))
    state.buildings.push(createBuilding(state.nextBuildingId++, 3, 'barracks', 0, 12))
    state.units.push(createUnit(state.nextUnitId++, 1, -8 * TILE_SIZE, -5 * TILE_SIZE))
    state.units.push(createUnit(state.nextUnitId++, 1, -7 * TILE_SIZE, -5 * TILE_SIZE))
    state.units.push(createUnit(state.nextUnitId++, 2, 8 * TILE_SIZE, 5 * TILE_SIZE))
    state.units.push(createUnit(state.nextUnitId++, 2, 7 * TILE_SIZE, 5 * TILE_SIZE))
    state.units.push(createUnit(state.nextUnitId++, 3, -2 * TILE_SIZE, 12 * TILE_SIZE))
    state.units.push(createUnit(state.nextUnitId++, 3, 2 * TILE_SIZE, 13 * TILE_SIZE))
    return state
  }

  const battleRows = [-3, 0, 3]

  state.buildings.push(createBuilding(state.nextBuildingId++, 1, 'barracks', -12, 1))
  state.buildings.push(createBuilding(state.nextBuildingId++, 2, 'barracks', 11, -2))
  state.buildings.push(createBuilding(state.nextBuildingId++, 3, 'barracks', 0, 14))

  battleRows.forEach((row) => {
    state.units.push(createUnit(
      state.nextUnitId++,
      1,
      -6 * TILE_SIZE,
      row * TILE_SIZE,
    ))
    state.units.push(createUnit(
      state.nextUnitId++,
      2,
      6 * TILE_SIZE,
      row * TILE_SIZE,
    ))
  })

  state.units.push(createUnit(state.nextUnitId++, 3, -3 * TILE_SIZE, 11 * TILE_SIZE))
  state.units.push(createUnit(state.nextUnitId++, 3, 0, 11 * TILE_SIZE))
  state.units.push(createUnit(state.nextUnitId++, 3, 2 * TILE_SIZE, 11 * TILE_SIZE))

  return state
}

export const replaceGameState = (state, nextState) => {
  const revision = (state.revision || 0) + 1

  Object.keys(state).forEach((key) => {
    if (!(key in nextState)) delete state[key]
  })

  Object.assign(state, nextState)
  state.revision = revision
  return state
}
