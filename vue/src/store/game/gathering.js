import {
  CARRY_CAPACITY,
  applyUnitRole,
  createUnit,
  findUnit,
  getUnitRoleProfile,
} from './units'
import { orderUnits } from './commands'
import { getPath } from './pathfinding'
import { TILE_SIZE } from './terrain'
import {
  getBuildingCollisionShape,
  isMovementBlocked,
} from './buildingCollision'
import { pushPositionOutOfFootprint } from './collision'
import {
  RESOURCE_KEYS,
  RESOURCE_TYPES,
  addResources,
  createStorageRecord,
  ensureEconomyState,
  findNearest,
  setGroupMessage,
  storageFreeSpace,
} from './resources'
import { nationName } from './nations'
import { isAttackableBuilding } from './buildings'

export const GATHER_RATE = 1
export { CARRY_CAPACITY }
export const WORKER_SPEED = getUnitRoleProfile('worker').speed
export const CONVERT_WORKER_COST = { gold: 10 }
export const MAX_WORKERS_PER_NODE = 3
export const UNIT_MIN_DISTANCE = 36
export const GATHER_RADIUS = 96
export const GATHER_SLOT_OFFSET = 46

const EPSILON = 1e-6

export const applyWorkerProfile = (unit, workerState = 'idle') => {
  if (!unit) return unit

  applyUnitRole(unit, 'worker')
  unit.worker = true
  unit.workerState = workerState
  ensureCargo(unit)
  if (!Number.isFinite(unit.carryCapacity)) unit.carryCapacity = CARRY_CAPACITY
  if (unit.gatherNodeId === undefined) unit.gatherNodeId = null
  if (unit.gatherSlot === undefined) unit.gatherSlot = null
  if (unit.deliverStorageId === undefined) unit.deliverStorageId = null
  if (unit.workerPath === undefined) unit.workerPath = []
  if (unit.workerPathKey === undefined) unit.workerPathKey = null
  unit.speed = WORKER_SPEED
  stopCommands(unit)
  return unit
}

export const createWorker = (state, groupId, x, y) => {
  const worker = createUnit(state.nextUnitId++, groupId, x, y, 'worker')
  applyWorkerProfile(worker, 'seek')
  state.units.push(worker)
  return worker
}

const ensureCargo = (unit) => {
  if (!unit.cargo || typeof unit.cargo !== 'object') {
    const cargo = createStorageRecord(0)
    const legacy = Number(unit.carrying || 0)
    if (legacy > 0) {
      const type = RESOURCE_TYPES[unit.carryType] ? unit.carryType : 'wood'
      cargo[type] = Math.min(legacy, unit.carryCapacity || CARRY_CAPACITY)
    }
    unit.cargo = cargo
  }

  if (typeof unit.carryCapacity !== 'number') unit.carryCapacity = CARRY_CAPACITY
  RESOURCE_KEYS.forEach((key) => {
    if (typeof unit.cargo[key] !== 'number') unit.cargo[key] = 0
  })

  return unit.cargo
}

const cargoTypes = (unit) => {
  ensureCargo(unit)
  return RESOURCE_KEYS.filter(type => unit.cargo[type] > EPSILON)
}

const hasCargo = (unit) => {
  return cargoTypes(unit).length > 0
}

const resourceName = (type) => {
  return RESOURCE_TYPES[type]?.name || type
}

const storagePool = (state, unit) => {
  return (state.buildings || []).filter(
    building =>
      building.type === 'storage' &&
      building.groupId === unit.groupId,
  )
}

const storageCandidates = (state, unit, types) => {
  const typeList = Array.isArray(types) ? types : [types]
  return storagePool(state, unit).filter(building =>
    typeList.some(type => storageFreeSpace(building, type) > 0),
  )
}

const deliveryTarget = (state, unit) => {
  const types = cargoTypes(unit)
  if (!types.length) return null

  if (unit.deliverStorageId) {
    const chosen = (state.buildings || []).find(
      building =>
        building.id === unit.deliverStorageId &&
        building.type === 'storage',
    )
    if (chosen && types.some(type => storageFreeSpace(chosen, type) > 0)) {
      return chosen
    }
  }

  return findNearest(storageCandidates(state, unit, types), unit)
}

const workersOnNode = (state, nodeId, exceptId = null) => {
  return (state.units || []).filter(
    unit =>
      unit.worker &&
      unit.gatherNodeId === nodeId &&
      unit.id !== exceptId,
  )
}

const freeGatherSlot = (state, nodeId, exceptId = null) => {
  const used = new Set(
    workersOnNode(state, nodeId, exceptId)
      .map(unit => unit.gatherSlot)
      .filter(slot => Number.isInteger(slot)),
  )

  for (let slot = 0; slot < MAX_WORKERS_PER_NODE; slot++) {
    if (!used.has(slot)) return slot
  }
  return null
}

