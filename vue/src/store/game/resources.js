import { TILE_SIZE, buildingCoversCell, tileAt } from './terrain'
import { BUILDING_TYPES, createBuilding } from './buildings'
import {
  getBuildingCollisionRadius,
  getBuildingScreenRect,
  getUnitScreenRect,
  positionIntersectsBuilding,
  screenRectsOverlap,
} from './buildingCollision'
import { resetSessionStats } from './stats'

export const RESOURCE_TYPES = {
  wood: { name: 'Дерево', icon: '🌲' },
  stone: { name: 'Камень', icon: '⛰️' },
  ore: { name: 'Руда', icon: '⛏️' },
  gold: { name: 'Золото', icon: '💰' },
}

export const RESOURCE_NODE_DEFS = {
  forest: { resource: 'wood', name: 'Лес', size: 2, supply: 120 },
  stone: { resource: 'stone', name: 'Каменная жила', size: 2, supply: 100 },
  ore: { resource: 'ore', name: 'Рудная жила', size: 2, supply: 80 },
  gold: { resource: 'gold', name: 'Золотая жила', size: 2, supply: 60 },
}

export const BASE_RESOURCES = { wood: 120, stone: 80, ore: 40, gold: 60 }
export const MARKET_COMMISSION = 0.1
export const STORAGE_CAPACITY = 100
export const RESOURCE_KEYS = Object.keys(RESOURCE_TYPES)
const RESOURCE_EPSILON = 1e-6

const snapResourceAmount = (value) => {
  const nearest = Math.round(value)
  return Math.abs(value - nearest) <= RESOURCE_EPSILON ? nearest : value
}

export const createStorageRecord = (value = 0) => {
  return RESOURCE_KEYS.reduce((record, key) => {
    record[key] = value
    return record
  }, {})
}

export const ensureStorage = (building) => {
  if (!building || building.type !== 'storage') return building
  if (!building.stored || typeof building.stored !== 'object') {
    const stored = createStorageRecord(0)
    if (typeof building.stored === 'number' && building.stored > 0) {
      stored.wood = building.stored
    }
    building.stored = stored
  }
  RESOURCE_KEYS.forEach((key) => {
    if (typeof building.stored[key] !== 'number') building.stored[key] = 0
  })
  if (typeof building.capacity !== 'number') building.capacity = STORAGE_CAPACITY
  return building
}

export const storageFreeSpace = (building, type) => {
  ensureStorage(building)
  return Math.max(0, building.capacity - (building.stored[type] || 0))
}

export const storageInfo = (building) => {
  ensureStorage(building)
  return RESOURCE_KEYS.map(key => ({
    key,
    name: RESOURCE_TYPES[key].name,
    icon: RESOURCE_TYPES[key].icon,
    stored: Math.floor(building.stored[key] || 0),
    capacity: building.capacity,
  }))
}

export const BUILD_COSTS = {
  barracks: { wood: 30, stone: 20 },
  outpost: { wood: 60, stone: 40 },
  storage: { wood: 20, gold: 10 },
  market: { wood: 40, gold: 30 },
}

export const SPAWN_COST = { gold: 10 }
export const WORKER_COST = { gold: 25 }

export const createStockpile = (overrides = {}) => {
  return { ...BASE_RESOURCES, ...overrides }
}

const resourceGroupId = (state, groupId) => {
  const id = Number(groupId ?? state.activeGroup ?? 1)
  return Number.isFinite(id) && id > 0 ? id : 1
}

export const ensureGroupResources = (state, groupId) => {
  ensureEconomyState(state)
  const id = resourceGroupId(state, groupId)
  if (!state.groupResources[id]) state.groupResources[id] = createStockpile()
  return state.groupResources[id]
}

export const getGroupResources = (state, groupId) => {
  return ensureGroupResources(state, groupId)
}

export const setGroupMessage = (state, groupId, text) => {
  const economy = ensureEconomyState(state)
  economy.groupMessages[resourceGroupId(state, groupId)] = text
}

export const syncActiveResources = (state) => {
  ensureEconomyState(state)
  state.resources = ensureGroupResources(state, state.activeGroup ?? 1)
  return state.resources
}

