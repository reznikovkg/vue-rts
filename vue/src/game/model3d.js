// объемные модели персонажей: фигурка собирается из призм, поворачивается в одну из 8 сторон
// и рисуется видимыми гранями
//
// оси модели: f - вперед (куда смотрит персонаж), s - вправо, z - вверх, (0, 0, 0) - точка на земле
// призма: { part, f: [от, до], s: [от, до], z: [низ, верх], ...форма }
//   part - кусок фигурки, от него цвет
// форма сечения (одно из):
//   по умолчанию - прямоугольник f x s, bevel - срез углов (восьмиугольник)
//   sides: n - правильный n-угольник, вписанный в f x s (почти круг при 12 и больше)
//   section: [[f, s], ...] - свое выпуклое сечение по часовой стрелке (f вверх, s вправо); f и s тогда не нужны
// изменение по высоте:
//   top - сужение верха к оси, 1 - без сужения, 0 - острие (конус, пирамида)
//   shift: { f, s } - сдвиг верха (скошенная призма: развевающийся плащ, торчащий угол)
//   z: [верх, низ] - если первое больше второго, призма растет вниз (острие вниз: клыки, когти)
// only: [виды] - рисовать только грани этих видов (накладки: глаза только спереди)
// вид грани: front - перед, back - зад, side - бок, top - верх

import { facingVector } from './facing.js'

// к зрителю: вниз по экрану и сверху - рост x, y мира и высоты
const VIEWER = { x: 1, y: 1, z: 1 }
// перед и зад - грани, чья нормаль почти вдоль f
const STRAIGHT = 0.9

const sub = (a, b) => ({ f: a.f - b.f, s: a.s - b.s, z: a.z - b.z })
const cross = (a, b) => ({ f: a.s * b.z - a.z * b.s, s: a.z * b.f - a.f * b.z, z: a.f * b.s - a.s * b.f })
const dot = (a, b) => a.f * b.f + a.s * b.s + a.z * b.z

// поворот осей модели в мир: f - по направлению взгляда, s - вправо от него
const placer = (facing) => {
  const forward = facingVector(facing)
  const right = { x: -forward.y, y: forward.x }
  return ({ f, s, z }) => ({ x: f * forward.x + s * right.x, y: f * forward.y + s * right.y, z })
}

// точка мира с высотой -> координаты стоячей фигурки (как у FIGURES внутри UPRIGHT):
// x - вправо по экрану, y - вниз, высота поднимает вверх
const project = (p) => ({ x: p.x - p.y, y: (p.x + p.y) / 2 - p.z })

// сечение по часовой стрелке, если смотреть сверху (f вверх, s вправо)
const sectionOf = (prism) => {
  if (prism.section) return prism.section.map(([f, s]) => ({ f, s }))
  const [f1, f2] = prism.f
  const [s1, s2] = prism.s
  if (prism.sides) {
    // n-угольник в эллипсе: одна грань смотрит ровно вперед
    const cf = (f1 + f2) / 2
    const cs = (s1 + s2) / 2
    return Array.from({ length: prism.sides }, (_, i) => {
      const angle = ((i - 0.5) * 2 * Math.PI) / prism.sides
      return { f: cf + ((f2 - f1) / 2) * Math.cos(angle), s: cs + ((s2 - s1) / 2) * Math.sin(angle) }
    })
  }
  const c = Math.min(prism.bevel ?? 0, (f2 - f1) / 2, (s2 - s1) / 2)
  return [
    [f2, s1 + c], [f2, s2 - c], [f2 - c, s2], [f1 + c, s2],
    [f1, s2 - c], [f1, s1 + c], [f1 + c, s1], [f2 - c, s1],
  ].map(([f, s]) => ({ f, s }))
}

const kindOf = (nf) => {
  if (nf > STRAIGHT) return 'front'
  if (nf < -STRAIGHT) return 'back'
  return 'side'
}

// все грани призмы в осях модели: бока по ребрам сечения и верх (низ никогда не виден)
const facesOf = (prism) => {
  const [z1, z2] = prism.z
  const top = prism.top ?? 1
  const shift = { f: 0, s: 0, ...prism.shift }
  const base = sectionOf(prism)
  const center = {
    f: base.reduce((sum, p) => sum + p.f, 0) / base.length,
    s: base.reduce((sum, p) => sum + p.s, 0) / base.length,
  }
  const low = base.map((p) => ({ ...p, z: z1 }))
  const high = base.map((p) => ({
    f: center.f + (p.f - center.f) * top + shift.f,
    s: center.s + (p.s - center.s) * top + shift.s,
    z: z2,
  }))

  const sides = base.flatMap((p, i) => {
    const j = (i + 1) % base.length
    const edge = sub(low[j], low[i])
    const length = Math.hypot(edge.f, edge.s)
    if (length < 1e-9) return [] // срез нулевой - ребра нет
    // наружу в сечении для обхода по часовой: (ds, -df)
    const outward = { f: edge.s / length, s: -edge.f / length, z: 0 }
    // настоящая нормаль грани с учетом сужения и сдвига, развернутая наружу
    const up = sub(high[i], low[i])
    const normal = cross(edge, up)
    const out = dot(normal, outward) >= 0 ? normal : { f: -normal.f, s: -normal.s, z: -normal.z }
    return [{ kind: kindOf(outward.f), out, points: [low[i], low[j], high[j], high[i]] }]
  })
  // верх есть, если призма не сходится в острие; у растущей вниз он смотрит вниз
  const lid = top > 0 ? [{ kind: 'top', out: { f: 0, s: 0, z: Math.sign(z2 - z1) }, points: high }] : []
  return [...sides, ...lid].filter(({ kind }) => !prism.only || prism.only.includes(kind))
}

const centerOf = (prism) => {
  const base = sectionOf(prism)
  return {
    f: base.reduce((sum, p) => sum + p.f, 0) / base.length,
    s: base.reduce((sum, p) => sum + p.s, 0) / base.length,
    z: (prism.z[0] + prism.z[1]) / 2,
  }
}

// грань видна, если ее нормаль (уже в мире) смотрит на зрителя
const isVisible = (out) => out.x * VIEWER.x + out.y * VIEWER.y + out.z * VIEWER.z > 1e-9

const round = (value) => Math.round(value * 1000) / 1000
const toPoints = (points) => points.map((p) => `${round(p.x)},${round(p.y)}`).join(' ')

// модель + сторона -> видимые грани [{ part, kind, points }] в порядке рисования, дальние первыми
// призмы выпуклые: их видимые грани друг друга не перекрывают, по глубине сортируем только призмы
export const renderModel = (model, facing) => {
  const place = placer(facing)
  const depthOf = (p) => p.x * VIEWER.x + p.y * VIEWER.y + p.z * VIEWER.z
  return model
    .map((prism) => ({ prism, depth: depthOf(place(centerOf(prism))) }))
    .sort((p, q) => p.depth - q.depth)
    .flatMap(({ prism }) => facesOf(prism)
      .map((face) => ({ ...face, out: place(face.out) }))
      .filter((face) => isVisible(face.out))
      .map((face) => ({
        part: prism.part,
        kind: face.kind,
        points: toPoints(face.points.map((point) => project(place(point)))),
      })))
}
