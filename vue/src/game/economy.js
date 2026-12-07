// Ресурсы хранятся отдельно у каждого клана. Все количества целочисленные.
export const RESOURCE_TYPES = Object.freeze({
  wood: 'Дерево',
  stone: 'Камень',
  ore: 'Руда',
  gold: 'Золото',
})

export const STARTING_RESOURCES = Object.freeze({ wood: 100, stone: 100, ore: 100, gold: 100 })

export const createResources = () => ({ ...STARTING_RESOURCES })

// Возвращаем новый баланс или null: изменение применяется целиком либо не применяется вовсе.
// Положительные значения - поступление, отрицательные - расход.
export const changeResources = (resources, delta) => {
  if (!resources || !delta || typeof delta !== 'object' || Array.isArray(delta)) return null
  const next = { ...resources }
  for (const [type, amount] of Object.entries(delta)) {
    if (!Object.hasOwn(RESOURCE_TYPES, type) || !Number.isSafeInteger(amount)) return null
    const total = next[type] + amount
    if (!Number.isSafeInteger(total) || total < 0) return null
    next[type] = total
  }
  return next
}
