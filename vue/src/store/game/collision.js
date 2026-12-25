export const UNIT_COLLISION_RADIUS = 18
export const UNIT_SEPARATION = UNIT_COLLISION_RADIUS * 2

const isFootprintShape = (shape) => {
  return typeof shape.halfFootprint === 'number'
}

const pointToDiamondDistance = (x, y, halfFootprint) => {
  const ax = Math.abs(x)
  const ay = Math.abs(y)

  if (ax + 2 * ay <= halfFootprint) return 0

  const edgeX = -halfFootprint
  const edgeY = halfFootprint / 2
  const lengthSquared = edgeX * edgeX + edgeY * edgeY
  const offsetX = ax - halfFootprint
  const offsetY = ay
  const projection = Math.max(0, Math.min(
    1,
    (offsetX * edgeX + offsetY * edgeY) / lengthSquared,
  ))
  const nearestX = halfFootprint + projection * edgeX
  const nearestY = projection * edgeY

  return Math.hypot(ax - nearestX, ay - nearestY)
}

const pointToDiamondVerticesDistanceSquared = (x, y, halfFootprint) => {
  const ax = Math.abs(x)
  const ay = Math.abs(y)
  const offsetX = ax - halfFootprint
  const offsetY = ay - halfFootprint / 2

  return Math.min(
    offsetX * offsetX + ay * ay,
    ax * ax + offsetY * offsetY,
  )
}

const intersectsFootprintPoint = (
  x,
  y,
  halfFootprint,
  clearance,
  cornerClearance = clearance,
) => {
  if (pointToDiamondDistance(x, y, halfFootprint) <= clearance) {
    return true
  }

  if (cornerClearance <= clearance) return false

  return pointToDiamondVerticesDistanceSquared(
    x,
    y,
    halfFootprint,
  ) <= cornerClearance * cornerClearance
}

const pointToSegmentDistanceSquared = (pointX, pointY, startX, startY, endX, endY) => {
  const deltaX = endX - startX
  const deltaY = endY - startY
  const lengthSquared = deltaX * deltaX + deltaY * deltaY
  const projection = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(
      1,
      ((pointX - startX) * deltaX + (pointY - startY) * deltaY) /
        lengthSquared,
    ))
  const nearestX = startX + projection * deltaX
  const nearestY = startY + projection * deltaY
  const offsetX = pointX - nearestX
  const offsetY = pointY - nearestY

  return offsetX * offsetX + offsetY * offsetY
}

const orientation = (firstX, firstY, secondX, secondY, pointX, pointY) => {
  return (secondX - firstX) * (pointY - firstY) -
    (secondY - firstY) * (pointX - firstX)
}

const isPointOnSegment = (
  startX,
  startY,
  endX,
  endY,
  pointX,
  pointY,
) => {
  return pointX >= Math.min(startX, endX) &&
    pointX <= Math.max(startX, endX) &&
    pointY >= Math.min(startY, endY) &&
    pointY <= Math.max(startY, endY)
}

const segmentsIntersect = (
  firstStartX,
  firstStartY,
  firstEndX,
  firstEndY,
  secondStartX,
  secondStartY,
  secondEndX,
  secondEndY,
) => {
  const firstOrientation = orientation(
    firstStartX, firstStartY, firstEndX, firstEndY,
    secondStartX, secondStartY,
  )
  const secondOrientation = orientation(
    firstStartX, firstStartY, firstEndX, firstEndY,
    secondEndX, secondEndY,
  )
  const thirdOrientation = orientation(
    secondStartX, secondStartY, secondEndX, secondEndY,
    firstStartX, firstStartY,
  )
  const fourthOrientation = orientation(
    secondStartX, secondStartY, secondEndX, secondEndY,
    firstEndX, firstEndY,
  )

  if (
    ((firstOrientation > 0 && secondOrientation < 0) ||
      (firstOrientation < 0 && secondOrientation > 0)) &&
    ((thirdOrientation > 0 && fourthOrientation < 0) ||
      (thirdOrientation < 0 && fourthOrientation > 0))
  ) {
    return true
  }

  if (
    Math.abs(firstOrientation) <= Number.EPSILON &&
    isPointOnSegment(
      firstStartX, firstStartY, firstEndX, firstEndY,
      secondStartX, secondStartY,
    )
  ) {
    return true
  }

  if (
    Math.abs(secondOrientation) <= Number.EPSILON &&
    isPointOnSegment(
      firstStartX, firstStartY, firstEndX, firstEndY,
      secondEndX, secondEndY,
    )
  ) {
    return true
  }

  if (
    Math.abs(thirdOrientation) <= Number.EPSILON &&
    isPointOnSegment(
      secondStartX, secondStartY, secondEndX, secondEndY,
      firstStartX, firstStartY,
    )
  ) {
    return true
  }

  return Math.abs(fourthOrientation) <= Number.EPSILON &&
    isPointOnSegment(
      secondStartX, secondStartY, secondEndX, secondEndY,
      firstEndX, firstEndY,
    )
}

