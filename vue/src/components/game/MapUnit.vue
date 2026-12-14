<template>
  <!-- маршрут и будущие точки видны только у выбранного персонажа -->
  <template v-if="selected">
    <!-- стрелка на земле: в какую из 8 сторон смотрит персонаж -->
    <polygon
      v-if="arrow"
      :points="arrow"
      class="map-unit__facing"
    />

    <polyline
      v-if="route"
      :points="route"
      class="map-unit__route"
    />

    <circle
      v-for="(point, index) in waypoints"
      :key="index"
      :cx="point.x"
      :cy="point.y"
      r="0.23"
      class="map-unit__waypoint"
    />

    <!-- красный пунктир - активный приказ атаки -->
    <line
      v-if="attackLine"
      v-bind="attackLine"
      class="map-unit__attack-line"
    />

    <!-- куда идет выбранный: квадрат в конце пути -->
    <rect
      v-if="finishBox"
      v-bind="finishBox"
      class="map-unit__target"
    />

  </template>

  <!-- персонаж - стоячая фигурка, корабль - корпус, вписанный в круг столкновений -->
  <g
    class="map-unit"
    :class="classes"
    :style="colorStyle"
    @mousedown.left.exact.stop="onSelect"
    @mousedown.left.shift.exact.stop="onToggle"
  >
    <polygon
      v-if="hull"
      :points="hull"
      class="map-unit__hull"
    />

    <g v-else :transform="place">
      <!-- модель уже повернута по facing, группа позы только анимирует -->
      <g class="map-unit__pose" :class="pose">
        <polygon
          v-for="(face, index) in faces"
          :key="index"
          v-bind="face"
        />
      </g>
    </g>
    <g v-if="isLeader" :transform="place">
      <path d="M-0.21 -1.52L-0.25 -1.77L-0.11 -1.66L0 -1.84L0.11 -1.66L0.25 -1.77L0.21 -1.52Z" class="map-unit__crown" />
    </g>
    <!-- мешок над головой: несет добычу на склад, цвет - какой ресурс -->
    <g v-if="cargoClass" :transform="place">
      <rect x="-0.18" y="-2.3" width="0.36" height="0.36" rx="0.08" class="map-unit__cargo" :class="cargoClass" />
    </g>
  </g>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useStore } from 'vuex'
import { shipPoints, UNIT_TYPES } from '@/game/entities'
import { ORDER_TYPES } from '@/game/events'
import { colorOf } from '@/game/groups'
import { DEFAULT_FACING, facingOf, facingTowards, facingVector } from '@/game/facing'
import { renderModel } from '@/game/model3d'
import { MODELS, toPoints, UPRIGHT } from '@/game/visuals'

const FINISH_SIZE = 0.5
const HIT_TIME = 200 // мс, вспышка при попадании

const props = defineProps({
  unit: { type: Object, required: true },
  actions: { type: Object, required: true },
})

const store = useStore()
const type = computed(() => UNIT_TYPES[props.unit.type])
const group = computed(() => store.getters['game/getGroup'](props.unit.groupId))
const isLeader = computed(() => store.getters['game/getGroupLeader'](props.unit.groupId)?.id === props.unit.id)
const selected = computed(() => store.getters['game/isSelected'](props.unit.id))
const classes = computed(() => ({ 'map-unit--selected': selected.value }))
const orders = computed(() => store.getters['game/getUnitEvents'](props.unit.id))
const colorStyle = computed(() => ({ '--color': colorOf(group.value) }))
const hull = computed(() => (type.value.ship ? shipPoints(props.unit.x, props.unit.y, type.value.size) : null))

// фигурка стоит в точке персонажа, размер по size (модели сделаны для 0.8)
const place = computed(() => `translate(${props.unit.x} ${props.unit.y}) ${UPRIGHT} scale(${type.value.size / 0.8})`)

// куда смотрит, одна из 8 сторон: на цель атаки, иначе куда шел последний раз
// сдвиг меряем от точки прошлого поворота: мелкие толчки соседей направление не меняют,
// а медленный шаг за много кадров все равно накопится
const MIN_STEP = 0.05
const lastFacing = ref(DEFAULT_FACING)
let anchor = { x: props.unit.x, y: props.unit.y }
watch(() => [props.unit.x, props.unit.y], ([x, y]) => {
  if (Math.hypot(x - anchor.x, y - anchor.y) < MIN_STEP) return
  lastFacing.value = facingOf(x - anchor.x, y - anchor.y) ?? lastFacing.value
  anchor = { x, y }
})
const enemy = computed(() => findEntity(props.unit.attackTargetId))
const facing = computed(() => (enemy.value && facingTowards(props.unit, enemy.value)) || lastFacing.value)

// объемная модель: видимые грани для текущей стороны, вид грани задает тень
const faces = computed(() => renderModel(MODELS[props.unit.type] ?? [], facing.value)
  .map(({ part, kind, points }) => ({ points, class: [`map-unit__${part}`, `map-unit__face--${kind}`] })))

// стрелка-шеврон у ног: острие впереди на краю круга персонажа
const arrow = computed(() => {
  if (hull.value) return null
  const radius = type.value.size / 2 + 0.15
  const forward = facingVector(facing.value)
  const right = { x: -forward.y, y: forward.x }
  const at = (f, s) => ({ x: props.unit.x + forward.x * f + right.x * s, y: props.unit.y + forward.y * f + right.y * s })
  return toPoints([at(radius + 0.3, 0), at(radius, 0.22), at(radius + 0.08, 0), at(radius, -0.22)])
})

// попадание: здоровье упало - короткая вспышка
const hit = ref(false)
watch(() => props.unit.hp, (now, before) => {
  if (now >= before) return
  hit.value = true
  setTimeout(() => (hit.value = false), HIT_TIME)
})