const GATHER_SLOT_ANGLES = [-Math.PI / 2, Math.PI, 0]
const DELIVERY_SLOTS_PER_RING = 12
const DELIVERY_SLOT_ANGLE_STEP = Math.PI * 2 / DELIVERY_SLOTS_PER_RING
const DELIVERY_RING_SPACING = UNIT_MIN_DISTANCE + 12

const gatherRadius = (building) => {
  return Math.max(
    GATHER_RADIUS,
    building.size * TILE_SIZE / 2 + GATHER_SLOT_OFFSET,
  )
}

const gatherPosition = (node, slot) => {
  const angle = GATHER_SLOT_ANGLES[slot] ?? GATHER_SLOT_ANGLES[0]
  const radius = gatherRadius(node)
  return {
    x: node.x + Math.cos(angle) * radius,
    y: node.y + Math.sin(angle) * radius,
  }
}

const deliverySlot = (state, unit) => {
  let index = 0

  ;(state.units || []).forEach((item) => {
    if (
      item.worker &&
      item.groupId === unit.groupId &&
      item.id < unit.id
    ) {
      index++
    }
  })

  return index
}

const deliveryPosition = (state, storage, unit) => {
  const slot = deliverySlot(state, unit)
  const ring = Math.floor(slot / DELIVERY_SLOTS_PER_RING)
  const angle = -Math.PI / 2 +
    (slot % DELIVERY_SLOTS_PER_RING) * DELIVERY_SLOT_ANGLE_STEP
  const radius = gatherRadius(storage) + ring * DELIVERY_RING_SPACING
  return {
    x: storage.x + Math.cos(angle) * radius,
    y: storage.y + Math.sin(angle) * radius,
  }
}

const releaseNode = (unit) => {
  unit.gatherNodeId = null
  unit.gatherSlot = null
}

const stopCommands = (unit) => {
  unit.activeCommand = null
  unit.commandQueue = []
  unit.path = []
  unit.target = null
  unit.workerPath = []
  unit.workerPathKey = null
}

const claimGatherSlot = (state, unit, node) => {
  if (unit.gatherNodeId === node.id && Number.isInteger(unit.gatherSlot)) {
    return unit.gatherSlot
  }

  const slot = freeGatherSlot(state, node.id, unit.id)
  if (slot === null) return null

  unit.gatherNodeId = node.id
  unit.gatherSlot = slot
  return slot
}

export const orderWorkerToNode = (state, unit, node) => {
  if (!unit || !unit.worker || !node || !node.isResourceNode) return false
  if (node.supply <= 0) return false

  const slot = claimGatherSlot(state, unit, node)
  if (slot === null) return false

  stopCommands(unit)
  unit.workerState = hasCargo(unit) ? 'deliver' : 'seek'
  return true
}

const moveWorkerToward = (
  state,
  unit,
  target,
  deltaTime,
  arriveDistance = 1,
) => {
  const distanceToTarget = Math.hypot(target.x - unit.x, target.y - unit.y)
  if (distanceToTarget <= arriveDistance) {
    unit.workerPath = []
    unit.workerPathKey = null
    return true
  }

  const key = `${Math.round(target.x * 100)}:${Math.round(target.y * 100)}`
  if (
    unit.workerPathKey !== key ||
    !Array.isArray(unit.workerPath)
  ) {
    const path = getPath(state, unit, target)
    if (path === null) {
      unit.workerPath = []
      unit.workerPathKey = null
      return false
    }

    unit.workerPathKey = key
    unit.workerPath = path

    if (!path.length) {
      unit.workerPathKey = null
      return true
    }
  }

  let remaining = unit.speed * deltaTime
  let arrived = false

  while (remaining > 0 && unit.workerPath.length > 0) {
    const nextPoint = unit.workerPath[0]
    const deltaX = nextPoint.x - unit.x
    const deltaY = nextPoint.y - unit.y
    const distance = Math.hypot(deltaX, deltaY)

    if (distance <= EPSILON) {
      unit.workerPath.shift()
      if (!unit.workerPath.length) arrived = true
      continue
    }

    const travel = Math.min(remaining, distance)
    const nextPosition = travel >= distance
      ? nextPoint
      : {
          x: unit.x + (deltaX / distance) * travel,
          y: unit.y + (deltaY / distance) * travel,
        }
    const start = { x: unit.x, y: unit.y }

    if (isMovementBlocked(state, unit, start, nextPosition)) {
      unit.workerPathKey = null
      unit.workerPath = []
      break
    }

    unit.x = nextPosition.x
    unit.y = nextPosition.y
    remaining -= travel

    if (travel >= distance - EPSILON) {
      unit.workerPath.shift()
      if (!unit.workerPath.length) arrived = true
    }
  }

  if (arrived) {
    unit.workerPath = []
    unit.workerPathKey = null
    return true
  }

  return false
}

