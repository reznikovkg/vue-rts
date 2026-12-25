import { computed, reactive } from 'vue'
import { UNIT_ROLES } from '@/store/game/units'
import { RESOURCE_TYPES } from '@/store/game/resources'
import { NATIONS } from '@/store/game/nations'

const DEFAULT_RESOURCES = () => ({ wood: 100, stone: 60, ore: 30, gold: 80 })

const createNationResources = (source = {}) =>
  Object.keys(NATIONS).reduce((result, id) => {
    result[id] = { ...DEFAULT_RESOURCES(), ...(source?.[id] || {}) }
    return result
  }, {})

export const RESOURCE_ICONS = {
  forest: RESOURCE_TYPES.wood.icon,
  stone: RESOURCE_TYPES.stone.icon,
  ore: RESOURCE_TYPES.ore.icon,
  gold: RESOURCE_TYPES.gold.icon,
  storage: '📦',
  market: '🏪',
  barracks: '🏰',
  outpost: '🗼'
}

export const UNIT_ICONS = {
  melee: '⚔️',
  ranged: '🏹',
  worker: '🧑‍🌾'
}

export const BUILDING_LABELS = {
  barracks: 'Казарма',
  outpost: 'Пост',
  storage: 'Склад',
  market: 'Рынок'
}

const state = reactive({
  size: 6,
  initialized: false,
  grid: [],
  tool: 'land',
  nationId: 1,
  buildingType: 'barracks',
  unitRole: 'melee',
  units: [],
  buildings: [],
  nextUnitId: 1,
  nextBuildingId: 1,
  resources: createNationResources(),
  victory: { mode: 'destroy_all', goldTarget: 500 },
  name: 'Новый сценарий'
})

const emptyGrid = (size) =>
  Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 'land'))

const ensureInitialized = () => {
  if (state.initialized)
    return

  state.grid = emptyGrid(state.size)
  state.initialized = true
}

export const cellToWorld = (col, row, size) => {
  const span = 56
  const step = size > 1 ? span / (size - 1) : 0
  return {
    col: Math.round(-span / 2 + col * step),
    row: Math.round(-span / 2 + row * step)
  }
}

export const useMapEditor = () => {
  ensureInitialized()

  const initGrid = (size) => {
    const nextSize = Math.max(2, Math.min(12, Math.round(Number(size) || 6)))
    state.size = nextSize
    state.grid = emptyGrid(nextSize)
    state.units = []
    state.buildings = []
    state.nextUnitId = 1
    state.nextBuildingId = 1
    state.initialized = true
  }

  const inBounds = (col, row) =>
    col >= 0 && row >= 0 && col < state.size && row < state.size

  const clearCell = (col, row) => {
    state.units = state.units.filter(u => !(u.col === col && u.row === row))
    state.buildings = state.buildings.filter(b => !(b.col === col && b.row === row))
  }

  const addUnit = (col, row, groupId, role) => {
    if (!inBounds(col, row))
      return

    clearCell(col, row)
    state.units.push({ id: state.nextUnitId++, col, row, groupId, role })
  }

  const addBuilding = (col, row, groupId, type, isResource) => {
    if (!inBounds(col, row))
      return

    clearCell(col, row)
    state.buildings.push({
      id: state.nextBuildingId++, col, row, groupId, type,
      isResource: Boolean(isResource)
    })
  }

  const paintAt = (col, row) => {
    if (!inBounds(col, row))
      return

    const { tool } = state

    if (tool === 'land' || tool === 'water') {
      state.grid[row][col] = tool
      return
    }

    if (tool === 'unit') {
      addUnit(col, row, state.nationId, state.unitRole)
      return
    }

    if (tool === 'building') {
      addBuilding(col, row, state.nationId, state.buildingType, false)
      return
    }

    if (tool.startsWith('resource-')) {
      addBuilding(col, row, 0, tool.replace('resource-', ''), true)
    }
  }

  const removeAt = (col, row) => inBounds(col, row) && clearCell(col, row)
  const clearAll = () => initGrid(state.size)

  const setResource = (side, type, value) => {
    if (!state.resources[side]) state.resources[side] = DEFAULT_RESOURCES()
    state.resources[side][type] = Math.max(0, Math.round(Number(value) || 0))
  }

  const serialize = () => ({
    name: state.name,
    size: state.size,
    grid: state.grid.map(row => row.slice()),
    units: state.units.map(u => ({ ...u })),
    buildings: state.buildings.map(b => ({ ...b })),
    resources: Object.keys(NATIONS).reduce((result, id) => {
      result[id] = { ...state.resources[id] }
      return result
    }, {}),
    victory: { ...state.victory }
  })

  const loadScenario = (scenario) => {
    if (!scenario)
      return

    const size = Math.max(2, Math.min(12, Math.round(scenario.size || 6)))

    state.size = size
    state.grid = scenario.grid?.length === size
      ? scenario.grid.map(row => row.slice())
      : Array.from({ length: size }, (_, row) =>
          Array.from({ length: size }, (_, col) =>
            scenario.grid?.[row]?.[col] || 'land'))
    state.units = (scenario.units || []).map(u => ({ ...u }))
    state.buildings = (scenario.buildings || []).map(b => ({ ...b }))

    const maxId = (arr) =>
      arr.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0)

    state.nextUnitId = 1 + maxId(state.units)
    state.nextBuildingId = 1 + maxId(state.buildings)
    state.resources = createNationResources(scenario.resources)
    state.victory = { mode: 'destroy_all', goldTarget: 500, ...(scenario.victory || {}) }
    state.name = scenario.name || 'Сценарий'
    state.initialized = true
  }

  const cells = computed(() => {
    const result = []
    const { size } = state

    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const terrain = state.grid[row]?.[col] || 'land'
        const unit = state.units.find(u => u.col === col && u.row === row)
        const building = state.buildings.find(b => b.col === col && b.row === row)

        let entity = null
        if (unit) {
          entity = {
            kind: 'unit',
            icon: UNIT_ICONS[unit.role] || '⚔️',
            label: UNIT_ROLES[unit.role]?.roleName || UNIT_ROLES.melee.roleName,
            groupId: unit.groupId
          }
        } else if (building) {
          entity = {
            kind: building.isResource ? 'resource' : 'building',
            icon: RESOURCE_ICONS[building.type] || '🏠',
            label: BUILDING_LABELS[building.type] || building.type,
            groupId: building.groupId
          }
        }
        
        result.push({ key: `${col}:${row}`, col, row, terrain, entity })
      }
    }
    return result
  })

  return {
    state,
    cells,
    initGrid,
    paintAt,
    removeAt,
    clearAll,
    setResource,
    serialize,
    loadScenario
  }
}