const isMovingOutOfFootprint = (start, end, shape) => {
  const collisionStart = toCollisionSpace(start)
  const collisionEnd = toCollisionSpace(end)
  const startX = collisionStart.x - shape.x
  const startY = collisionStart.y - shape.y
  const endX = collisionEnd.x - shape.x
  const endY = collisionEnd.y - shape.y
  const startDistanceSquared = startX * startX + startY * startY
  const endDistanceSquared = endX * endX + endY * endY
  const movementDot = (collisionEnd.x - collisionStart.x) * startX +
    (collisionEnd.y - collisionStart.y) * startY
  const startInside = intersectsFootprintPoint(
    startX,
    startY,
    shape.halfFootprint,
    shape.clearance,
    shape.cornerClearance,
  )

  return startInside &&
    endDistanceSquared > startDistanceSquared + Number.EPSILON &&
    movementDot >= -Number.EPSILON
}

const positionIntersectsFootprint = (position, shape, escapeStart = null) => {
  const collisionPosition = toCollisionSpace(position)
  const deltaX = collisionPosition.x - shape.x
  const deltaY = collisionPosition.y - shape.y
  const cornerClearance = shape.cornerClearance ?? shape.clearance
  const extent = Math.max(shape.clearance, cornerClearance)

  if (
    Math.abs(deltaX) > shape.halfFootprint + extent ||
    Math.abs(deltaY) > shape.halfFootprint / 2 + extent
  ) {
    return false
  }

  const intersects = intersectsFootprintPoint(
    deltaX,
    deltaY,
    shape.halfFootprint,
    shape.clearance,
    cornerClearance,
  )

  return intersects && !(
    escapeStart && isMovingOutOfFootprint(escapeStart, position, shape)
  )
}

const segmentIntersectsFootprint = (start, end, shape) => {
  if (isMovingOutOfFootprint(start, end, shape)) return false

  const collisionStart = toCollisionSpace(start)
  const collisionEnd = toCollisionSpace(end)
  const startX = collisionStart.x - shape.x
  const startY = collisionStart.y - shape.y
  const endX = collisionEnd.x - shape.x
  const endY = collisionEnd.y - shape.y
  const halfFootprint = shape.halfFootprint
  const clearance = shape.clearance
  const cornerClearance = shape.cornerClearance ?? clearance
  const extent = Math.max(clearance, cornerClearance)

  if (
    Math.max(startX, endX) < -(halfFootprint + extent) ||
    Math.min(startX, endX) > halfFootprint + extent ||
    Math.max(startY, endY) < -(halfFootprint / 2 + extent) ||
    Math.min(startY, endY) > halfFootprint / 2 + extent
  ) {
    return false
  }

  if (
    intersectsFootprintPoint(
      startX,
      startY,
      halfFootprint,
      clearance,
      cornerClearance,
    ) ||
    intersectsFootprintPoint(
      endX,
      endY,
      halfFootprint,
      clearance,
      cornerClearance,
    )
  ) {
    return true
  }

  const vertices = [
    { x: halfFootprint, y: 0 },
    { x: 0, y: halfFootprint / 2 },
    { x: -halfFootprint, y: 0 },
    { x: 0, y: -halfFootprint / 2 },
  ]

  for (let index = 0; index < vertices.length; index++) {
    const first = vertices[index]
    const second = vertices[(index + 1) % vertices.length]

    if (segmentsIntersect(
      startX, startY, endX, endY,
      first.x, first.y, second.x, second.y,
    )) {
      return true
    }
  }

  for (const vertex of vertices) {
    if (
      pointToSegmentDistanceSquared(
        vertex.x, vertex.y, startX, startY, endX, endY,
      ) <= cornerClearance * cornerClearance
    ) {
      return true
    }
  }

  return false
}

