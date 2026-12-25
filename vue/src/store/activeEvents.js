// Снимок и восстановление активных событий: очередь, движение, добыча, статусы.
import { createStorageRecord, RESOURCE_TYPES } from './game/resources'

const clone = (value) => {
  if (value == null) return value
  return JSON.parse(JSON.stringify(value))
}

export const captureActiveEvents = (store) => {
  const game = store.state.game || {}
  const events = store.state.events || {}

  return {
    capturedAt: Date.now(),
    queue: clone(events.queue || []),
    nextId: events.nextId || 1,
    units: (game.units || []).map(unit => ({
      id: unit.id,
      activeCommand: clone(unit.activeCommand),
      commandQueue: clone(unit.commandQueue || []),
      path: clone(unit.path || []),
      target: clone(unit.target),
      attackCooldown: unit.attackCooldown,
      worker: Boolean(unit.worker),
      role: unit.role,
      workerState: unit.workerState,
      gatherNodeId: unit.gatherNodeId,
      gatherSlot: unit.gatherSlot,
      deliverStorageId: unit.deliverStorageId,
      cargo: clone(unit.cargo),
      carryCapacity: unit.carryCapacity,
    })),
  }
}

export const restoreActiveEvents = (store, snapshot) => {
  if (!snapshot) return

  // Восстанавливаем очередь событий.
  const events = store.state.events
  if (events) {
    events.queue = (snapshot.queue || []).map(event => ({ ...event }))
    events.nextId = snapshot.nextId || 1
  }

  // Восстанавливаем таймеры, движение, добычу и статусы персонажей.
  ;(snapshot.units || []).forEach((saved) => {
    const unit = (store.state.game.units || []).find(item => item.id === saved.id)
    if (!unit) return

    unit.activeCommand = saved.activeCommand ? { ...saved.activeCommand } : null
    unit.commandQueue = (saved.commandQueue || []).map(command => ({ ...command }))
    unit.path = (saved.path || []).map(point => ({ ...point }))
    unit.target = saved.target ? { ...saved.target } : null

    if (saved.attackCooldown != null) unit.attackCooldown = saved.attackCooldown
    if (saved.role != null) unit.role = saved.role
    if ('worker' in saved) unit.worker = Boolean(saved.worker)
    if (saved.workerState != null) unit.workerState = saved.workerState
    if (saved.gatherNodeId !== undefined) unit.gatherNodeId = saved.gatherNodeId
    if (saved.gatherSlot !== undefined) unit.gatherSlot = saved.gatherSlot
    if (saved.deliverStorageId !== undefined) {
      unit.deliverStorageId = saved.deliverStorageId
    }
    if (saved.cargo && typeof saved.cargo === 'object') {
      unit.cargo = { ...createStorageRecord(0), ...clone(saved.cargo) }
    } else {
      const legacy = Number(saved.carrying || 0)
      if (legacy > 0) {
        const cargo = { ...createStorageRecord(0) }
        const type = RESOURCE_TYPES[saved.carryType] ? saved.carryType : 'wood'
        cargo[type] = Math.min(legacy, saved.carryCapacity || 10)
        unit.cargo = cargo
      }
    }
    if (saved.carryCapacity != null) unit.carryCapacity = saved.carryCapacity
  })

  // Форсируем пересчёт тумана после загрузки (если модуль подключён).
  if (store.state.game.fog) {
    store.state.game.fog.version = (store.state.game.fog.version || 0) + 1
  }
}