const nearestNode = (state, unit) => {
  const nodes = (state.buildings || []).filter(
    building => building.isResourceNode && building.supply > 0,
  )
  return findNearest(nodes, unit)
}

const snapAmount = (value) => {
  const nearest = Math.round(value)
  return Math.abs(value - nearest) <= EPSILON ? nearest : value
}

const deposit = (state, unit, storage) => {
  let delivered = 0

  cargoTypes(unit).forEach((type) => {
    const amount = Math.min(
      unit.cargo[type],
      storageFreeSpace(storage, type),
    )
    if (amount <= EPSILON) return

    addResources(state, type, amount, storage.groupId ?? unit.groupId)
    storage.stored[type] = snapAmount((storage.stored[type] || 0) + amount)
    unit.cargo[type] = snapAmount(unit.cargo[type] - amount)
    delivered += amount

    if (unit.cargo[type] <= EPSILON) unit.cargo[type] = 0
  })

  if (delivered > 0) {
    setGroupMessage(
      state,
      unit.groupId,
      `Рабочий (${nationName(unit.groupId)}) доставил ${Math.round(delivered)} ед. на склад`,
    )
  }

  const remaining = cargoTypes(unit)

  if (!remaining.length) {
    const node = (state.buildings || []).find(
      building =>
        building.id === unit.gatherNodeId &&
        building.isResourceNode &&
        building.supply > 0,
    )

    if (!node) {
      releaseNode(unit)
      unit.workerState = 'idle'
      return
    }

    unit.workerState = 'seek'
    return
  }

  const alternative = findNearest(
    storageCandidates(state, unit, remaining).filter(
      building => building.id !== storage.id,
    ),
    unit,
  )

  if (alternative) {
    unit.deliverStorageId = alternative.id
    unit.workerState = 'deliver'
    return
  }

  unit.workerState = 'idle'
  setGroupMessage(
    state,
    unit.groupId,
    `${nationName(unit.groupId)}: склад заполнен — ${remaining.map(resourceName).join(', ')}`,
  )
}

const updateWorker = (state, unit, deltaTime) => {
  ensureCargo(unit)
  const capacity = unit.carryCapacity || CARRY_CAPACITY

  if (unit.workerState === 'deliver') {
    if (!hasCargo(unit)) {
      unit.workerState = unit.gatherNodeId ? 'seek' : 'idle'
      return
    }

    const storage = deliveryTarget(state, unit)
    if (!storage) {
      unit.workerState = 'idle'
      setGroupMessage(
        state,
        unit.groupId,
        `${nationName(unit.groupId)}: склад заполнен — ` +
        cargoTypes(unit).map(resourceName).join(', '),
      )
      return
    }

    unit.deliverStorageId = storage.id
    if (
      moveWorkerToward(
        state,
        unit,
        deliveryPosition(state, storage, unit),
        deltaTime,
        2,
      )
    ) {
      deposit(state, unit, storage)
    }
    return
  }

  if (unit.workerState === 'idle') {
    if (hasCargo(unit) && storageCandidates(state, unit, cargoTypes(unit)).length) {
      unit.workerState = 'deliver'
    }
    return
  }

  const node = (state.buildings || []).find(
    building =>
      building.id === unit.gatherNodeId &&
      building.isResourceNode &&
      building.supply > 0,
  )

  if (!node) {
    releaseNode(unit)
    unit.workerState = hasCargo(unit) ? 'deliver' : 'idle'
    return
  }

  if (unit.gatherSlot === null || unit.gatherSlot === undefined) {
    if (claimGatherSlot(state, unit, node) === null) {
      unit.workerState = 'idle'
      return
    }
  }

  if (unit.cargo[node.resourceType] >= capacity - EPSILON) {
    unit.cargo[node.resourceType] = capacity
    unit.workerState = 'deliver'
    return
  }

  unit.workerState = 'gather'
  if (!moveWorkerToward(state, unit, gatherPosition(node, unit.gatherSlot), deltaTime)) return

  const amount = Math.min(
    GATHER_RATE * deltaTime,
    node.supply,
    capacity - unit.cargo[node.resourceType],
  )

  if (amount <= 0) return

  unit.cargo[node.resourceType] = snapAmount(unit.cargo[node.resourceType] + amount)
  node.supply = snapAmount(Math.max(0, node.supply - amount))

  if (node.supply <= EPSILON) {
    node.supply = 0
    unit.cargo[node.resourceType] = snapAmount(unit.cargo[node.resourceType])
    releaseNode(unit)
    unit.workerState = hasCargo(unit) ? 'deliver' : 'idle'
    return
  }

  if (unit.cargo[node.resourceType] >= capacity - EPSILON) {
    unit.cargo[node.resourceType] = capacity
    unit.workerState = 'deliver'
  }
}

