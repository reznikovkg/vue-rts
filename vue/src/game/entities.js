// объекты на карте: персонажи и здания
// характеристики лежат в таблицах: новый тип = новая строка, новое свойство = новое поле
// size - сторона квадрата в клетках (на экране ромб), скорость считается в клетках в секунду

import { TERRAIN_TYPES } from './map.js'
import { RESOURCE_TYPES } from './resources.js'
import { areAllied } from './groups.js'

export const KINDS = { UNIT: 'unit', BUILDING: 'building', RESOURCE: 'resource' }

// основной способ боя: ближний подходит вплотную, дальний стреляет издалека
export const COMBAT_TYPES = { MELEE: 'melee', RANGED: 'ranged' }

// у каждого две атаки: melee - вплотную, урон сразу; ranged - снарядом с дистанции range,
// projectileSpeed - клеток в секунду, ignores - типы, на которых дальняя атака не действует
export const UNIT_TYPES = {
  slow: {
    name: 'Оборотень', maxHp: 120, combat: COMBAT_TYPES.MELEE,
    melee: { name: 'Когти', attack: 18, attackSpeed: 1 },
    ranged: { name: 'Вой', attack: 2, attackSpeed: 0.5, range: 3, projectileSpeed: 6 },
    speed: 1.5, size: 0.8, sight: 6, color: '#3d6fb8', terrain: TERRAIN_TYPES.LAND,
    cost: { game: 5 },
  },
  fast: {
    name: 'Вампир', maxHp: 75, combat: COMBAT_TYPES.MELEE,
    melee: { name: 'Укус', attack: 11, attackSpeed: 2 },
    ranged: { name: 'Внушение боли', attack: 5, attackSpeed: 1, range: 4, projectileSpeed: 10 },
    speed: 7, size: 0.8, sight: 8, color: '#b8432f', terrain: TERRAIN_TYPES.LAND,
    gatherRate: 2, carryCapacity: 10, gathers: ['blood'], // крадет кровь из больницы
    cost: { blood: 5 },
  },
  worker: {
    name: 'Простой смертный', maxHp: 50, combat: COMBAT_TYPES.RANGED,
    melee: { name: 'Осиновый кол', attack: 4, attackSpeed: 1 },
    ranged: { name: 'Охотничье ружье', attack: 7, attackSpeed: 0.5, range: 5, projectileSpeed: 20 },
    speed: 2.5, size: 0.8, sight: 7, color: '#b58a54', terrain: TERRAIN_TYPES.LAND,
    gatherRate: 1, carryCapacity: 10, // единиц ресурса в секунду и за одну ходку
    gathers: ['wood', 'stone', 'game'], // кровь смертным не дают
    cost: { game: 3 },
  },
  swimmer: {
    name: 'Сирена', maxHp: 120, combat: COMBAT_TYPES.RANGED,
    melee: { name: 'Удар хвостом', attack: 14, attackSpeed: 1 },
    // сирена глуха к чужой песне: друг с другом сирены дерутся хвостами
    ranged: { name: 'Песня', attack: 10, attackSpeed: 1, range: 5, projectileSpeed: 8, ignores: ['swimmer'] },
    speed: 2, size: 0.8, sight: 7, color: '#e0c55a', terrain: TERRAIN_TYPES.WATER,
    cost: { wood: 5 },
  },
}