export const toCollisionSpace = (position) => {
  return {
    x: (position.x - position.y) / 2,
    y: (position.x + position.y) / 4,
  }
}

export const collisionDistance = (first, second) => {
  const firstPosition = toCollisionSpace(first)
  const secondPosition = toCollisionSpace(second)

  return Math.hypot(
    firstPosition.x - secondPosition.x,
    firstPosition.y - secondPosition.y,
  )
}

export const isMovingOutOfCircle = (start, end, circle) => {
  const collisionStart = toCollisionSpace(start)
  const collisionEnd = toCollisionSpace(end)
  const startX = collisionStart.x - circle.x
  const startY = collisionStart.y - circle.y
  const endX = collisionEnd.x - circle.x
  const endY = collisionEnd.y - circle.y
  const startDistanceSquared = startX * startX + startY * startY
  const endDistanceSquared = endX * endX + endY * endY
  const movementDot = (collisionEnd.x - collisionStart.x) * startX +
    (collisionEnd.y - collisionStart.y) * startY

  return startDistanceSquared <= circle.radius * circle.radius &&
    endDistanceSquared > startDistanceSquared + Number.EPSILON &&
    movementDot >= -Number.EPSILON
}

export const pushPositionOutOfFootprint = (
  position,
  shape,
  clearance,
  cornerClearance = clearance,
) => {
  const collisionPosition = toCollisionSpace(position)
  const deltaX = collisionPosition.x - shape.x
  let deltaY = collisionPosition.y - shape.y
  if (
    !intersectsFootprintPoint(
      deltaX,
      deltaY,
      shape.halfFootprint,
      clearance,
      cornerClearance,
    )
  ) {
    return position
  }

  if (deltaX === 0 && deltaY === 0) deltaY = 1

  let low = 1
  let high = 2

  while (
    intersectsFootprintPoint(
      deltaX * high,
      deltaY * high,
      shape.halfFootprint,
      clearance,
      cornerClearance,
    )
  ) {
    high *= 2
  }

  for (let iteration = 0; iteration < 32; iteration++) {
    const middle = (low + high) / 2
    if (
      intersectsFootprintPoint(
        deltaX * middle,
        deltaY * middle,
        shape.halfFootprint,
        clearance,
        cornerClearance,
      )
    ) {
      low = middle
    } else {
      high = middle
    }
  }

  const collisionX = shape.x + deltaX * high
  const collisionY = shape.y + deltaY * high

  return {
    x: collisionX + 2 * collisionY,
    y: -collisionX + 2 * collisionY,
  }
}

export const positionIntersectsCircle = (position, circle, escapeStart = null) => {
  if (isFootprintShape(circle)) {
    return positionIntersectsFootprint(position, circle, escapeStart)
  }

  const collisionPosition = toCollisionSpace(position)
  const deltaX = collisionPosition.x - circle.x
  const deltaY = collisionPosition.y - circle.y
  const intersects =
    deltaX * deltaX + deltaY * deltaY <= circle.radius * circle.radius

  return intersects && !(
    escapeStart && isMovingOutOfCircle(escapeStart, position, circle)
  )
}

export const segmentIntersectsCircle = (start, end, circle) => {
  if (isFootprintShape(circle)) {
    return segmentIntersectsFootprint(start, end, circle)
  }

  if (isMovingOutOfCircle(start, end, circle)) return false

  const collisionStart = toCollisionSpace(start)
  const collisionEnd = toCollisionSpace(end)
  const deltaX = collisionEnd.x - collisionStart.x
  const deltaY = collisionEnd.y - collisionStart.y
  const lengthSquared = deltaX * deltaX + deltaY * deltaY
  const projection = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(
      1,
      ((circle.x - collisionStart.x) * deltaX +
        (circle.y - collisionStart.y) * deltaY) /
        lengthSquared,
    ))
  const nearestX = collisionStart.x + projection * deltaX
  const nearestY = collisionStart.y + projection * deltaY
  const offsetX = nearestX - circle.x
  const offsetY = nearestY - circle.y

  return offsetX * offsetX + offsetY * offsetY <= circle.radius * circle.radius
}
