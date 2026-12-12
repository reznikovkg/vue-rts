import { shallowReactive } from 'vue'
import type { TileMap } from './map'
import { readDrafts, toScenario, type Draft } from './editor'
import type { ResourceStock } from './resources'
import { Unit, type UnitRole } from './Unit'
import { snapObject, type Building, type MapObject, type ResourceNode } from './occupancy'
import type { Terrain } from './terrain'
import { emptyStock } from './resources'

type UnitSetup = {
  x: number
  y: number
  group: number
  speed?: number
  terrain?: Terrain
  health?: number
  power?: number
  attackSpeed?: number
  role?: UnitRole
}

type ObjectSetup = (Omit<Building, 'id' | 'health' | 'maxHealth' | 'kind'> & { kind?: Building['kind'] })
  | Omit<ResourceNode, 'id'>

export type Scenario = {
  draftId?: string
  map?: TileMap
  player?: number
  reserves?: Record<number, ResourceStock>
  name: string
  description: string
  units: UnitSetup[]
  objects: ObjectSetup[]
  aggressiveGroups: number[]
}

const squad = (x: number, y: number, group: number, count: number, extra: Partial<UnitSetup> = {}) =>
  Array.from({ length: count }, (_, index) => ({
    x: x + (index % 2) * 60,
    y: y + Math.floor(index / 2) * 60,
    group,
    ...extra,
  }))

const presets: Scenario[] = [
  {
    name: 'Песочница',
    description: 'Четыре нации стоят на месте и ждут приказов.',
    units: [
      { x: 80, y: 80, group: 1, speed: 150 },
      { x: -240, y: -120, group: 1, speed: 110, role: 'archer' },
      { x: 360, y: -160, group: 2, speed: 190 },
      { x: -200, y: 280, group: 1, speed: 130, terrain: 'water' },
      { x: 0, y: -120, group: 1, role: 'worker' },
      ...squad(360, 240, 3, 2, { speed: 140 }),
      ...squad(-640, -160, 4, 3, { speed: 140 }),
    ],
    objects: [
      { x: 160, y: 80, size: 2, group: 1 },
      { x: 480, y: -280, size: 2, group: 2 },
      { x: 520, y: 360, size: 2, group: 3 },
      { x: -720, y: -240, size: 2, group: 4 },
      { x: 240, y: -80, size: 2, group: 1, kind: 'warehouse' },
      { x: -240, y: 0, size: 2, group: 1, kind: 'market' },
      { x: -180, y: -260, size: 1, kind: 'resource', resource: 'forest', remaining: 15 },
      { x: -20, y: -300, size: 1, kind: 'resource', resource: 'stone', remaining: 25 },
      { x: 140, y: -260, size: 1, kind: 'resource', resource: 'ore', remaining: 20 },
      { x: 300, y: -220, size: 1, kind: 'resource', resource: 'gold', remaining: 20 },
    ],
    aggressiveGroups: [],
  },
  {
    name: 'Встречный бой',
    description: 'Шесть быстрых бойцов против пяти крепких сходятся в центре и дерутся без участия игрока.',
    units: [
      ...squad(-760, -600, 1, 6, { speed: 170 }),
      ...squad(700, -600, 2, 5, { speed: 110, health: 130, power: 14 }),
    ],
    objects: [],
    aggressiveGroups: [1, 2],
  },
  {
    name: 'Оборона базы',
    description: 'Восемь врагов идут к базе игрока. У защитников меньше бойцов, но они сильнее.',
    units: [
      ...squad(640, -460, 1, 4, { speed: 150, power: 20, health: 140 }),
      ...squad(-1000, -900, 2, 8, { speed: 120 }),
    ],
    objects: [
      { x: 820, y: -620, size: 3, group: 1 },
    ],
    aggressiveGroups: [2],
  },
  {
    name: 'Все против всех',
    description: 'Три базы с отрядами нападают на ближайших врагов, пока не останется одна группа.',
    units: [
      ...squad(-880, -700, 1, 4, { speed: 140 }),
      ...squad(820, -700, 2, 4, { speed: 140 }),
      ...squad(820, 580, 3, 4, { speed: 140 }),
    ],
    objects: [
      { x: -1000, y: -800, size: 2, group: 1 },
      { x: 1000, y: -800, size: 2, group: 2 },
      { x: 1000, y: 800, size: 2, group: 3 },
    ],
    aggressiveGroups: [1, 2, 3],
  },
  {
    name: 'Мир наций',
    description: 'Шесть наций разной силы. Нажмите P, чтобы заключить союзы до начала боёв.',
    units: [
      ...squad(-880, -700, 1, 4), ...squad(-30, -760, 2, 6), ...squad(820, -700, 3, 3),
      ...squad(-880, 580, 4, 2), ...squad(-30, 640, 5, 5), ...squad(820, 580, 6, 3),
    ],
    objects: [
      { x: -1000, y: -800, size: 2, group: 1 }, { x: 0, y: -900, size: 2, group: 2 },
      { x: 1000, y: -800, size: 2, group: 3 }, { x: -1000, y: 800, size: 2, group: 4 },
      { x: 0, y: 800, size: 2, group: 5 }, { x: 1000, y: 800, size: 2, group: 6 },
    ],
    aggressiveGroups: [2, 3, 4, 5, 6],
  },
]

export const scenarios = shallowReactive([...presets])
export const refreshScenarios = (drafts: Draft[]) => {
  scenarios.splice(presets.length, scenarios.length - presets.length, ...drafts.map(toScenario))
}
try { refreshScenarios(readDrafts()) } catch { /* Built-in scenarios remain available without storage. */ }

export const createScenario = (scenario: Scenario) => {
  const units = scenario.units.map((setup, index) => {
    const unit = new Unit(index + 1, setup.x, setup.y, setup.speed ?? (setup.role === 'worker' ? 120 : 140),
      setup.terrain, setup.group, setup.role)
    unit.maxHealth = unit.health = setup.health ?? unit.health
    unit.power = setup.power ?? unit.power
    unit.attackSpeed = setup.attackSpeed ?? unit.attackSpeed
    return unit
  })
  const objects: MapObject[] = scenario.objects.map((setup, index) => {
    const location = snapObject(setup.x, setup.y, setup.size)
    if (setup.kind === 'resource') return { ...setup, ...location, id: index + 1 }
    const health = 150 * setup.size
    const building = {
      id: index + 1,
      ...location,
      size: setup.size,
      group: setup.group,
      maxHealth: health,
      health,
    }
    return setup.kind === 'warehouse'
      ? { ...building, kind: 'warehouse', stock: emptyStock() }
      : { ...building, kind: setup.kind ?? 'building' }
  })
  return { units, objects }
}
