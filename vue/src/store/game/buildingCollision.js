import {
  UNIT_COLLISION_RADIUS,
  UNIT_SEPARATION,
  positionIntersectsCircle,
  segmentIntersectsCircle,
  toCollisionSpace,
} from './collision'
import { TILE_SIZE } from './terrain'

export const BUILDING_COLLISION_MARGIN = 10
export const BUILDING_CORNER_CLEARANCE = UNIT_COLLISION_RADIUS

export const getBuildingCollisionRadius = (building, additionalClearance = 0) => {
  const halfFootprint = building.size * TILE_SIZE / 2

  return halfFootprint +
    BUILDING_COLLISION_MARGIN +
    additionalClearance
}

export const BUILDING_SPRITE_WIDTH = 280
export const BUILDING_SPRITE_HEIGHT = 250
export const BUILDING_SPRITE_ANCHOR = 0.72
export const UNIT_SPRITE_WIDTH = 40
export const UNIT_SPRITE_HEIGHT = 50

export const getBuildingCollisionShape = (building, additionalClearance = 0) => {
  const center = toCollisionSpace(building)

  return {
    x: center.x,
    y: center.y,
    halfFootprint: building.size * TILE_SIZE / 2,
    clearance: BUILDING_COLLISION_MARGIN + additionalClearance,
    cornerClearance: BUILDING_CORNER_CLEARANCE + additionalClearance,
    building,
  }
}

export const getBuildingScreenRect = (building) => {
  const scale = building.size / 4.5
  const halfWidth = BUILDING_SPRITE_WIDTH * scale / 2
  const screenX = (building.x - building.y) / 2
  const screenY = (building.x + building.y) / 4

  return {
    left: screenX - halfWidth,
    right: screenX + halfWidth,
    top: screenY - BUILDING_SPRITE_HEIGHT * scale * BUILDING_SPRITE_ANCHOR,
    bottom: screenY +
      BUILDING_SPRITE_HEIGHT * scale * (1 - BUILDING_SPRITE_ANCHOR),
  }
}

export const getUnitScreenRect = (unit) => {
  const screenX = (unit.x - unit.y) / 2
  const screenY = (unit.x + unit.y) / 4

  return {
    left: screenX - UNIT_SPRITE_WIDTH / 2,
    right: screenX + UNIT_SPRITE_WIDTH / 2,
    top: screenY - UNIT_SPRITE_HEIGHT * 0.75,
    bottom: screenY + UNIT_SPRITE_HEIGHT * 0.25,
  }
}

export const screenRectsOverlap = (first, second) => {
  return first.left < second.right &&
    first.right > second.left &&
    first.top < second.bottom &&
    first.bottom > second.top
}

export const positionIntersectsBuilding = (
  position,
  building,
  additionalClearance = 0,
) => {
  return positionIntersectsCircle(
    position,
    getBuildingCollisionShape(building, additionalClearance),
  )
}

export const getCollisionCircles = (state, unitId) => {
  return [
    ...state.buildings.map(building =>
      getBuildingCollisionShape(building),
    ),
    ...state.units
      .filter(unit => unit.id !== unitId)
      .map(unit => ({
        ...toCollisionSpace(unit),
        radius: UNIT_SEPARATION,
      })),
  ]
}

export const isMovementBlocked = (state, unit, start, end) => {
  return getCollisionCircles(state, unit.id).some(circle =>
    segmentIntersectsCircle(start, end, circle),
  )
}
