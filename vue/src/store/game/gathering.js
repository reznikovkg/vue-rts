import { createUnit, findUnit } from './units'
import { orderUnits } from './commands'
import {
  RESOURCE_KEYS,
  RESOURCE_TYPES,
  addResources,
  createStorageRecord,
  ensureEconomyState,
  findNearest,
  storageFreeSpace,
} from './resources'

export const GATHER_RATE = 1
export const CARRY_CAPACITY = 10
export const WORKER_SPEED = 55
export const CONVERT_WORKER_COST = { gold: 10 }
export const MAX_WORKERS_PER_NODE = 3
export const UNIT_MIN_DISTANCE = 36
export const GATHER_RADIUS = 82

const EPSILON = 1e-6

export function createWorker(state, groupId, x, y) {
  const worker = createUnit(state.nextUnitId++, groupId, x, y)
  worker.worker = true
  worker.role = 'worker'
  worker.workerState = 'seek'
  worker.cargo = createStorageRecord(0)
  worker.carryCapacity = CARRY_CAPACITY
  worker.gatherNodeId = null
  worker.gatherSlot = null
  worker.deliverStorageId = null
  worker.speed = WORKER_SPEED
  state.units.push(worker)
  return worker
}

function ensureCargo(unit) {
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

function cargoTypes(unit) {
  ensureCargo(unit)
  return RESOURCE_KEYS.filter(type => unit.cargo[type] > EPSILON)
}

function hasCargo(unit) {
  return cargoTypes(unit).length > 0
}

function resourceName(type) {
  return RESOURCE_TYPES[type]?.name || type
}

function storagePool(state, unit) {
  return (state.buildings || []).filter(
    building =>
      building.type === 'storage' &&
      building.groupId === unit.groupId,
  )
}

function storageCandidates(state, unit, types) {
  const typeList = Array.isArray(types) ? types : [types]
  return storagePool(state, unit).filter(building =>
    typeList.some(type => storageFreeSpace(building, type) > 0),
  )
}

function deliveryTarget(state, unit) {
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

function workersOnNode(state, nodeId, exceptId = null) {
  return (state.units || []).filter(
    unit =>
      unit.worker &&
      unit.gatherNodeId === nodeId &&
      unit.id !== exceptId,
  )
}

function freeGatherSlot(state, nodeId, exceptId = null) {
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

function gatherPosition(node, slot) {
  const angle = -Math.PI / 2 +
    (slot || 0) * (Math.PI * 2 / MAX_WORKERS_PER_NODE)
  return {
    x: node.x + Math.cos(angle) * GATHER_RADIUS,
    y: node.y + Math.sin(angle) * GATHER_RADIUS,
  }
}

function deliveryPosition(storage, unit) {
  const slot = Math.abs(unit.id || 0) % 4
  const angle = -Math.PI / 2 + slot * (Math.PI / 2)
  return {
    x: storage.x + Math.cos(angle) * GATHER_RADIUS,
    y: storage.y + Math.sin(angle) * GATHER_RADIUS,
  }
}

function releaseNode(unit) {
  unit.gatherNodeId = null
  unit.gatherSlot = null
}

function stopCommands(unit) {
  unit.activeCommand = null
  unit.commandQueue = []
  unit.path = []
  unit.target = null
}

function claimGatherSlot(state, unit, node) {
  if (unit.gatherNodeId === node.id && Number.isInteger(unit.gatherSlot)) {
    return unit.gatherSlot
  }

  const slot = freeGatherSlot(state, node.id, unit.id)
  if (slot === null) return null

  unit.gatherNodeId = node.id
  unit.gatherSlot = slot
  return slot
}

export function orderWorkerToNode(state, unit, node) {
  if (!unit || !unit.worker || !node || !node.isResourceNode) return false
  if (node.supply <= 0) return false

  const slot = claimGatherSlot(state, unit, node)
  if (slot === null) return false

  stopCommands(unit)
  unit.workerState = hasCargo(unit) ? 'deliver' : 'seek'
  return true
}

function moveToward(unit, target, deltaTime, arriveDistance = 1) {
  const deltaX = target.x - unit.x
  const deltaY = target.y - unit.y
  const distance = Math.hypot(deltaX, deltaY)
  if (distance <= arriveDistance) return true

  const step = unit.speed * deltaTime
  const travel = Math.min(step, distance - arriveDistance)
  if (travel <= 0) return true

  unit.x += (deltaX / distance) * travel
  unit.y += (deltaY / distance) * travel
  return distance - travel <= arriveDistance + EPSILON
}

function nearestNode(state, unit) {
  const nodes = (state.buildings || []).filter(
    building => building.isResourceNode && building.supply > 0,
  )
  return findNearest(nodes, unit)
}

function deposit(state, unit, storage) {
  let delivered = 0

  cargoTypes(unit).forEach((type) => {
    const amount = Math.min(
      unit.cargo[type],
      storageFreeSpace(storage, type),
    )
    if (amount <= EPSILON) return

    addResources(state, type, amount, storage.groupId ?? unit.groupId)
    storage.stored[type] = (storage.stored[type] || 0) + amount
    unit.cargo[type] -= amount
    delivered += amount

    if (unit.cargo[type] <= EPSILON) unit.cargo[type] = 0
  })

  if (delivered > 0) {
    state.economy.lastMessage =
      `Рабочий группы ${unit.groupId} доставил ${Math.round(delivered)} ед. на склад`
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
  state.economy.lastMessage =
    `Группа ${unit.groupId}: склад заполнен — ${remaining.map(resourceName).join(', ')}`
}

function updateWorker(state, unit, deltaTime) {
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
      state.economy.lastMessage =
        `Группа ${unit.groupId}: склад заполнен — ` +
        cargoTypes(unit).map(resourceName).join(', ')
      return
    }

    unit.deliverStorageId = storage.id
    if (moveToward(unit, deliveryPosition(storage, unit), deltaTime, 2)) {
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
    unit.workerState = 'deliver'
    return
  }

  unit.workerState = 'gather'
  if (!moveToward(unit, gatherPosition(node, unit.gatherSlot), deltaTime)) return

  const amount = Math.min(
    GATHER_RATE * deltaTime,
    node.supply,
    capacity - unit.cargo[node.resourceType],
  )

  if (amount <= 0) return

  unit.cargo[node.resourceType] += amount
  node.supply = Math.max(0, node.supply - amount)

  if (node.supply <= EPSILON) {
    node.supply = 0
    releaseNode(unit)
    unit.workerState = hasCargo(unit) ? 'deliver' : 'idle'
    return
  }

  if (unit.cargo[node.resourceType] >= capacity - EPSILON) {
    unit.workerState = 'deliver'
  }
}

function applyUnitSeparation(state) {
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
}

export function tickGathering(state, deltaTime) {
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

export function assignWorkerToNode(worker, node) {
  if (!worker || !node) return
  worker.worker = true
  worker.workerState = 'seek'
  worker.gatherNodeId = node.id
}

export function handleBuildingCommand(state, event) {
  const buildingId = event.buildingId ?? event.targetId
  const building = (state.buildings || []).find(item => item.id === buildingId)
  if (!building) return

  const unitIds = event.unitIds || []
  const handled = new Set()

  for (const unitId of unitIds) {
    const unit = findUnit(state, unitId)
    if (!unit || !unit.worker) continue

    ensureCargo(unit)

    if (building.isResourceNode) {
      if (building.supply <= 0) {
        ensureEconomyState(state).lastMessage = 'Объект добычи истощён'
      } else if (!orderWorkerToNode(state, unit, building)) {
        ensureEconomyState(state).lastMessage =
          `На объекте уже ${MAX_WORKERS_PER_NODE} рабочих`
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
        ensureEconomyState(state).lastMessage = 'Склад заполнен'
      }
      handled.add(unit.id)
    }
  }

  const rest = unitIds.filter(id => !handled.has(id))
  if (rest.length) {
    orderUnits(state, rest, {
      type: 'attack',
      targetType: 'building',
      targetId: building.id,
    }, event.append)
  }
}

export function nearestResourceNodeFor(state, position) {
  return nearestNode(state, position)
}
