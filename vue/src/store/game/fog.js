import { MAP_RADIUS, TILE_SIZE } from './terrain'
import { computeVisionCells, getVisionRadius } from './vision'

export const FOG_FLAGS = {
  UNKNOWN: 'unknown',
  MEMORY: 'memory',
  VISIBLE: 'visible',
}

const DEFAULT_VISION = 5

const cellKey = (col, row) => {
  return `${col}:${row}`
}

const createGroupFog = () => {
  return {
    flags: {},
    rememberedBuildings: {},
    version: 0,
    revealAll: false,
  }
}

const groupIdsOf = (state) => {
  const ids = new Set([playerGroupOf(state)])

  ;(state.units || []).forEach(unit => ids.add(unit.groupId))
  ;(state.buildings || []).forEach(building => ids.add(building.groupId))

  return [...ids]
}

const ensureGroupFog = (fog, groupId) => {
  if (!fog.groups[groupId]) fog.groups[groupId] = createGroupFog()

  const groupFog = fog.groups[groupId]
  if (!groupFog.flags) groupFog.flags = {}
  if (!groupFog.rememberedBuildings) groupFog.rememberedBuildings = {}
  if (groupFog.version == null) groupFog.version = 0
  if (typeof groupFog.revealAll !== 'boolean') groupFog.revealAll = false

  return groupFog
}

const hasVisionSources = (state, groupId) => {
  return (state.units || []).some(unit => unit.groupId === groupId) ||
    (state.buildings || []).some(
      building => building.groupId === groupId && !building.isResourceNode,
    )
}

export const ensureFog = (state) => {
  if (!state.fog) {
    state.fog = {
      groups: {},
      version: 0,
    }
  }

  const fog = state.fog
  if (!fog.groups) fog.groups = {}
  if (fog.version == null) fog.version = 0
  groupIdsOf(state).forEach(groupId => ensureGroupFog(fog, groupId))

  return fog
}

export const playerGroupOf = (state) => {
  return state.activeGroup || 1
}

export const getFlag = (state, col, row) => {
  const groupFog = state.fog?.groups?.[playerGroupOf(state)]
  if (groupFog?.revealAll) return FOG_FLAGS.VISIBLE

  return groupFog?.flags?.[cellKey(col, row)] || FOG_FLAGS.UNKNOWN
}

export const isCellVisible = (state, col, row) => {
  return getFlag(state, col, row) === FOG_FLAGS.VISIBLE
}

export const visionRadiusOf = (entity) => {
  return getVisionRadius(entity)
}

export const recomputeFog = (state) => {
  const fog = ensureFog(state)
  let fogChanged = false
  groupIdsOf(state).forEach((groupId) => {
    const groupFog = ensureGroupFog(fog, groupId)
    const revealAll = !hasVisionSources(state, groupId)
    let groupChanged = false

    if (groupFog.revealAll !== revealAll) {
      groupFog.revealAll = revealAll
      groupChanged = true
      if (revealAll) {
        groupFog.flags = {}
        groupFog.rememberedBuildings = {}
      }
    }

    if (revealAll) {
      if (groupChanged) {
        groupFog.version += 1
        fogChanged = true
      }
      return
    }

    const visible = computeVisionCells(state, groupId)

    Object.keys(groupFog.flags).forEach((key) => {
      if (groupFog.flags[key] === FOG_FLAGS.VISIBLE && !visible.has(key)) {
        groupFog.flags[key] = FOG_FLAGS.MEMORY
        groupChanged = true
      }
    })

    visible.forEach((key) => {
      if (groupFog.flags[key] !== FOG_FLAGS.VISIBLE) {
        groupFog.flags[key] = FOG_FLAGS.VISIBLE
        groupChanged = true
      }
    })

    ;(state.buildings || []).forEach((building) => {
      if (building.groupId === groupId) return
      const col = Math.round(building.x / TILE_SIZE)
      const row = Math.round(building.y / TILE_SIZE)
      if (visible.has(cellKey(col, row))) {
        groupFog.rememberedBuildings[building.id] = true
      }
    })
    if (groupChanged) {
      groupFog.version += 1
      fogChanged = true
    }
  })

  if (fogChanged) fog.version += 1
  return fog
}

export const isUnitVisible = (state, unit) => {
  if (!unit) return false
  const player = playerGroupOf(state)
  if (unit.groupId === player) return true
  return isCellVisible(
    state,
    Math.round(unit.x / TILE_SIZE),
    Math.round(unit.y / TILE_SIZE),
  )
}

export const isUnitCurrentlyVisible = isUnitVisible

export const isBuildingVisible = (state, building) => {
  if (!building) return false
  const player = playerGroupOf(state)
  if (building.groupId === player) return true

  const col = Math.round(building.x / TILE_SIZE)
  const row = Math.round(building.y / TILE_SIZE)
  if (isCellVisible(state, col, row)) return true

  const fog = ensureFog(state)
  const groupFog = ensureGroupFog(fog, player)
  return Boolean(groupFog.rememberedBuildings[building.id])
}

export const isBuildingCurrentlyVisible = (state, building) => {
  if (!building) return false
  const player = playerGroupOf(state)
  if (building.groupId === player) return true
  return isCellVisible(
    state,
    Math.round(building.x / TILE_SIZE),
    Math.round(building.y / TILE_SIZE),
  )
}

export const filterVisibleUnits = (state) => {
  return (state.units || []).filter(unit => isUnitVisible(state, unit))
}

export const filterVisibleBuildings = (state) => {
  return (state.buildings || []).filter(building => isBuildingVisible(state, building))
}

export const fogStats = (state) => {
  const fog = ensureFog(state)
  const groupFog = ensureGroupFog(fog, playerGroupOf(state))
  if (groupFog.revealAll) {
    return { unknown: 0, memory: 0, visible: (state.terrain || []).length }
  }
  const stats = { unknown: 0, memory: 0, visible: 0 }

  ;(state.terrain || []).forEach((tile) => {
    const flag = groupFog.flags[cellKey(tile.col, tile.row)] || FOG_FLAGS.UNKNOWN
    if (stats[flag] !== undefined) stats[flag] += 1
  })

  return stats
}
