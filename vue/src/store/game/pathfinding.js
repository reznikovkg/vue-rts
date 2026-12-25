import {
  MAP_RADIUS,
  TILE_SIZE,
  cellIndex,
  indexCell,
  tileAt,
} from './terrain'
import { getCollisionCircles } from './buildingCollision'
import {
  collisionDistance,
  positionIntersectsCircle,
  pushPositionOutOfFootprint,
  segmentIntersectsCircle,
} from './collision'
import { isCellBlocked } from './occupancy'

const resolveStopDestination = (
  state,
  destination,
  reservedCells,
  collisionCircles,
  escapeStart,
) => {
  let resolved = destination

  for (let pass = 0; pass < 2; pass++) {
    collisionCircles.forEach((circle) => {
      if (typeof circle.halfFootprint !== 'number') return
      resolved = pushPositionOutOfFootprint(
        resolved,
        circle,
        circle.clearance + 1,
        (circle.cornerClearance ?? circle.clearance) + 1,
      )
    })
  }

  const col = Math.round(resolved.x / TILE_SIZE)
  const row = Math.round(resolved.y / TILE_SIZE)
  const tile = tileAt(state, col, row)

  if (
    !tile ||
    tile.type !== 'land' ||
    reservedCells.has(`${col}:${row}`) ||
    collisionCircles.some(circle =>
      positionIntersectsCircle(resolved, circle, escapeStart),
    )
  ) {
    return destination
  }

  return resolved
}

const isCellWalkable = (state, col, row, reservedCells) => {
  if (Math.abs(col) > MAP_RADIUS || Math.abs(row) > MAP_RADIUS) {
    return false
  }

  const tile = tileAt(state, col, row)

  return Boolean(tile) &&
    tile.type === 'land' &&
    !reservedCells.has(`${col}:${row}`)
}

const isTileSegmentWalkable = (state, start, end, reservedCells) => {
  const startX = start.x / TILE_SIZE
  const startY = start.y / TILE_SIZE
  const endX = end.x / TILE_SIZE
  const endY = end.y / TILE_SIZE
  const endCol = Math.round(endX)
  const endRow = Math.round(endY)
  let col = Math.round(startX)
  let row = Math.round(startY)

  if (!isCellWalkable(state, col, row, reservedCells)) return false

  const deltaX = endX - startX
  const deltaY = endY - startY
  if (deltaX === 0 && deltaY === 0) return true

  const stepCol = Math.sign(deltaX)
  const stepRow = Math.sign(deltaY)
  const deltaParamX = stepCol !== 0 ? Math.abs(1 / deltaX) : Infinity
  const deltaParamY = stepRow !== 0 ? Math.abs(1 / deltaY) : Infinity
  const nextBoundaryX = stepCol > 0 ? col + 0.5 : col - 0.5
  const nextBoundaryY = stepRow > 0 ? row + 0.5 : row - 0.5
  let maxX = stepCol !== 0
    ? (nextBoundaryX - startX) / deltaX
    : Infinity
  let maxY = stepRow !== 0
    ? (nextBoundaryY - startY) / deltaY
    : Infinity
  const guardLimit = MAP_RADIUS * 8

  for (
    let guard = 0;
    (col !== endCol || row !== endRow) && guard < guardLimit;
    guard++
  ) {
    if (Math.abs(maxX - maxY) <= 1e-9) {
      if (
        (stepCol !== 0 &&
          !isCellWalkable(state, col + stepCol, row, reservedCells)) ||
        (stepRow !== 0 &&
          !isCellWalkable(state, col, row + stepRow, reservedCells))
      ) {
        return false
      }

      col += stepCol
      row += stepRow
      maxX += deltaParamX
      maxY += deltaParamY
    } else if (maxX < maxY) {
      col += stepCol
      maxX += deltaParamX
    } else {
      row += stepRow
      maxY += deltaParamY
    }

    if (!isCellWalkable(state, col, row, reservedCells)) return false
  }

  return col === endCol && row === endRow
}

export const isWalkableSegment = (
  state,
  start,
  end,
  unitId,
  reservedCells,
  collisionCircles,
) => {
  if (collisionCircles.some(circle =>
    segmentIntersectsCircle(start, end, circle),
  )) {
    return false
  }

  return isTileSegmentWalkable(state, start, end, reservedCells)
}

