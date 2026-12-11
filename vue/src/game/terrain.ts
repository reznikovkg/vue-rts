import { computed } from 'vue'
import { activeMap, world, gridSize, worldToScreen } from './map'

export type Terrain = 'land' | 'water'
const lake = { left: -400, right: 0, top: 80, bottom: 480 }

const cell = (value: number, extent: number) => Math.floor((value + extent / 2) / gridSize)
export const getTerrain = (x: number, y: number): Terrain => {
  const map = activeMap.value
  if (!map) return x >= lake.left && x <= lake.right && y >= lake.top && y <= lake.bottom ? 'water' : 'land'
  const col = Math.min(map.size - 1, cell(x, world.width))
  const row = Math.min(map.size - 1, cell(y, world.height))
  return map.water[row * map.size + col] ? 'water' : 'land'
}

export const overlapsWater = (left: number, top: number, right: number, bottom: number) => {
  if (!activeMap.value) return left < lake.right && right > lake.left && top < lake.bottom && bottom > lake.top
  for (let y = top + gridSize / 2; y < bottom; y += gridSize)
    for (let x = left + gridSize / 2; x < right; x += gridSize)
      if (getTerrain(x, y) === 'water') return true
  return false
}

const outline = (left: number, top: number, right: number, bottom: number) =>
  [[left, top], [right, top], [right, bottom], [left, bottom]].map(([x, y]) => {
    const p = worldToScreen(x, y)
    return p.x + ',' + p.y
  }).join(' ')

export const waterOutlines = computed(() => {
  const map = activeMap.value
  if (!map) return [outline(lake.left, lake.top, lake.right, lake.bottom)]
  return map.water.flatMap((wet, index) => {
    if (!wet) return []
    const x = index % map.size * gridSize - world.width / 2
    const y = Math.floor(index / map.size) * gridSize - world.height / 2
    return [outline(x, y, x + gridSize, y + gridSize)]
  })
})
