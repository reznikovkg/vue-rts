import { TILE_SIZE, buildingCoversCell, tileAt } from './terrain'
import { getBuildingHealth } from './buildingHealth'
import {
  getBuildingScreenRect,
  getUnitScreenRect,
  positionIntersectsBuilding,
  screenRectsOverlap,
} from './buildingCollision'

export const BUILDING_TYPES = {
  barracks: { name: 'Казарма', size: 2 },
  outpost: { name: 'Пост', size: 3 },
  forest: { name: 'Лес', size: 2 },
  stone: { name: 'Каменная жила', size: 2 },
  ore: { name: 'Рудная жила', size: 2 },
  gold: { name: 'Золотая жила', size: 2 },
  storage: { name: 'Склад', size: 2 },
  market: { name: 'Рынок', size: 3 },
}

export const UNIT_SPAWN_BUILDING_TYPES = ['barracks', 'outpost']
export const ATTACKABLE_BUILDING_TYPES = ['barracks', 'outpost', 'storage']

export const canSpawnUnits = (building, groupId = null) => {
  return Boolean(building) &&
    UNIT_SPAWN_BUILDING_TYPES.includes(building.type) &&
    (groupId == null || building.groupId === groupId)
}

export const isAttackableBuilding = (building) => {
  return Boolean(building) && ATTACKABLE_BUILDING_TYPES.includes(building.type)
}

export const createBuilding = (id, groupId, type, gridX, gridY) => {
  const definition = BUILDING_TYPES[type]
  const centerOffset = (definition.size - 1) / 2
  const health = getBuildingHealth(type)

  return {
    id,
    type,
    groupId,
    x: (gridX + centerOffset) * TILE_SIZE,
    y: (gridY + centerOffset) * TILE_SIZE,
    gridX,
    gridY,
    size: definition.size,
    name: definition.name,
    health,
    maxHealth: health,
  }
}

export const canBuildAt = (state, type, gridX, gridY) => {
  const definition = BUILDING_TYPES[type]
  if (!definition) return false

  const centerOffset = (definition.size - 1) / 2
  const proposedBuilding = {
    x: (gridX + centerOffset) * TILE_SIZE,
    y: (gridY + centerOffset) * TILE_SIZE,
    gridX,
    gridY,
    size: definition.size,
  }

  const candidateRect = getBuildingScreenRect(proposedBuilding)

  if (state.units.some(unit =>
    positionIntersectsBuilding(unit, proposedBuilding) ||
    screenRectsOverlap(candidateRect, getUnitScreenRect(unit)),
  )) {
    return false
  }

  if (state.buildings.some(building =>
    screenRectsOverlap(candidateRect, getBuildingScreenRect(building)),
  )) {
    return false
  }

  for (let row = gridY; row < gridY + definition.size; row++) {
    for (let col = gridX; col < gridX + definition.size; col++) {
      const tile = tileAt(state, col, row)
      if (!tile || tile.type !== 'land') return false

      if (state.buildings.some(building => buildingCoversCell(building, col, row))) {
        return false
      }
    }
  }

  return true
}
