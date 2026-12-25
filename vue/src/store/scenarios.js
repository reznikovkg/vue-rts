import { createInitialState } from './game/initialState'
import { createBuilding } from './game/buildings'
import { createUnit, getUnitRoleProfile } from './game/units'
import { MAP_RADIUS, TILE_SIZE } from './game/terrain'
import { ensureEconomyState, syncActiveResources } from './game/resources'
import { ensureFog } from './game/fog'
import { ensureNationsState } from './game/nations'
import { ensureSessionStats } from './game/stats'

const STORAGE_KEY = 'rts_custom_scenarios_v1'

const MIN_SIZE = 2
const MAX_SIZE = 12
const DEFAULT_SIZE = 6

const NODE_SUPPLY = { forest: 120, stone: 100, ore: 80, gold: 60 }
const NODE_RESOURCE = { forest: 'wood', stone: 'stone', ore: 'ore', gold: 'gold' }
const NODE_NAMES = {forest: 'Лес', stone: 'Каменная жила', ore: 'Рудная жила', gold: 'Золотая жила'}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export const cellToWorld = (col, row, size) => {
  const span = 56
  const step = size > 1 ? span / (size - 1) : 0
  return {
    col: Math.round(-span / 2 + col * step),
    row: Math.round(-span / 2 + row * step)
  }
}

const applyTerrain = (state, grid, size) => {
  const width = MAP_RADIUS * 2
  state.terrain.forEach((tile) => {
    const sectionCol = clamp(Math.floor(((tile.col + MAP_RADIUS) / width) * size), 0, size - 1)
    const sectionRow = clamp(Math.floor(((tile.row + MAP_RADIUS) / width) * size), 0, size - 1)
    tile.type = grid[sectionRow]?.[sectionCol] === 'water' ? 'water' : 'land'
  })
}

const buildUnit = (state, entry, size) => {
  const cell = cellToWorld(entry.col, entry.row, size)
  const role = getUnitRoleProfile(entry.role).role
  const unit = createUnit(
    state.nextUnitId++,
    entry.groupId || 1,
    cell.col * TILE_SIZE,
    cell.row * TILE_SIZE,
    role,
  )
  if (unit.worker) unit.workerState = 'seek'
  return unit
}

const buildBuilding = (state, entry, size) => {
  const cell = cellToWorld(entry.col, entry.row, size)
  const building = createBuilding(
    state.nextBuildingId++,
    entry.groupId || 0,
    entry.type || 'barracks',
    cell.col,
    cell.row
  )

  if (entry.isResource || NODE_SUPPLY[entry.type]) {
    const supply = NODE_SUPPLY[entry.type] || 100
    Object.assign(building, {
      isResourceNode: true,
      resourceType: NODE_RESOURCE[entry.type] || 'wood',
      supply,
      maxSupply: supply,
      resourceName: NODE_NAMES[entry.type] || building.name
    })
  }

  return building
}

export const buildScenarioState = (scenario) => {
  if (!scenario)
    return createInitialState('skirmish')

  const state = createInitialState('skirmish')
  const size = clamp(Math.round(scenario.size || DEFAULT_SIZE), MIN_SIZE, MAX_SIZE)
  const grid = scenario.grid || []

  applyTerrain(state, grid, size)

  state.nextUnitId = 1
  state.nextBuildingId = 1
  state.units = (scenario.units || []).map(entry => buildUnit(state, entry, size))
  state.buildings = (scenario.buildings || []).map(entry => buildBuilding(state, entry, size))

  state.scenario = scenario.name || 'custom'
  state.mapSize = size
  state.customScenario = true
  state.victory = {
    mode: 'destroy_all',
    goldTarget: 500,
    ...(scenario.victory || {})
  }
  const resourceGroups = new Set([1, 2])
  Object.keys(scenario.resources || {}).forEach((id) => {
    const groupId = Number(id)
    if (Number.isFinite(groupId)) resourceGroups.add(groupId)
  })

  state.startingResources = {}
  resourceGroups.forEach((groupId) => {
    state.startingResources[groupId] = { ...(scenario.resources?.[groupId] || {}) }
  })
  state.groupResources = {}
  resourceGroups.forEach((groupId) => {
    state.groupResources[groupId] = { ...state.startingResources[groupId] }
  })
  ensureEconomyState(state)
  syncActiveResources(state)
  ensureFog(state)
  ensureNationsState(state)
  ensureSessionStats(state)

  return state
}

export const listSavedScenarios = () => {
  if (typeof localStorage === 'undefined')
    return []

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export const saveScenario = (scenario) => {
  if (!scenario || typeof localStorage === 'undefined')
    return []

  const list = listSavedScenarios()
  const index = list.findIndex(item => item.name === scenario.name)
  if (index >= 0)
    list[index] = scenario
  else
    list.push(scenario)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  return list
}

export const deleteScenario = (name) => {
  if (typeof localStorage === 'undefined')
    return []
  
  const list = listSavedScenarios().filter(item => item.name !== name)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  return list
}