export const smoothPath = (
  state,
  points,
  unitId,
  reservedCells,
  collisionCircles,
) => {
  if (points.length < 3) return points.slice(1)

  const result = []
  let anchor = 0

  while (anchor < points.length - 1) {
    let next = points.length - 1

    while (
      next > anchor + 1 &&
      !isWalkableSegment(
        state,
        points[anchor],
        points[next],
        unitId,
        reservedCells,
        collisionCircles,
      )
    ) {
      next--
    }

    result.push(points[next])
    anchor = next
  }

  return result
}

export const heuristicDistance = (fromCol, fromRow, toCol, toRow) => {
  const deltaX = Math.abs(toCol - fromCol)
  const deltaY = Math.abs(toRow - fromRow)
  const diagonal = Math.min(deltaX, deltaY)

  return Math.max(deltaX, deltaY) + (Math.SQRT2 - 1) * diagonal
}

export const pushOpenNode = (heap, node) => {
  let index = heap.length
  heap.push(node)

  while (index > 0) {
    const parent = Math.floor((index - 1) / 2)
    if (heap[parent].score <= node.score) break
    heap[index] = heap[parent]
    index = parent
  }

  heap[index] = node
}

export const popOpenNode = (heap) => {
  const first = heap[0]
  const last = heap.pop()

  if (heap.length > 0 && last) {
    let index = 0

    while (true) {
      const left = index * 2 + 1
      const right = left + 1
      if (left >= heap.length) break

      const child = right < heap.length &&
        heap[right].score < heap[left].score
        ? right
        : left
      if (heap[child].score >= last.score) break

      heap[index] = heap[child]
      index = child
    }

    heap[index] = last
  }

  return first
}

