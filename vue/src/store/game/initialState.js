import { TILE_SIZE, createTerrain } from './terrain'
import { createUnit } from './units'
import { createBuilding } from './buildings'

export function createInitialState(scenario = 'skirmish') {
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
  }

  const battleRows = [-3, 0, 3]

  state.buildings.push(createBuilding(state.nextBuildingId++, 1, 'barracks', -12, 1))
  state.buildings.push(createBuilding(state.nextBuildingId++, 2, 'barracks', 11, -2))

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

  return state
}
