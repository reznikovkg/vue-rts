// направление взгляда персонажа: 8 сторон света на экране, север - вверх по экрану
// мир изометрический: ось x мира идет вправо-вниз, ось y влево-вниз (см. camera.js)

// по часовой стрелке от севера, через 45 градусов
export const FACINGS = ['north', 'northEast', 'east', 'southEast', 'south', 'southWest', 'west', 'northWest']

export const DEFAULT_FACING = 'south' // лицом к зрителю

const SECTOR = 360 / FACINGS.length

// угол на экране по часовой стрелке от "вверх", 0..360
// смещение в мире на экране: x = dx - dy, y = (dx + dy) / 2 (как в worldToScreen, без zoom)
export const screenAngle = (dx, dy) => {
  const degrees = (Math.atan2(dx - dy, -(dx + dy) / 2) * 180) / Math.PI
  return (degrees + 360) % 360
}

// смещение в мире -> одна из 8 сторон; без смещения - null (направление не меняется)
export const facingOf = (dx, dy) => {
  if (Math.hypot(dx, dy) < 1e-9) return null
  return FACINGS[Math.round(screenAngle(dx, dy) / SECTOR) % FACINGS.length]
}

// персонаж в точке from смотрит на точку to
export const facingTowards = (from, to) => facingOf(to.x - from.x, to.y - from.y)

// единичное направление в мире для стороны: север - (-1, -1), дальше через 45 градусов по часовой
// в мире стороны тоже идут через 45 градусов: север (-1, -1), северо-восток (0, -1), восток (1, -1) ...
export const facingVector = (facing) => {
  const angle = ((-135 + 45 * FACINGS.indexOf(facing)) * Math.PI) / 180
  return { x: Math.cos(angle), y: Math.sin(angle) }
}