export const ensureEconomyState = (state) => {
  if (!state.groupResources || typeof state.groupResources !== 'object') {
    state.groupResources = {}
  }

  if (!state.economy) {
    state.economy = {
      seededScenario: null,
      commission: MARKET_COMMISSION,
      marketId: null,
      groupMessages: {},
      marketMessages: {},
    }
  }

  if (!state.economy.groupMessages || typeof state.economy.groupMessages !== 'object') {
    state.economy.groupMessages = {}
  }

  if (!state.economy.marketMessages || typeof state.economy.marketMessages !== 'object') {
    state.economy.marketMessages = {}
  }

  // Совместимость со старым одиночным запасом: раскладываем его по нациям.
  if (state.resources && typeof state.resources === 'object') {
    const legacyKeys = RESOURCE_KEYS.filter(
      key => typeof state.resources[key] === 'number',
    )
    if (legacyKeys.length) {
      const legacy = { ...createStockpile(), ...state.resources }
      if (!state.groupResources[1]) state.groupResources[1] = { ...legacy }
      if (!state.groupResources[2]) state.groupResources[2] = { ...legacy }
    }
  }

  return state.economy
}

export const canAfford = (state, cost, groupId) => {
  const pile = getGroupResources(state, groupId)
  return Object.entries(cost || {}).every(
    ([type, amount]) => (pile[type] || 0) >= amount,
  )
}

export const spendResources = (state, cost, groupId) => {
  const pile = getGroupResources(state, groupId)
  if (!canAfford(state, cost, groupId)) return false
  Object.entries(cost || {}).forEach(([type, amount]) => {
    pile[type] = (pile[type] || 0) - amount
  })
  return true
}

export const costItems = (cost) => {
  return Object.entries(cost || {})
    .filter(([, amount]) => amount > 0)
    .map(([type, amount]) => ({
      key: type,
      amount: Math.ceil(amount),
      name: RESOURCE_TYPES[type]?.name || type,
      icon: RESOURCE_TYPES[type]?.icon || '',
    }))
}

export const formatCost = (cost) => {
  return costItems(cost)
    .map(item => `${item.icon}${item.amount}`)
    .join(' ')
}

export const missingResources = (state, cost, groupId) => {
  const pile = getGroupResources(state, groupId)
  return Object.entries(cost || {}).reduce((missing, [type, amount]) => {
    const available = pile[type] || 0
    if (available < amount) missing[type] = Math.ceil(amount - available)
    return missing
  }, {})
}

export const formatMissingResources = (state, cost, groupId) => {
  return formatCost(missingResources(state, cost, groupId))
}

export const addResources = (state, type, amount, groupId) => {
  if (!type || !amount) return
  const pile = getGroupResources(state, groupId)
  pile[type] = snapResourceAmount((pile[type] || 0) + amount)
}

const isPlacementFree = (state, type, col, row) => {
  const definition = BUILDING_TYPES[type]
  if (!definition) return false

  for (let offsetRow = 0; offsetRow < definition.size; offsetRow++) {
    for (let offsetCol = 0; offsetCol < definition.size; offsetCol++) {
      const cellCol = col + offsetCol
      const cellRow = row + offsetRow
      if (tileAt(state, cellCol, cellRow)?.type !== 'land') return false
      if (state.buildings.some(building =>
        buildingCoversCell(building, cellCol, cellRow),
      )) {
        return false
      }
    }
  }

  const centerOffset = (definition.size - 1) / 2
  const candidate = {
    x: (col + centerOffset) * TILE_SIZE,
    y: (row + centerOffset) * TILE_SIZE,
    size: definition.size,
  }

  if ((state.units || []).some(unit =>
    positionIntersectsBuilding(unit, candidate, 12),
  )) {
    return false
  }

  const candidateRect = getBuildingScreenRect(candidate)

  if ((state.units || []).some(unit =>
    screenRectsOverlap(candidateRect, getUnitScreenRect(unit)),
  )) {
    return false
  }

  if (state.buildings.some(building =>
    screenRectsOverlap(candidateRect, getBuildingScreenRect(building)),
  )) {
    return false
  }

  return !state.buildings.some((building) => {
    const safeDistance =
      getBuildingCollisionRadius(building) +
      getBuildingCollisionRadius(candidate) -
      36
    return Math.hypot(building.x - candidate.x, building.y - candidate.y) < safeDistance
  })
}

