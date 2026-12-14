// ресурсы: что добывают, объекты с запасом на карте и запасы клана
import { TERRAIN_TYPES } from './map.js'

// виды ресурсов, порядок здесь = порядок в интерфейсе
export const RESOURCES = { wood: 'Дерево', stone: 'Камень', game: 'Дичь', blood: 'Кровь' }

// объект на карте: ключ = вид ресурса, size - диаметр в клетках, amount - начальный запас
// запас кончился - объект исчезает; все стоят на суше
const LAND = TERRAIN_TYPES.LAND
export const RESOURCE_TYPES = {
  wood: { name: 'Лес', size: 1.8, amount: 200, color: '#3f6b4a', terrain: LAND },
  stone: { name: 'Каменоломня', size: 1.6, amount: 150, color: '#8a8f96', terrain: LAND },
  game: { name: 'Охотничьи угодья', size: 1.6, amount: 100, color: '#7a5a3a', terrain: LAND },
  blood: { name: 'Больница', size: 2, amount: 80, color: '#d0d4d8', terrain: LAND },
}

// с чем клан начинает партию
export const START_STOCK = { wood: 100, stone: 50, game: 20, blood: 20 }

// у каждого клана свой запас, копия, чтобы кланы не делили один объект
export const createStock = (stock = START_STOCK) => ({ ...stock })

export const scaleCost = (cost, count = 1) => Object.fromEntries(
  Object.entries(cost).map(([type, amount]) => [type, amount * count]),
)

export const canAfford = (stock, cost, count = 1) => Object.entries(cost)
  .every(([type, amount]) => (stock?.[type] ?? 0) >= amount * count)

export const spendResources = (stock, cost, count = 1) => {
  const total = scaleCost(cost, count)
  return Object.fromEntries(Object.keys(RESOURCES).map((type) => [
    type,
    (stock?.[type] ?? 0) - (total[type] ?? 0),
  ]))
}

export const costRows = (cost, count = 1) => Object.entries(cost).map(([type, amount]) => ({
  type,
  label: `${RESOURCES[type]} ${amount * count}`,
}))

export const costLabel = (cost, count = 1) => costRows(cost, count)
  .map((row) => row.label)
  .join(' · ')

// строки для интерфейса: название и сколько есть, в порядке RESOURCES
export const stockRows = (stock) => Object.entries(RESOURCES).map(([key, name]) => ({
  key,
  name,
  amount: stock?.[key] ?? 0,
}))
