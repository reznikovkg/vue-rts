import { TILE_SIZE } from './terrain'
import { findUnit } from './units'
import { getPath } from './pathfinding'
import { findTarget, getAttackPath } from './combat'
import { isAttackableBuilding } from './buildings'
import { areAtWar } from './nations'
import { isBuildingCurrentlyVisible, isUnitVisible } from './fog'

export const startCommand = (state, unit, command, reservedCells = new Set()) => {
  unit.activeCommand = command
  unit.target = null

  if (command.type === 'move') {
    unit.path = getPath(state, unit, command.destination, reservedCells) ?? []
    unit.target = unit.path.length > 0
      ? unit.path[unit.path.length - 1]
      : null
  } else if (command.type === 'attack') {
    const target = findTarget(state, command.targetType, command.targetId)
    const visible = target && (
      command.targetType === 'building'
        ? isBuildingCurrentlyVisible(state, target)
        : isUnitVisible(state, target)
    )

    if (
      !target ||
      (command.targetType === 'building' && !isAttackableBuilding(target)) ||
      target.groupId <= 0 ||
      target.groupId === unit.groupId ||
      !areAtWar(state, unit.groupId, target.groupId) ||
      !visible
    ) {
      unit.activeCommand = null
      startNextCommand(state, unit)
      return
    }

    unit.path = getAttackPath(state, unit, target, command.targetType) ?? []
    unit.target = { x: target.x, y: target.y }
  }

  if (state.selectedUnitIds.includes(unit.id))
    state.targetPosition = unit.target
}

export const startNextCommand = (state, unit) => {
  const nextCommand = unit.commandQueue.shift()

  unit.activeCommand = null
  unit.target = null
  unit.path = []

  if (nextCommand)
    startCommand(state, unit, nextCommand)
  else if (state.selectedUnitIds.includes(unit.id))
    state.targetPosition = null
}

export const orderUnits = (state, unitIds, command, append) => {
  const reservedCells = new Set()

  for (const unitId of unitIds) {
    const unit = findUnit(state, unitId)
    if (!unit || unit.groupId !== state.activeGroup)
      continue

    if (append && unit.activeCommand) {
      unit.commandQueue.push({ ...command })
      continue
    }

    unit.commandQueue = []
    startCommand(state, unit, { ...command }, reservedCells)

    if (command.type === 'move' && unit.path.length) {
      const endpoint = unit.path[unit.path.length - 1]

      for (let row = -1; row <= 1; row++) {
        for (let col = -1; col <= 1; col++) {
          reservedCells.add(
            `${Math.round(endpoint.x / TILE_SIZE) + col}:${Math.round(endpoint.y / TILE_SIZE) + row}`
          )
        }
      }
    }
  }
}