const findPlacement = (state, type, col, row, radius = 10) => {
  if (isPlacementFree(state, type, col, row)) return { col, row }

  for (let ring = 1; ring <= radius; ring++) {
    for (let offset = -ring; offset <= ring; offset++) {
      const candidates = [
        { col: col + offset, row: row - ring },
        { col: col + offset, row: row + ring },
        { col: col - ring, row: row + offset },
        { col: col + ring, row: row + offset },
      ]

      const cell = candidates.find(item =>
        isPlacementFree(state, type, item.col, item.row),
      )
      if (cell) return cell
    }
  }

  return null
}

const placeNode = (state, type, col, row) => {
  const definition = RESOURCE_NODE_DEFS[type]
  const cell = findPlacement(state, type, col, row)
  if (!cell) return

  const node = createBuilding(state.nextBuildingId++, 0, type, cell.col, cell.row)
  node.isResourceNode = true
  node.resourceType = definition.resource
  node.supply = definition.supply
  node.maxSupply = definition.supply
  node.resourceName = definition.name
  state.buildings.push(node)
}

const placeStructure = (state, groupId, type, col, row) => {
  const cell = findPlacement(state, type, col, row)
  if (!cell) return null

  const building = createBuilding(state.nextBuildingId++, groupId, type, cell.col, cell.row)
  building.isEconomyStructure = true
  if (type === 'storage') {
    building.capacity = STORAGE_CAPACITY
    building.stored = createStorageRecord(0)
  }
  state.buildings.push(building)

  if (type === 'market' && !state.economy.marketId) state.economy.marketId = building.id
  return building
}

export const seedEconomy = (state, scenario) => {
  const economy = ensureEconomyState(state)
  if (economy.seededScenario === scenario) return syncActiveResources(state)

  economy.seededScenario = scenario
  economy.marketId = null
  economy.groupMessages = {}
  economy.marketMessages = {}

  if (state.customScenario) {
    const starting = state.startingResources || {}
    if (!state.groupResources || !Object.keys(state.groupResources).length) {
      state.groupResources = {}
      Object.entries(starting).forEach(([groupId, pile]) => {
        state.groupResources[groupId] = { ...pile }
      })
    }
    syncActiveResources(state)
    resetSessionStats(state)
    return state.resources
  }

  state.groupResources = {
    1: createStockpile(),
    2: createStockpile(),
    3: createStockpile(),
  }
  syncActiveResources(state)

  placeNode(state, 'forest', -16, -8)
  placeNode(state, 'forest', 15, 7)
  placeNode(state, 'stone', 14, -10)
  placeNode(state, 'stone', -15, 9)
  placeNode(state, 'ore', 20, 12)
  placeNode(state, 'ore', -21, -13)
  placeNode(state, 'gold', -9, -18)
  placeNode(state, 'gold', 8, 17)

  placeStructure(state, 1, 'storage', -9, 9)
  placeStructure(state, 2, 'storage', 8, -10)
  placeStructure(state, 3, 'storage', -7, 16)
  placeStructure(state, 1, 'market', -21, -6)
  placeStructure(state, 2, 'market', 19, 4)
  placeStructure(state, 3, 'market', 11, 14)

  resetSessionStats(state)
  return state.resources
}

export const getResourceNodes = (state) => {
  return (state.buildings || []).filter(building => building.isResourceNode)
}

export const getStorageBuildings = (state, groupId = null) => {
  return (state.buildings || []).filter(
    building => building.type === 'storage' &&
      (groupId == null || building.groupId === groupId),
  )
}

export const findNearest = (list, position) => {
  let best = null
  let bestDistance = Infinity

  ;(list || []).forEach((item) => {
    const distance = Math.hypot(item.x - position.x, item.y - position.y)
    if (distance < bestDistance) {
      best = item
      bestDistance = distance
    }
  })

  return best
}