const cargoClass = computed(() => props.unit.cargo && `map-unit__cargo--${props.unit.cargo.type}`)
const gathering = computed(() => orders.value[0]?.type === ORDER_TYPES.GATHER)

// поза: идет, бьет (стоит рядом с целью или добывает) или вспыхивает от удара
const pose = computed(() => ({
  'map-unit__pose--walk': !!props.unit.target,
  'map-unit__pose--strike': (!!enemy.value || gathering.value) && !props.unit.target,
  'map-unit__pose--hit': hit.value,
}))

// цели приказов ищем среди видимого: линии и поворот не должны выдавать врага в тумане
const findEntity = (id) => store.getters['game/getSeenById'].get(id)

const attackTarget = computed(() => {
  const order = orders.value[0]
  return order?.type === ORDER_TYPES.ATTACK ? findEntity(order.targetId) : null
})
const attackLine = computed(() => attackTarget.value && {
  x1: props.unit.x, y1: props.unit.y, x2: attackTarget.value.x, y2: attackTarget.value.y,
})

const finish = computed(() => (orders.value[0]?.type === 'move' ? orders.value[0].target : null))
const finishBox = computed(() => finish.value && {
  x: finish.value.x - FINISH_SIZE / 2, y: finish.value.y - FINISH_SIZE / 2, width: FINISH_SIZE, height: FINISH_SIZE,
})

// текущий путь в обход зданий, затем точки следующих приказов из очереди
const routePoints = computed(() => {
  const active = props.unit.activeEventId === orders.value[0]?.id
  const path = active && props.unit.target ? [props.unit.target, ...props.unit.path] : []
  const queued = orders.value.slice(path.length ? 1 : 0, 8)
    .map((order) => (order.type === 'move' ? order.target : findEntity(order.targetId)))
    .filter((point) => Boolean(point))
  return [...path, ...queued]
})
const route = computed(() => routePoints.value.length && toPoints([props.unit, ...routePoints.value]))
const waypoints = computed(() => routePoints.value.slice(1))

const onSelect = () => props.actions.select(props.unit.id)
const onToggle = () => props.actions.toggleSelected(props.unit.id)
</script>

<style scoped lang="scss">
@use '@/assets/game-ui' as ui;

.map-unit {
  stroke: rgba(0, 0, 0, 0.6);
  cursor: pointer;

  * {
    vector-effect: non-scaling-stroke;
  }

  &--selected {
    stroke: #fff;
    stroke-width: 2;
  }

  // цвета частей фигурки: --fill - основной цвет, от него считаются тени граней объемной модели
  &__body,
  &__dark,
  &__wood,
  &__pale,
  &__skin,
  &__hair,
  &__fang {
    fill: var(--fill);
  }

  &__body {
    --fill: var(--color);
  }

  &__crown {
    fill: #f0c67b;
    pointer-events: none;
  }

  &__cargo {
    pointer-events: none;

    @each $name, $color in ui.$resources {
      &--#{$name} {
        fill: $color;
      }
    }
  }

  &__dark {
    --fill: color-mix(in srgb, var(--color) 55%, #111);
  }

  &__hull {
    fill: color-mix(in srgb, var(--color) 45%, #6b4a2c);
  }

  &__wood {
    --fill: #6b4a2c;
  }

  &__pale {
    --fill: #ece8e1;
  }

  &__skin {
    --fill: #d8b18c;
  }

  &__hair {
    --fill: #1b1b22;
  }

  &__fang {
    --fill: #f6f3ea;
  }

  // тени граней объемной модели: свет сверху и спереди, зад темнее всего
  &__face {
    &--top {
      fill: color-mix(in srgb, var(--fill) 80%, #fff);
    }

    &--side {
      fill: color-mix(in srgb, var(--fill) 78%, #000);
    }

    &--back {
      fill: color-mix(in srgb, var(--fill) 60%, #000);
    }
  }

  &__lining {
    fill: #8c1426;
  }

  &__eye {
    fill: #ff3b3b;
    stroke: none;
  }

  &__wolf-eye {
    fill: #ffd23f;
    stroke: none;
  }

  // анимации позы: сдвиги в единицах фигурки, точка (0, 0) - ноги
  &__pose {
    &--walk {
      animation: walk 0.36s ease-in-out infinite alternate;
    }

    &--strike {
      animation: strike 0.5s ease-in-out infinite;
    }

    &--hit {
      filter: brightness(2.4);
    }
  }

  &__facing {
    fill: #fff;
    stroke: rgba(0, 0, 0, 0.6);
    vector-effect: non-scaling-stroke;
    pointer-events: none;
  }

  &__route,
  &__waypoint,
  &__attack-line,
  &__target {
    vector-effect: non-scaling-stroke;
    pointer-events: none;
  }

  &__route {
    fill: none;
    stroke: rgba(255, 255, 255, 0.6);
    stroke-dasharray: 4 3;
  }

  &__waypoint {
    fill: rgba(17, 22, 27, 0.75);
    stroke: #fff;
    stroke-width: 2;
  }

  &__attack-line {
    stroke: #f17777;
    stroke-width: 2;
    stroke-dasharray: 5 4;
  }

  &__target {
    fill: none;
    stroke: #fff;
    stroke-dasharray: 3 2;
  }
}

// шаг: фигурка подпрыгивает и чуть качается
@keyframes walk {
  from {
    transform: translateY(0) rotate(-3deg);
  }

  to {
    transform: translateY(-0.08px) rotate(3deg);
  }
}

// удар: выпад вперед и назад
@keyframes strike {
  0%,
  100% {
    transform: none;
  }

  40% {
    transform: translateX(0.2px) rotate(8deg);
  }
}
</style>