export const getPath = (
  state,
  unit,
  destination,
  reservedCells = new Set(),
  destinationRange = Infinity,
) => {
  const startCol = Math.round(unit.x / TILE_SIZE)
  const startRow = Math.round(unit.y / TILE_SIZE)
  const start = cellIndex(startCol, startRow)
  const escapeStart = { x: unit.x, y: unit.y }
  const collisionCircles = getCollisionCircles(state, unit.id)
  const stopDestination = destinationRange === Infinity
    ? resolveStopDestination(
      state,
      destination,
      reservedCells,
      collisionCircles,
      escapeStart,
    )
    : destination
  const totalCells = (MAP_RADIUS * 2 + 1) ** 2
  const previous = new Int32Array(totalCells).fill(-1)
  const distance = new Float64Array(totalCells).fill(Infinity)
  const visited = new Uint8Array(totalCells)
  const neighbors = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1],
  ]
  const targetCol = Math.round(stopDestination.x / TILE_SIZE)
  const targetRow = Math.round(stopDestination.y / TILE_SIZE)
  const open = []
  distance[start] = 0
  pushOpenNode(open, {
    index: start,
    cost: 0,
    score: heuristicDistance(startCol, startRow, targetCol, targetRow),
  })

  while (open.length > 0) {
    const node = popOpenNode(open)
    if (node.cost !== distance[node.index] || visited[node.index]) continue

    const currentIndex = node.index
    visited[currentIndex] = 1
    const current = indexCell(currentIndex)

    for (const [dx, dy] of neighbors) {
      const col = current.col + dx
      const row = current.row + dy

      if (Math.abs(col) > MAP_RADIUS || Math.abs(row) > MAP_RADIUS) {
        continue
      }

      const nextIndex = cellIndex(col, row)
      const currentPosition = currentIndex === start
        ? escapeStart
        : { x: current.col * TILE_SIZE, y: current.row * TILE_SIZE }
      const nextPosition = { x: col * TILE_SIZE, y: row * TILE_SIZE }
      const diagonal = dx !== 0 && dy !== 0
      const blockedCorner = diagonal && (
        isCellBlocked(
          state,
          current.col + dx,
          current.row,
          unit.id,
          reservedCells,
          escapeStart,
          collisionCircles,
        ) ||
        isCellBlocked(
          state,
          current.col,
          current.row + dy,
          unit.id,
          reservedCells,
          escapeStart,
          collisionCircles,
        )
      )

      if (
        visited[nextIndex] ||
        blockedCorner ||
        (nextIndex !== start &&
          (isCellBlocked(
            state,
            col,
            row,
            unit.id,
            reservedCells,
            escapeStart,
            collisionCircles,
          ) ||
            collisionCircles.some(circle =>
              segmentIntersectsCircle(currentPosition, nextPosition, circle),
            )))
      ) {
        continue
      }

      const nextCost = distance[currentIndex] +
        (diagonal ? Math.SQRT2 : 1)
      if (nextCost >= distance[nextIndex]) continue

      distance[nextIndex] = nextCost
      previous[nextIndex] = currentIndex
      pushOpenNode(open, {
        index: nextIndex,
        cost: nextCost,
        score: nextCost + heuristicDistance(
          col,
          row,
          targetCol,
          targetRow,
        ),
      })
    }
  }

  const destinationCol = Math.round(stopDestination.x / TILE_SIZE)
  const destinationRow = Math.round(stopDestination.y / TILE_SIZE)
  const destinationTile = tileAt(state, destinationCol, destinationRow)
  const canStopExactly = destinationRange === Infinity &&
    Boolean(destinationTile) &&
    destinationTile.type === 'land' &&
    !reservedCells.has(`${destinationCol}:${destinationRow}`) &&
    !collisionCircles.some(circle =>
      positionIntersectsCircle(stopDestination, circle, escapeStart),
    )
  let destinationIndex
  let stopsExactly = false

  if (canStopExactly) {
    for (let radius = 0; radius <= 6; radius++) {
      let bestIndex = null
      let bestCost = Infinity

      for (let row = destinationRow - radius; row <= destinationRow + radius; row++) {
        for (let col = destinationCol - radius; col <= destinationCol + radius; col++) {
          if (
            Math.max(
              Math.abs(col - destinationCol),
              Math.abs(row - destinationRow),
            ) !== radius ||
            Math.abs(col) > MAP_RADIUS ||
            Math.abs(row) > MAP_RADIUS ||
            isCellBlocked(
              state,
              col,
              row,
              unit.id,
              reservedCells,
              escapeStart,
              collisionCircles,
            )
          ) {
            continue
          }

          const index = cellIndex(col, row)
          if (!Number.isFinite(distance[index])) continue

          const center = { x: col * TILE_SIZE, y: row * TILE_SIZE }
          if (!isWalkableSegment(
            state,
            center,
            stopDestination,
            unit.id,
            reservedCells,
            collisionCircles,
          )) {
            continue
          }

          const cost = distance[index] +
            Math.hypot(
              center.x - stopDestination.x,
              center.y - stopDestination.y,
            ) / TILE_SIZE
          if (cost < bestCost) {
            bestCost = cost
            bestIndex = index
          }
        }
      }

      if (bestIndex !== null) {
        destinationIndex = bestIndex
        stopsExactly = true
        break
      }
    }
  }

  if (destinationIndex === undefined) {
    const candidates = []

    for (let radius = 0; radius <= 6; radius++) {
      for (let row = targetRow - radius; row <= targetRow + radius; row++) {
        for (let col = targetCol - radius; col <= targetCol + radius; col++) {
          if (
            Math.max(Math.abs(col - targetCol), Math.abs(row - targetRow)) !== radius ||
            Math.abs(col) > MAP_RADIUS ||
            Math.abs(row) > MAP_RADIUS ||
            collisionDistance(
              { x: col * TILE_SIZE, y: row * TILE_SIZE },
              stopDestination,
            ) > destinationRange ||
            isCellBlocked(
              state,
              col,
              row,
              unit.id,
              reservedCells,
              escapeStart,
              collisionCircles,
            )
          ) {
            continue
          }

          const index = cellIndex(col, row)
          if (Number.isFinite(distance[index])) {
            candidates.push({ index, radius })
          }
        }
      }
    }

    candidates.sort((a, b) =>
      a.radius - b.radius || distance[a.index] - distance[b.index],
    )
    destinationIndex = candidates[0]?.index
  }

  if (destinationIndex === undefined) {
    return null
  }

  const path = []
  let currentIndex = destinationIndex

  while (currentIndex !== start && currentIndex !== -1) {
    const cell = indexCell(currentIndex)
    path.unshift({ x: cell.col * TILE_SIZE, y: cell.row * TILE_SIZE })
    currentIndex = previous[currentIndex]
  }

  const pathPoints = [escapeStart, ...path]

  if (stopsExactly) {
    if (path.length === 0) {
      if (
        Math.hypot(
          stopDestination.x - escapeStart.x,
          stopDestination.y - escapeStart.y,
        ) <= Number.EPSILON ||
        !isWalkableSegment(
          state,
          escapeStart,
          stopDestination,
          unit.id,
          reservedCells,
          collisionCircles,
        )
      ) {
        return []
      }

      return [stopDestination]
    }

    const lastPoint = path[path.length - 1]
    if (
      Math.hypot(
        lastPoint.x - stopDestination.x,
        lastPoint.y - stopDestination.y,
      ) > Number.EPSILON
    ) {
      pathPoints.push(stopDestination)
    }
  }

  return smoothPath(
    state,
    pathPoints,
    unit.id,
    reservedCells,
    collisionCircles,
  )
}
