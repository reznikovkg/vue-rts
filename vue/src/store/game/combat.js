import { TILE_SIZE } from './terrain'
import { collisionDistance } from './collision'
import { getBuildingCollisionRadius } from './buildingCollision'
import { getPath } from './pathfinding'
import { areAtWar } from './nations'
import { isAttackableBuilding } from './buildings'
import { ensureStorage, getGroupResources, RESOURCE_KEYS } from './resources'
import {
  isBuildingCurrentlyVisible,
  isUnitVisible,
} from './fog'

export const findTarget = (state, targetType, targetId) => {
  const collection = targetType === 'building' ? state.buildings : state.units

  return collection.find(entity => entity.id === targetId)
}


export const getAttackRange = (unit, targetType, target) => {
  const unitRange = unit?.attackRange ?? 65

  return targetType === 'building'
    ? Math.max(unitRange, getBuildingCollisionRadius(target) + TILE_SIZE / 2)
    : unitRange
}


export const getAttackPath = (state, unit, target, targetType) => {
  return getPath(state, unit, target, new Set(), getAttackRange(unit, targetType, target))
}

export const getCommandPath = (state, unit, command) => {
  if (command.type === 'attack') {
    const target = findTarget(state, command.targetType, command.targetId)

    return target &&
      (command.targetType !== 'building' || isAttackableBuilding(target))
      ? getAttackPath(state, unit, target, command.targetType) ?? []
      : []
  }

  return getPath(state, unit, command.destination) ?? []
}

export const updateAttack = (state, unit, command, deltaTime, startNextCommand,) => {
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
    startNextCommand(state, unit)
    return true
  }

  const distance = collisionDistance(target, unit)

  const attackRange = getAttackRange(unit, command.targetType, target)


  if (distance <= attackRange) {
    unit.path = []
    unit.target = { x: target.x, y: target.y }
    unit.attackCooldown -= deltaTime

    if (unit.attackCooldown <= 0) {
      unit.attackAnimationId = (unit.attackAnimationId ?? 0) + 1
      target.hitAnimationId = (target.hitAnimationId ?? 0) + 1

      target.health -= unit.attackPower
      unit.attackCooldown = 1 / unit.attackSpeed

      if (target.health <= 0) {
        if (command.targetType === 'building') {
          if (target.type === 'storage') {
            ensureStorage(target)
            const resources = getGroupResources(state, target.groupId)
            RESOURCE_KEYS.forEach((type) => {
              resources[type] = Math.max(
                0,
                (resources[type] || 0) - target.stored[type],
              )
            })
          }
          state.buildings = state.buildings.filter(item => item.id !== target.id)
          if (state.selectedBuildingId === target.id) {
            state.selectedBuildingId = null
          }
        } else {
          state.units = state.units.filter(item => item.id !== target.id)
          state.selectedUnitIds = state.selectedUnitIds.filter(
            id => id !== target.id,
          )
        }
        startNextCommand(state, unit)
      }
    }

    return true
  }

  const endpoint = unit.path[unit.path.length - 1]
  if (
    !endpoint ||
    collisionDistance(endpoint, target) > attackRange
  ) {
    unit.path = getAttackPath(state, unit, target, command.targetType) ?? []
  }
  unit.target = { x: target.x, y: target.y }

  return false
}
