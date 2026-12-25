import { createRafLoop } from './useRafLoop'

const previousPositions = new Map()
const lastMovementTimes = new Map()

let lastRevision = null

export const DIRECTION_NAMES = [
  'E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'
]

const IDLE_DIRECTION = 2
const MOVEMENT_THRESHOLD = 0.4
const STOP_DELAY = 120

export const resetUnitDirections = () => {
  previousPositions.clear()
  lastMovementTimes.clear()
  lastRevision = null
}

const quantizeDirection = (deltaX, deltaY) => {
  const angle = Math.atan2(deltaY, deltaX)
  const step = Math.PI / 4
  const index = Math.round(angle / step)

  return ((index % 8) + 8) % 8
}

export const useUnitDirections = (store) => {
  const loop = createRafLoop((_deltaMs, time) => {
    const state = store.state.game
    if (!state) return

    const revision = state.revision ?? 0
    if (revision !== lastRevision) {
      previousPositions.clear()
      lastMovementTimes.clear()
      lastRevision = revision
    }

    if (state.isPaused) return

    const alive = new Set()

    ;(state.units || []).forEach((unit) => {
      alive.add(unit.id)

      const previous = previousPositions.get(unit.id)

      if (previous) {
        const deltaX = unit.x - previous.x
        const deltaY = unit.y - previous.y
        const distance = Math.hypot(deltaX, deltaY)

        if (distance > MOVEMENT_THRESHOLD) {
          const screenDeltaX = deltaX - deltaY
          const screenDeltaY = (deltaX + deltaY) / 2
          const direction = quantizeDirection(screenDeltaX, screenDeltaY)

          unit.direction = direction
          unit.directionName = DIRECTION_NAMES[direction]
          lastMovementTimes.set(unit.id, time)
        } else {
          const lastMovement = lastMovementTimes.get(unit.id)

          if (
            lastMovement !== undefined &&
            time - lastMovement >= STOP_DELAY
          ) {
            unit.direction = IDLE_DIRECTION
            unit.directionName = DIRECTION_NAMES[IDLE_DIRECTION]
          }
        }
      }

      previousPositions.set(unit.id, {
        x: unit.x,
        y: unit.y,
      })
    })

    previousPositions.forEach((_, id) => {
      if (!alive.has(id)) {
        previousPositions.delete(id)
        lastMovementTimes.delete(id)
      }
    })
  })

  return { start: loop.start, stop: loop.stop }
}
