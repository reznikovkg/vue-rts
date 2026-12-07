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

// Цены за единицу. Настраиваются здесь, не в компонентах.
export const BUILDING_COSTS = {
  tower: { wood: 10, stone: 5 }, house: { wood: 15, stone: 5 },
  barracks: { wood: 20, stone: 10 }, castle: { wood: 35, stone: 30, gold: 10 },
  shipyard: { wood: 20, stone: 10 }, waterBase: { wood: 15, stone: 5 },
  warehouse: { wood: 15, stone: 5 },
}
export const UNIT_COSTS = {
  worker: { gold: 5 }, slow: { wood: 5, gold: 5 }, fast: { ore: 5, gold: 10 },
  swimmer: { wood: 5, gold: 5 }, boat: { wood: 5 }, ship: { wood: 10, ore: 5 },
  largeShip: { wood: 15, ore: 10 },
}
export const costDelta = (cost, count = 1) => Object.fromEntries(Object.entries(cost).map(([type, price]) => [type, -price * count]))
export const canAfford = (resources, cost, count = 1) => !!cost && Number.isSafeInteger(count) && count > 0 && !!changeResources(resources, costDelta(cost, count))
export const formatCost = (cost) => cost ? Object.entries(cost).map(([type, price]) => `${RESOURCE_TYPES[type]} ${price}`).join(', ') : ''
