import { createStock } from './resources.js'

// Группы независимы: любая группа может атаковать любую другую.
// группа - это клан: название по тотему, после восьмого тотемы идут по второму кругу с номером
const TOTEMS = ['Ворона', 'Волка', 'Рыси', 'Совы', 'Медведя', 'Лиса', 'Вепря', 'Змея']

// яркие цвета, чтобы кланы было видно на темной карте
const PALETTE = ['#e0565b', '#f0b445', '#e6edf3', '#4fd1c5', '#b48cff', '#a6e05a', '#ff8a3d', '#ff7eb6']

export const createGroup = (index) => {
  // Индекс начинается с 1; новые группы не требуют изменения логики игры.
  const totem = TOTEMS[(index - 1) % TOTEMS.length]
  const round = Math.ceil(index / TOTEMS.length)
  return {
    id: `group${index}`,
    name: `Клан ${totem}${round > 1 ? ` ${round}` : ''}`,
    color: PALETTE[index - 1] ?? `hsl(${(index * 137.508) % 360} 70% 66%)`,
    resources: createStock(), // запас клана: дерево, камень, руда, золото
  }
}

export const createGroups = (count) => Array.from({ length: count }, (_, index) => createGroup(index + 1))

// у всех объектов клана один цвет: персонажей и здания отличает форма
export const colorOf = (group) => group?.color ?? '#999999'

export const RELATIONS = { ALLIANCE: 'alliance', RIVALRY: 'rivalry' }

const connects = (relation, from, to) => relation.from === from && relation.to === to

export const areAllied = (relations, from, to) => relations.some((relation) =>
  relation.type === RELATIONS.ALLIANCE && (connects(relation, from, to) || connects(relation, to, from)))

export const isRival = (relations, from, to) => relations.some((relation) =>
  relation.type === RELATIONS.RIVALRY && connects(relation, from, to))

export const setRelation = (relations, from, to, type) => {
  const existing = relations.filter((relation) => {
    if (connects(relation, from, to)) return false
    if (connects(relation, to, from)) return type === RELATIONS.RIVALRY && relation.type === RELATIONS.RIVALRY
    return true
  })
  return [...existing, { from, to, type }]
}
