import { MAP_RADIUS, TILE_SIZE } from './terrain'

export const BASE_VISION = 5

export const ROLE_VISION = {
  melee: 5,
  ranged: 7,
  worker: 4,
}

export const getVisionRadius = (entity) => {
  if (!entity) return BASE_VISION
  if (entity.isResourceNode) return 0

  // Здания видят дальше в зависимости от размера.
  if (entity.size) return Math.max(BASE_VISION, entity.size + 3)

  if (entity.worker) return ROLE_VISION.worker
  return entity.visionRadius || ROLE_VISION[entity.role] || BASE_VISION
}

export const computeVisionCells = (state, groupId = 1) => {
  const cells = new Set()

  const addSource = (entity) => {
    const radius = getVisionRadius(entity)
    if (radius <= 0) return

    const centerCol = Math.round(entity.x / TILE_SIZE)
    const centerRow = Math.round(entity.y / TILE_SIZE)
    const span = Math.ceil(radius)

    for (let col = centerCol - span; col <= centerCol + span; col++) {
      for (let row = centerRow - span; row <= centerRow + span; row++) {
        if (Math.abs(col) > MAP_RADIUS || Math.abs(row) > MAP_RADIUS) continue
        const deltaX = col - centerCol
        const deltaY = row - centerRow
        if (deltaX * deltaX + deltaY * deltaY <= radius * radius) {
          cells.add(`${col}:${row}`)
        }
      }
    }
  }

  ;(state.units || [])
    .filter(unit => unit.groupId === groupId)
    .forEach(addSource)

  ;(state.buildings || [])
    .filter(building => building.groupId === groupId)
    .forEach(addSource)

  return cells
}
