import test from 'node:test'
import assert from 'node:assert/strict'
import { FACINGS } from '../src/game/facing.js'
import { renderModel } from '../src/game/model3d.js'
import { MODELS } from '../src/game/visuals.js'

const block = { part: 'body', f: [-0.2, 0.2], s: [-0.2, 0.2], z: [0, 1], bevel: 0.05 }
const kindsOf = (model, facing) => new Set(renderModel(model, facing).map((face) => face.kind))

test('лицом к зрителю (юг) видны перед, бока и верх, но не зад', () => {
  const kinds = kindsOf([block], 'south')
  assert.ok(kinds.has('front') && kinds.has('side') && kinds.has('top'))
  assert.ok(!kinds.has('back'))
})

test('спиной к зрителю (север) виден зад, но не перед', () => {
  const kinds = kindsOf([block], 'north')
  assert.ok(kinds.has('back') && kinds.has('side'))
  assert.ok(!kinds.has('front'))
})

test('боком (восток, запад) видны бока и верх, без переда и зада', () => {
  assert.deepEqual([...kindsOf([block], 'east')].sort(), ['side', 'top'])
  assert.deepEqual([...kindsOf([block], 'west')].sort(), ['side', 'top'])
})

test('по диагонали видны перед или зад вместе с боками', () => {
  assert.deepEqual([...kindsOf([block], 'southEast')].sort(), ['front', 'side', 'top'])
  assert.deepEqual([...kindsOf([block], 'northWest')].sort(), ['back', 'side', 'top'])
})

test('со срезанными углами в любой стороне видно не меньше трех боковых граней', () => {
  FACINGS.forEach((facing) => {
    const walls = renderModel([block], facing).filter((face) => face.kind !== 'top')
    assert.ok(walls.length >= 3, facing)
  })
})

test('накладка на лице видна только спереди', () => {
  const eyes = { part: 'eye', f: [0.2, 0.2], s: [-0.1, 0.1], z: [0.6, 0.7], only: ['front'] }
  assert.equal(renderModel([eyes], 'south').length, 1)
  assert.equal(renderModel([eyes], 'north').length, 0)
  assert.equal(renderModel([eyes], 'east').length, 0)
})

test('голова над телом рисуется после тела', () => {
  const head = { part: 'skin', f: [-0.1, 0.1], s: [-0.1, 0.1], z: [1, 1.2] }
  FACINGS.forEach((facing) => {
    const parts = renderModel([head, block], facing).map((face) => face.part)
    assert.ok(parts.lastIndexOf('body') < parts.indexOf('skin'), facing)
  })
})

test('у сужающейся кверху призмы бок виден и чуть со спины', () => {
  const cone = { ...block, top: 0.2 }
  // у прямой призмы, смотрящей на восток, задние срезы не видны, у сужающейся наклонены к зрителю
  assert.ok(renderModel([cone], 'east').length > renderModel([block], 'east').length)
})

const wallsOf = (faces) => faces.filter((face) => face.kind !== 'top')
const pointsOf = (face) => face.points.split(' ').map((point) => point.split(',').map((part) => Number(part)))

test('12-гранная призма: ровно одна передняя грань и много видимых боков с любой стороны', () => {
  const round = { part: 'body', sides: 12, f: [-0.2, 0.2], s: [-0.2, 0.2], z: [0, 1] }
  assert.equal(renderModel([round], 'south').filter((face) => face.kind === 'front').length, 1)
  FACINGS.forEach((facing) => assert.ok(wallsOf(renderModel([round], facing)).length >= 5, facing))
})

test('свое сечение: треугольник с ровной задней стороной виден сзади задней гранью', () => {
  const wedge = { part: 'dark', section: [[0.2, 0], [-0.1, 0.1], [-0.1, -0.1]], z: [0, 0.5] }
  const kinds = renderModel([wedge], 'north').map((face) => face.kind)
  assert.ok(kinds.includes('back'))
  assert.ok(!kinds.includes('front')) // спереди острый угол, ровной передней грани нет
})

test('сдвиг верха: верх скошенной назад призмы на экране уходит назад', () => {
  const straight = { part: 'body', f: [-0.1, 0.1], s: [-0.1, 0.1], z: [0, 1] }
  const leaning = { ...straight, shift: { f: -0.3, s: 0 } }
  const topX = (prism) => {
    const lid = renderModel([prism], 'east').find((face) => face.kind === 'top')
    return pointsOf(lid).reduce((sum, [x]) => sum + x, 0)
  }
  // смотрит на восток (вправо по экрану): назад - это влево
  assert.ok(topX(leaning) < topX(straight))
})

test('острие вниз: клык без верха, его самая нижняя точка - кончик', () => {
  const fang = { part: 'fang', f: [0, 0.04], s: [0, 0.04], z: [1, 0.8], top: 0 }
  const faces = renderModel([fang], 'south')
  assert.ok(faces.length > 0)
  assert.ok(!faces.some((face) => face.kind === 'top'))
  const lowest = Math.max(...faces.flatMap((face) => pointsOf(face)).map(([, y]) => y))
  // кончик на высоте 0.8 над точкой (0.02, 0.02) сечения: y на экране около -0.8 + сдвиг от глубины
  assert.ok(lowest > -0.8 && lowest < -0.7)
})

test('у всех персонажей глаза видны лицом к зрителю и не видны со спины', () => {
  const isEye = (face) => ['eye', 'wolf-eye'].includes(face.part) || (face.part === 'hair' && face.kind === 'front')
  Object.entries(MODELS).forEach(([type, model]) => {
    FACINGS.forEach((facing) => assert.ok(renderModel(model, facing).length > 0, `${type} ${facing}`))
    assert.ok(renderModel(model, 'south').some((face) => isEye(face)), type)
    assert.ok(!renderModel(model, 'north').some((face) => isEye(face)), type)
  })
})

test('фигурка стоит на земле: нижние точки на y = 0, верх выше', () => {
  const ys = renderModel([block], 'south')
    .flatMap((face) => face.points.split(' ').map((point) => Number(point.split(',')[1])))
  assert.ok(Math.max(...ys) > 0) // ближний край основания ниже точки персонажа
  assert.ok(Math.min(...ys) < -0.9) // верх на высоте около 1
})