// здание size x size клеток; порядок здесь = порядок кнопок в панели стройки
// spawns - тип персонажа или список типов, которые здание создает (нет поля - никого не создает)
// новым зданиям пока задано базовое здоровье дома
// height - высота стен в клетках (для объемной картинки), buildTime - секунды стройки
// stores - склад: сюда сдают добычу, market - рынок для обмена ресурсов
// sight - радиус обзора в клетках от центра (у персонажей тоже), вышка видит дальше всех
export const BUILDING_TYPES = {
  tower: {
    name: 'Вышка', maxHp: 160, size: 1, height: 2.2, sight: 12,
    buildTime: 2, color: '#6f7d5c', cost: { wood: 10, stone: 5 },
  },
  house: {
    name: 'Хижина', maxHp: 160, size: 2, height: 1, sight: 5,
    buildTime: 2, color: '#8a6d4b', spawns: 'worker',
    cost: { wood: 15 },
  },
  storage: {
    name: 'Амбар', maxHp: 200, size: 3, height: 1.2, sight: 5,
    buildTime: 3, color: '#8a7048', stores: true,
    cost: { wood: 20, stone: 10 },
  },
  market: {
    name: 'Лавка в Форксе', maxHp: 200, size: 3, height: 0.4, sight: 5,
    buildTime: 4, color: '#9a6a4a', market: true,
    cost: { wood: 25, stone: 10 },
  },
  barracks: {
    name: 'Логово', maxHp: 160, size: 3, height: 1.3, sight: 6,
    buildTime: 3, color: '#6b5b7b', spawns: 'slow',
    cost: { wood: 15, stone: 5 },
  },
  castle: {
    name: 'Особняк', maxHp: 400, size: 4, height: 2.4, sight: 9,
    buildTime: 5, color: '#7d7f86', spawns: 'fast', stores: true,
    cost: { wood: 40, stone: 20, blood: 10 },
  },
  waterBase: {
    name: 'Скалы сирен', maxHp: 160, size: 3, height: 0.6, sight: 6,
    buildTime: 3, color: '#438a98', terrain: TERRAIN_TYPES.WATER,
    spawns: 'swimmer', cost: { wood: 15, stone: 5 },
  },
}

let nextId = 1

// target - текущая цель, path - следующие точки пути, repathDelay - пауза до следующей попытки обхода
export const createUnit = (type, x, y, groupId = 'group1') => ({
  id: nextId++, kind: KINDS.UNIT, type, groupId, x, y,
  hp: UNIT_TYPES[type].maxHp,
  target: null, path: [], repathDelay: 0,
  attackTargetId: null, // id цели для атаки
  attackCooldown: 0, // секунды до следующего удара
  shots: [], // снаряды дальней атаки в полете
})

export const createBuilding = (type, x, y, groupId = 'group1', direction = 'east') => ({
  id: nextId++, kind: KINDS.BUILDING, type, groupId, x, y, direction,
  hp: BUILDING_TYPES[type].maxHp,
})

// объект с ресурсом ничей: groupId нет, вместо здоровья запас amount
export const createResource = (type, x, y) => ({
  id: nextId++, kind: KINDS.RESOURCE, type, groupId: null, x, y,
  amount: RESOURCE_TYPES[type].amount,
})

// после загрузки сохранения новые id должны идти дальше загруженных
export const syncNextId = (entities) => {
  nextId = Math.max(nextId, ...entities.map((entity) => entity.id + 1))
}

// корпус вписан в круг, который используется при проверке столкновений
export const shipPoints = (x, y, size) => [
  [0.5, 0], [0.25, 0.3], [-0.35, 0.3], [-0.45, 0], [-0.35, -0.3], [0.25, -0.3],
].map(([dx, dy]) => `${x + dx * size},${y + dy * size}`).join(' ')

const TYPES = {
  [KINDS.UNIT]: UNIT_TYPES,
  [KINDS.BUILDING]: BUILDING_TYPES,
  [KINDS.RESOURCE]: RESOURCE_TYPES,
}

export const typeOf = (entity) => TYPES[entity.kind][entity.type]

export const isUnit = (entity) => entity.kind === KINDS.UNIT

export const isBuilding = (entity) => entity.kind === KINDS.BUILDING

export const isResource = (entity) => entity.kind === KINDS.RESOURCE

export const isGatherer = (entity) => isUnit(entity) && typeOf(entity).gatherRate > 0

// что может добывать: смертные - лес, камень и дичь, вампиры - только кровь
export const canGather = (unit, resource) =>
  isGatherer(unit) && typeOf(unit).gathers.includes(resource.type)

