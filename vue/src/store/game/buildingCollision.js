import {
  UNIT_COLLISION_RADIUS,
  UNIT_SEPARATION,
  positionIntersectsCircle,
  segmentIntersectsCircle,
  toCollisionSpace,
} from './collision'
import { TILE_SIZE } from './terrain'

export const BUILDING_COLLISION_MARGIN = UNIT_COLLISION_RADIUS

export function getBuildingCollisionRadius(building, additionalClearance = 0) {
  const halfFootprint = building.size * TILE_SIZE / 2

  return halfFootprint +
    BUILDING_COLLISION_MARGIN +
    additionalClearance
}

export const BUILDING_SPRITE_WIDTH = 280
export const BUILDING_SPRITE_HEIGHT = 250
export const UNIT_SPRITE_WIDTH = 40
export const UNIT_SPRITE_HEIGHT = 50

export function getBuildingScreenRect(building) {
  const scale = building.size / 4.5
  const halfWidth = BUILDING_SPRITE_WIDTH * scale / 2
  const screenX = (building.x - building.y) / 2
  const screenY = (building.x + building.y) / 4

  return {
    left: screenX - halfWidth,
    right: screenX + halfWidth,
    top: screenY - BUILDING_SPRITE_HEIGHT * scale,
    bottom: screenY,
  }
}

export function getUnitScreenRect(unit) {
  const screenX = (unit.x - unit.y) / 2
  const screenY = (unit.x + unit.y) / 4

  return {
    left: screenX - UNIT_SPRITE_WIDTH / 2,
    right: screenX + UNIT_SPRITE_WIDTH / 2,
    top: screenY - UNIT_SPRITE_HEIGHT * 0.75,
    bottom: screenY + UNIT_SPRITE_HEIGHT * 0.25,
  }
}

export function screenRectsOverlap(first, second) {
  return first.left < second.right &&
    first.right > second.left &&
    first.top < second.bottom &&
    first.bottom > second.top
}

export function positionIntersectsBuilding(
  position,
  building,
  additionalClearance = 0,
) {
  return positionIntersectsCircle(position, {
    x: building.x,
    y: building.y,
    radius: getBuildingCollisionRadius(building, additionalClearance),
  })
}

export function getCollisionCircles(state, unitId) {
  return [
    ...state.buildings.map(building => ({
      ...toCollisionSpace(building),
      radius: getBuildingCollisionRadius(building),
      building,
    })),
    ...state.units
      .filter(unit => unit.id !== unitId)
      .map(unit => ({
        ...toCollisionSpace(unit),
        radius: UNIT_SEPARATION,
      })),
  ]
}

export function isMovementBlocked(state, unit, start, end) {
  return getCollisionCircles(state, unit.id).some(circle =>
    segmentIntersectsCircle(start, end, circle),
  )
}
