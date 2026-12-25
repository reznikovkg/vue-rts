import { setSelection } from './selection'
import { syncActiveResources } from './resources'
import { recomputeFog } from './fog'

export const handleAssignGroup = (state, event) => {
  const activeGroup = state.activeGroup || 1
  state.units.forEach((unit) => {
    if (event.unitIds.includes(unit.id) && unit.groupId === activeGroup) {
      unit.groupId = event.groupId
    }
  })
}

export const handleSelectGroup = (state, event) => {
  state.activeGroup = event.groupId
  syncActiveResources(state)
  setSelection(
    state,
    state.units
      .filter(unit => unit.groupId === event.groupId)
      .map(unit => unit.id),
  )
  recomputeFog(state)
}