// мешает пройти: живой персонаж или здание, а также ресурс, пока он не выработан
export const isObstacle = (entity) => isResource(entity) ? entity.amount > 0 : entity.hp > 0

// здание достроено: у стартовых зданий progress нет, они готовы сразу
export const isBuilt = (entity) => (entity.progress ?? 1) >= 1

// ближайший к точке достроенный склад клана: туда добытчик несет ресурсы
const isStorage = (entity, groupId) =>
  isBuilding(entity) &&
  entity.hp > 0 &&
  entity.groupId === groupId &&
  !!BUILDING_TYPES[entity.type].stores &&
  isBuilt(entity)

export const nearestStorage = (entities, groupId, point) => {
  const distance = (entity) => Math.hypot(entity.x - point.x, entity.y - point.y)
  return entities
    .filter((entity) => isStorage(entity, groupId))
    .sort((a, b) => distance(a) - distance(b))[0] ?? null
}

// атаковать можно только живого противника, будь то персонаж или здание
export const canAttack = (unit, target, relations = []) =>
  !!unit && isUnit(unit) && unit.hp > 0 && !!target && target.hp > 0 &&
  unit.groupId !== target.groupId && !areAllied(relations, unit.groupId, target.groupId)

// сначала ищем фигуру под курсором, затем небольшой допуск вокруг нее
const HIT_PADDING = 0.35
const byDepth = (a, b) => a.x + a.y - (b.x + b.y)
const containsEntity = (entity, point, padding) => {
  const radius = typeOf(entity).size / 2 + padding
  const dx = Math.abs(entity.x - point.x)
  const dy = Math.abs(entity.y - point.y)
  if (isBuilding(entity)) return dx <= radius && dy <= radius
  return Math.hypot(dx, dy) <= radius
}

export const entityAtPoint = (entities, point) => {
  const units = entities.filter((entity) => entity.hp > 0 && isUnit(entity))
    .sort((a, b) => byDepth(a, b)).reverse()
  const buildings = entities.filter((entity) => entity.hp > 0 && isBuilding(entity))
    .sort((a, b) => byDepth(a, b)).reverse()
  const resources = entities.filter((entity) => isResource(entity))
    .sort((a, b) => byDepth(a, b)).reverse()
  const visible = [...units, ...buildings, ...resources]
  return visible.find((entity) => containsEntity(entity, point, 0))
    ?? visible.find((entity) => containsEntity(entity, point, HIT_PADDING))
    ?? null
}

// стартовая расстановка (здания стоят ровно по клеткам: центр + половина размера)
export const createStartEntities = () => [
  createBuilding('castle', -8, -8),
  createBuilding('house', 7, -5),
  createUnit('slow', -2, 2),
  createUnit('slow', 0, 3),
  createUnit('fast', 3, 1),
  createUnit('swimmer', 20, 0),
  createUnit('swimmer', 22, 0),
]

// шаг к цели за dt секунд: путь = скорость * dt, поэтому скорость не зависит от fps
// возвращает новые координаты, цель и остаток пути (цель null - дошел до конца)
export const stepToTarget = (unit, dt) => {
  const next = { x: unit.x, y: unit.y, target: unit.target, path: unit.path } // начинаем с текущего положения
  if (!unit.target) return next

  const dx = unit.target.x - unit.x
  const dy = unit.target.y - unit.y
  const dist = Math.hypot(dx, dy)
  const step = UNIT_TYPES[unit.type].speed * dt

  if (dist <= step) {
    // ближе шага - встаем ровно в точку и берем следующую из пути (нет ее - останавливаемся)
    next.x = unit.target.x
    next.y = unit.target.y
    next.target = unit.path[0] ?? null
    next.path = unit.path.slice(1)
  } else {
    // идем в сторону цели на длину шага
    next.x += (dx / dist) * step
    next.y += (dy / dist) * step
  }

  return next
}