const applyUnitSeparation = (state) => {
  const units = state.units || []

  for (let pass = 0; pass < 2; pass++) {
    for (let first = 0; first < units.length; first++) {
      for (let second = first + 1; second < units.length; second++) {
        const a = units[first]
        const b = units[second]
        const deltaX = b.x - a.x
        const deltaY = b.y - a.y
        const distance = Math.hypot(deltaX, deltaY)
        if (distance >= UNIT_MIN_DISTANCE) continue

        let normalX
        let normalY
        if (distance < EPSILON) {
          const angle = ((a.id + b.id) % 7) * (Math.PI / 3.5)
          normalX = Math.cos(angle)
          normalY = Math.sin(angle)
        } else {
          normalX = deltaX / distance
          normalY = deltaY / distance
        }

        const push = (UNIT_MIN_DISTANCE - distance) / 2
        a.x -= normalX * push
        a.y -= normalY * push
        b.x += normalX * push
        b.y += normalY * push
      }
    }
  }

  const shapes = (state.buildings || []).map(building =>
    getBuildingCollisionShape(building),
  )

  units.forEach((unit) => {
    let resolved = unit

    for (let pass = 0; pass < 2; pass++) {
      shapes.forEach((shape) => {
        resolved = pushPositionOutOfFootprint(
          resolved,
          shape,
          shape.clearance + 1,
          (shape.cornerClearance ?? shape.clearance) + 1,
        )
      })
    }

    unit.x = resolved.x
    unit.y = resolved.y
  })
}

export const tickGathering = (state, deltaTime) => {
  ensureEconomyState(state)
  if (!deltaTime || deltaTime <= 0) return

  state.buildings = (state.buildings || []).filter(
    building => !building.isResourceNode || building.supply > 0,
  )

  ;(state.units || []).forEach((unit) => {
    if (unit.worker) updateWorker(state, unit, deltaTime)
  })

  applyUnitSeparation(state)
}

export const assignWorkerToNode = (worker, node) => {
  if (!worker || !node) return
  applyWorkerProfile(worker, 'seek')
  worker.gatherNodeId = node.id
  worker.gatherSlot = null
}

export const handleBuildingCommand = (state, event) => {
  const buildingId = event.buildingId ?? event.targetId
  const building = (state.buildings || []).find(item => item.id === buildingId)
  if (!building) return

  const activeGroup = state.activeGroup || 1
  const unitIds = (event.unitIds || []).filter((unitId) => {
    const unit = findUnit(state, unitId)
    return unit && unit.groupId === activeGroup
  })
  const handled = new Set()

  for (const unitId of unitIds) {
    const unit = findUnit(state, unitId)
    if (!unit || !unit.worker) continue

    ensureCargo(unit)

    if (building.isResourceNode) {
      if (building.supply <= 0) {
        setGroupMessage(state, unit.groupId, 'Объект добычи истощён')
      } else if (!orderWorkerToNode(state, unit, building)) {
        setGroupMessage(
          state,
          unit.groupId,
          `На объекте уже ${MAX_WORKERS_PER_NODE} рабочих`,
        )
      }
      handled.add(unit.id)
    } else if (
      building.type === 'storage' &&
      (!building.groupId || building.groupId === unit.groupId)
    ) {
      const carried = cargoTypes(unit)
      const node = (state.buildings || []).find(
        item => item.id === unit.gatherNodeId && item.isResourceNode,
      )
      const types = carried.length
        ? carried
        : node
          ? [node.resourceType]
          : RESOURCE_KEYS
      const accepts = types.some(type => storageFreeSpace(building, type) > 0)

      if (accepts) {
        unit.deliverStorageId = building.id
        if (hasCargo(unit)) {
          stopCommands(unit)
          unit.workerState = 'deliver'
        }
      } else {
        setGroupMessage(state, unit.groupId, 'Склад заполнен')
      }
      handled.add(unit.id)
    }
  }

  const rest = unitIds.filter(id => !handled.has(id))
  if (rest.length && building.groupId === activeGroup) {
    const destination = event.destination &&
      Number.isFinite(event.destination.x) &&
      Number.isFinite(event.destination.y)
      ? event.destination
      : { x: building.x, y: building.y }
    orderUnits(state, rest, {
      type: 'move',
      destination,
    }, event.append)
  } else if (rest.length && building.groupId > 0) {
    if (!isAttackableBuilding(building)) return
    orderUnits(state, rest, {
      type: 'attack',
      targetType: 'building',
      targetId: building.id,
    }, event.append)
  }
}

export const nearestResourceNodeFor = (state, position) => {
  return nearestNode(state, position)
}
