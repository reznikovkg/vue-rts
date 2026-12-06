import { createEmptySquareMap, containsPoint, TERRAIN_TYPES } from './map.js'
import { createGroups } from './groups.js'
import { BUILDING_TYPES, UNIT_TYPES, createBuilding, createUnit } from './entities.js'
import { canPlaceBuilding, canPlaceUnit, shipyardDirection, snapToGrid } from './placement.js'

export const newDraft = (size = 40) => ({ size, terrain: {}, groups: createGroups(2), objects: [] })
export const draftMap = draft => createEmptySquareMap(draft.size, draft.terrain)
const previewEntity = (object, id) => ({ ...object, id, hp: 1 })
export const editorEntities = draft => draft.objects.map(previewEntity)
export const addObject = (draft, kind, type, groupId, point) => {
  const map = draftMap(draft), entities = editorEntities(draft)
  if (!draft.groups.some(group => group.id === groupId)) throw new Error('Выберите клан')
  const position = kind === 'building' && BUILDING_TYPES[type] ? snapToGrid(type, point) : point
  const valid = kind === 'building' && BUILDING_TYPES[type] ? canPlaceBuilding(map, entities, type, position)
    : kind === 'unit' && UNIT_TYPES[type] && canPlaceUnit(map, entities, UNIT_TYPES[type], position)
  if (!valid) throw new Error('Место занято или не подходит по местности')
  const object = { kind, type, groupId, x: position.x, y: position.y }
  if (type === 'shipyard') object.direction = shipyardDirection(map, position)
  return { ...draft, objects: [...draft.objects, object] }
}
export const paintTerrain = (draft, point, terrain) => {
  const map = draftMap(draft)
  if (!containsPoint(map, point) || !Object.values(TERRAIN_TYPES).includes(terrain)) throw new Error('Недопустимая клетка')
  const key = `${Math.floor(point.x)},${Math.floor(point.y)}`
  const next = { ...draft, terrain: { ...draft.terrain } }
  if (terrain === TERRAIN_TYPES.LAND) delete next.terrain[key]
  else next.terrain[key] = terrain
  // Не меняем местность так, чтобы уже поставленный объект оказался на неверном типе клетки.
  const newMap = draftMap(next), entities = editorEntities(next)
  const valid = entities.every((entity, i) => {
    const others = entities.filter((_, j) => j !== i)
    return entity.kind === 'unit' ? canPlaceUnit(newMap, others, UNIT_TYPES[entity.type], entity) : canPlaceBuilding(newMap, others, entity.type, entity)
  })
  if (!valid) throw new Error('Сначала удалите объект, стоящий на этой местности')
  return next
}
export const removeObject = (draft, index) => ({ ...draft, objects: draft.objects.filter((_, i) => i !== index) })
export const instantiateObjects = draft => draft.objects.map(o => o.kind === 'building'
  ? createBuilding(o.type, o.x, o.y, o.groupId, o.direction)
  : createUnit(o.type, o.x, o.y, o.groupId))
