// Туман войны: что клан видит сейчас и что уже исследовал.
// Видимость хранится сеткой по клеткам карты: один байт на клетку, 1 - да, 0 - нет.
// Индекс клетки (x, y): (y - minY) * ширина + (x - minX), как строки слева направо, сверху вниз.

import { isBuilding, isResource, isUnit, typeOf } from './entities.js'
import { areAllied } from './groups.js'

export const gridSize = (map) => ({
  width: map.bounds.maxX - map.bounds.minX,
  height: map.bounds.maxY - map.bounds.minY,
})

export const createVisionGrid = (map) => {
  const { width, height } = gridSize(map)
  return new Uint8Array(width * height)
}

// индекс клетки, в которой лежит точка; за краем карты -1
export const cellIndex = (map, point) => {
  const { minX, minY } = map.bounds
  const { width, height } = gridSize(map)
  const x = Math.floor(point.x) - minX
  const y = Math.floor(point.y) - minY
  if (x < 0 || y < 0 || x >= width || y >= height) return -1
  return y * width + x
}

// чьими глазами смотрим: сам клан и его союзники видят одно и то же
export const viewerGroupIds = (groups, groupId, relations = []) => groups
  .map((group) => group.id)
  .filter((id) => id === groupId || areAllied(relations, groupId, id))

// кто дает обзор: живые персонажи и здания этих кланов (недостроенные тоже)
export const sightSources = (entities, groupIds) => entities.filter((entity) =>
  (isUnit(entity) || isBuilding(entity)) && entity.hp > 0 && groupIds.includes(entity.groupId))

// клетки, видимые прямо сейчас: центр клетки не дальше sight от центра объекта
export const computeVisible = (map, entities, groupIds) => {
  const visible = createVisionGrid(map)
  const { minX, minY, maxX, maxY } = map.bounds
  const { width } = gridSize(map)
  sightSources(entities, groupIds).forEach((entity) => {
    const sight = typeOf(entity).sight ?? 0
    const fromX = Math.max(minX, Math.floor(entity.x - sight))
    const toX = Math.min(maxX - 1, Math.floor(entity.x + sight))
    const fromY = Math.max(minY, Math.floor(entity.y - sight))
    const toY = Math.min(maxY - 1, Math.floor(entity.y + sight))
    for (let y = fromY; y <= toY; y++) {
      for (let x = fromX; x <= toX; x++) {
        if (Math.hypot(x + 0.5 - entity.x, y + 0.5 - entity.y) <= sight) {
          visible[(y - minY) * width + (x - minX)] = 1
        }
      }
    }
  })
  return visible
}

// исследованное только растет: дописываем в explored все видимые клетки
// возвращает true, если открылась хоть одна новая клетка (тогда стоит перерисовать туман)
export const addExplored = (explored, visible) => {
  let changed = false
  for (let i = 0; i < visible.length; i++) {
    if (visible[i] && !explored[i]) {
      explored[i] = 1
      changed = true
    }
  }
  return changed
}

// что запоминается: здания и ресурсы стоят на месте, поэтому их снимок остается верным, пока не увидим обратное
const isRemembered = (entity) => (isBuilding(entity) && entity.hp > 0) || isResource(entity)

// память о чужих зданиях и ресурсах: known = { [id]: снимок объекта, каким его видели в последний раз }
// видно сейчас - обновляем снимок; видим место, а объекта там нет (разрушен, выработан) - забываем;
// вне обзора снимок не трогаем: ни разрушение, ни новая постройка в тумане не видны
export const rememberObjects = (map, known, visible, entities, groupId) => {
  const present = new Map(entities.filter((entity) => isRemembered(entity)).map((entity) => [entity.id, entity]))
  Object.values(known).forEach((memo) => {
    if (!present.has(memo.id) && isEntityInGrid(map, visible, memo)) delete known[memo.id]
  })
  present.forEach((entity) => {
    if (entity.groupId !== groupId && isEntityInGrid(map, visible, entity)) known[entity.id] = { ...entity }
  })
}

