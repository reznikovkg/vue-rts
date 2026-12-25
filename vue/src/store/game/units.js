import { createStorageRecord } from './resources'

export const CARRY_CAPACITY = 10

export const UNIT_ROLES = {
  melee: {
    role: 'melee',
    roleName: 'Мечник',
    attackType: 'melee',
    attackRange: 62,
    attackPower: 18,
    attackSpeed: 1.2,
    speed: 120,
    visionRadius: 5,
  },
  ranged: {
    role: 'ranged',
    roleName: 'Стрелок',
    attackType: 'ranged',
    attackRange: 190,
    attackPower: 8,
    attackSpeed: 0.8,
    speed: 105,
    visionRadius: 7,
  },
  worker: {
    role: 'worker',
    roleName: 'Рабочий',
    attackType: 'worker',
    attackRange: 0,
    attackPower: 0,
    attackSpeed: 1,
    speed: 100,
    visionRadius: 4,
    worker: true,
  },
}

export const getUnitRoleProfile = (role) => {
  return UNIT_ROLES[role] || UNIT_ROLES.melee
}

export const applyUnitRole = (unit, role) => {
  const profile = getUnitRoleProfile(role)

  unit.role = profile.role
  unit.roleName = profile.roleName
  unit.attackType = profile.attackType
  unit.attackRange = profile.attackRange
  unit.attackPower = profile.attackPower
  unit.attackSpeed = profile.attackSpeed
  unit.speed = profile.speed
  unit.visionRadius = profile.visionRadius

  if (profile.worker) {
    unit.worker = true
    if (!unit.cargo || typeof unit.cargo !== 'object') {
      unit.cargo = createStorageRecord(0)
    }
    if (typeof unit.carryCapacity !== 'number') {
      unit.carryCapacity = CARRY_CAPACITY
    }
    if (unit.workerState == null) unit.workerState = 'idle'
    if (!('gatherNodeId' in unit)) unit.gatherNodeId = null
    if (!('gatherSlot' in unit)) unit.gatherSlot = null
    if (!('deliverStorageId' in unit)) unit.deliverStorageId = null
  } else {
    delete unit.worker
  }

  return unit
}

export const createUnit = (id, groupId, x, y, role = 'melee') => {
  const unit = {
    id,
    type: 'unit',
    groupId,
    x,
    y,
    health: 100,
    maxHealth: 100,
    attackCooldown: 0,
    target: null,
    path: [],
    commandQueue: [],
    activeCommand: null,
    direction: 2,
  }

  return applyUnitRole(unit, role)
}

export const findUnit = (state, unitId) => {
  return state.units.find(unit => unit.id === unitId)
}
