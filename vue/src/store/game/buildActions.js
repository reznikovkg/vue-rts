import { TILE_SIZE } from './terrain'
import { BUILDING_TYPES, canBuildAt, createBuilding } from './buildings'
import {
  BUILD_COSTS,
  ensureStorage,
  formatCost,
  formatMissingResources,
  setGroupMessage,
  spendResources,
} from './resources'
import { nationName } from './nations'

export const handleBuildMode = (state, event) => {
  state.buildMode = event.buildingType
}

export const handleBuild = (state, event) => {
  const definition = BUILDING_TYPES[event.buildingType]
  if (!definition) return

  const offset = (definition.size - 1) / 2
  const gridX = Math.round(event.position.x / TILE_SIZE - offset)
  const gridY = Math.round(event.position.y / TILE_SIZE - offset)

  if (!canBuildAt(state, event.buildingType, gridX, gridY)) {
    if (state.economy) setGroupMessage(state, event.groupId, 'Здесь нельзя построить здание')
    return
  }

  const cost = BUILD_COSTS[event.buildingType]
  if (cost && !spendResources(state, cost, event.groupId)) {
    if (state.economy) {
      setGroupMessage(
        state,
        event.groupId,
        `${nationName(event.groupId)}: не хватает ` +
        formatMissingResources(state, cost, event.groupId),
      )
    }
    return
  }

  const building = createBuilding(
    state.nextBuildingId++,
    event.groupId,
    event.buildingType,
    gridX,
    gridY,
  )
  if (building.type === 'storage') ensureStorage(building)
  state.buildings.push(building)
  state.buildMode = null
  if (state.economy) {
    setGroupMessage(
      state,
      event.groupId,
      cost
        ? `Построено: ${definition.name} (${nationName(event.groupId)}). Списано: ${formatCost(cost)}`
        : `Построено: ${definition.name} (${nationName(event.groupId)})`,
    )
  }
}

export const handleSelfDestruct = (state, event) => {
  const activeGroup = state.activeGroup || 1
  const selectedIds = new Set(
    (event.unitIds || []).filter((unitId) => {
      const unit = (state.units || []).find(item => item.id === unitId)
      return unit && unit.groupId === activeGroup
    }),
  )

  state.units = state.units.filter(unit => !selectedIds.has(unit.id))
  state.selectedUnitIds = state.selectedUnitIds.filter(
    id => !selectedIds.has(id),
  )

  if (state.selectedUnitIds.length === 0) {
    state.targetPosition = null
  }
}