// обзор всех кланов: { [groupId]: { visible, explored, known } }
// visible считается заново, explored и known копятся; у нового клана запись появляется пустой
// союзник делится обзором: пока союз в силе, его глаза открывают карту и нам
export const updateVision = (map, vision, groups, entities, relations = []) => {
  groups.forEach((group) => {
    vision[group.id] ??= { visible: createVisionGrid(map), explored: createVisionGrid(map), known: {} }
    const entry = vision[group.id]
    entry.visible = computeVisible(map, entities, viewerGroupIds(groups, group.id, relations))
    addExplored(entry.explored, entry.visible)
    rememberObjects(map, entry.known, entry.visible, entities, group.id)
  })
  return vision
}

// что клан видит на поле: свое и союзное - всегда, чужих персонажей - только в обзоре,
// чужие здания и ресурсы - по памяти: в обзоре живые, вне обзора снимок, каким видели в последний раз
export const seenObjects = (map, entities, entry, groupIds) => {
  const byId = new Map(entities.map((entity) => [entity.id, entity]))
  const isOwn = (entity) => groupIds.includes(entity.groupId)
  const units = entities.filter((entity) => isUnit(entity) && !isOwn(entity) && isEntityInGrid(map, entry.visible, entity))
  const remembered = Object.values(entry.known).filter((memo) => !isOwn(memo)).map((memo) => {
    const entity = byId.get(memo.id)
    return entity && isEntityInGrid(map, entry.visible, entity) ? entity : memo
  })
  return [...entities.filter((entity) => isOwn(entity)), ...units, ...remembered]
}

// сетка одним svg-путем: подряд идущие клетки строки склеиваем в полосу высотой 1
// так вместо тысяч квадратов выходит несколько сотен полос
export const gridPath = (map, grid) => {
  const { minX, minY } = map.bounds
  const { width, height } = gridSize(map)
  let path = ''
  for (let y = 0; y < height; y++) {
    let x = 0
    while (x < width) {
      if (!grid[y * width + x]) {
        x++
        continue
      }
      const start = x
      while (x < width && grid[y * width + x]) x++
      path += `M${minX + start} ${minY + y}h${x - start}v1h${start - x}Z`
    }
  }
  return path
}

// для сохранения: исследованное строкой из 0 и 1 (по символу на клетку) и снимки как есть;
// видимое не храним - после загрузки оно считается заново
export const packVision = (vision) => Object.fromEntries(Object.entries(vision).map(([groupId, entry]) => [
  groupId, { explored: entry.explored.join(''), known: entry.known },
]))

// обратно из сохранения; в старых сохранениях тумана нет - карта начнется скрытой
export const unpackVision = (map, saved = {}) => Object.fromEntries(Object.entries(saved).map(([groupId, entry]) => {
  const explored = createVisionGrid(map)
  for (let i = 0; i < Math.min(explored.length, entry.explored?.length ?? 0); i++) {
    if (entry.explored[i] === '1') explored[i] = 1
  }
  return [groupId, { visible: createVisionGrid(map), explored, known: entry.known ?? {} }]
}))

export const isPointInGrid = (map, grid, point) => {
  const index = cellIndex(map, point)
  return index >= 0 && grid[index] === 1
}

// здание видно, если видна хоть одна клетка под ним; остальные объекты - по клетке центра
export const isEntityInGrid = (map, grid, entity) => {
  if (!isBuilding(entity)) return isPointInGrid(map, grid, entity)
  const half = typeOf(entity).size / 2
  for (let y = Math.floor(entity.y - half); y < Math.ceil(entity.y + half); y++) {
    for (let x = Math.floor(entity.x - half); x < Math.ceil(entity.x + half); x++) {
      if (isPointInGrid(map, grid, { x: x + 0.5, y: y + 0.5 })) return true
    }
  }
  return false
}
