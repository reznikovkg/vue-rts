// сохранения партии в localStorage: несколько слотов, в каждом полное состояние боя
// (карта, кланы с запасами, объекты, очередь приказов, союзы, туман войны) - с этого места игру можно продолжить

import { packVision } from './vision.js'

export const SLOT_COUNT = 3
const KEY = 'vue-rts-save-'

// что сохраняем; выбор, стройку и размер окна - нет, это не часть партии
const SAVED_FIELDS = [
  'map', 'groups', 'entities', 'events', 'nextEventId',
  'relations', 'council', 'diplomacyNotice',
  'phase', 'winnerGroupId', 'elapsedSeconds', 'buildGroupId', 'camera',
]

// localStorage может не быть (тесты в node) или он запрещен - тогда сохранений просто нет
const storage = () => globalThis.localStorage ?? null

export const readSave = (slot) => {
  try {
    return JSON.parse(storage()?.getItem(KEY + slot) ?? 'null')
  } catch {
    return null
  }
}

// полный снимок партии для слота, savedAt - когда сохранили
export const writeSave = (slot, state) => {
  const data = Object.fromEntries(SAVED_FIELDS.map((field) => [field, state[field]]))
  data.vision = packVision(state.vision ?? {}) // сетки тумана в JSON не ложатся, пишем строкой
  try {
    storage()?.setItem(KEY + slot, JSON.stringify({ ...data, savedAt: Date.now() }))
    return true
  } catch {
    return false // места не хватило или хранилище недоступно
  }
}

// для списка слотов хватает краткой сводки: когда сохранили, сколько шел бой, сколько кланов
export const readSummaries = () => Array.from({ length: SLOT_COUNT }, (_, slot) => {
  const save = readSave(slot)
  if (!save) return null
  return {
    savedAt: save.savedAt,
    elapsedSeconds: save.elapsedSeconds,
    clans: save.groups.length,
  }
})
