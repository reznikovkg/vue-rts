import { findUnit } from './units'

export const setSelection = (
  state,
  unitIds = [],
  buildingId = null,
  append = false,
) => {
  const activeGroup = state.activeGroup || 1
  const selectedIds = unitIds.filter((id) => {
    const unit = findUnit(state, id)
    return Boolean(unit) && unit.groupId === activeGroup
  })

  state.selectedUnitIds = append
    ? [...new Set([...state.selectedUnitIds, ...selectedIds])]
    : selectedIds

  if (buildingId !== null) {
    const building = state.buildings.find(item => item.id === buildingId)
    const selectable = building && (
      building.groupId === activeGroup ||
      building.groupId === 0
    )
    state.selectedBuildingId = selectable ? building.id : null
  } else {
    state.selectedBuildingId = null
  }

  const selectedUnit = findUnit(state, state.selectedUnitIds[0])
  state.targetPosition = selectedUnit?.target ?? null
}
