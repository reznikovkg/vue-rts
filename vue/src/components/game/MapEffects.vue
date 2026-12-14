<template>
  <!-- эффекты поверх объектов, в координатах мира; на игру не влияют, только картинка -->
  <g class="map-effects">
    <!-- удары: штрихи летят от атакующего к цели, пока он бьет -->
    <line
      v-for="strike in strikes"
      :key="strike.id"
      v-bind="strike.line"
      class="map-effects__strike"
    />

    <!-- дальние атаки: снаряд летит от стрелка к цели, вид зависит от того, кто стреляет -->
    <circle
      v-for="shot in shots"
      :key="shot.id"
      v-bind="shot.circle"
      class="map-effects__shot"
    />

    <!-- погибшие: вспышка цвета группы, расходится и гаснет -->
    <circle
      v-for="death in deaths"
      :key="death.id"
      v-bind="death.circle"
      class="map-effects__death"
    />

    <!-- куда отдан приказ: расходящееся кольцо, красное - атака -->
    <circle
      v-for="marker in markers"
      :key="marker.id"
      v-bind="marker.circle"
      class="map-effects__marker"
    />
  </g>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useStore } from 'vuex'
import { screenToWorld } from '@/game/camera'
import { distanceToTarget, meleeReach } from '@/game/combat'
import { isUnit, typeOf } from '@/game/entities'
import { colorOf } from '@/game/groups'
import { PHASES } from '@/store/game'

const EFFECT_TIME = 700 // мс, столько же длится css-анимация
const MARKER_RADIUS = 0.7
// снаряд по типу стрелка: r - радиус на вылете, grow - на сколько расходится к цели
// пуля смертного не растет, вой, внушение и песня расходятся кольцом
const SHOT_LOOKS = {
  slow: { r: 0.15, grow: 0.3 },
  fast: { r: 0.12, grow: 0.15 },
  worker: { r: 0.06, grow: 0 },
  swimmer: { r: 0.12, grow: 0.35 },
}

const store = useStore()
const markers = ref([])
const deaths = ref([])
let nextId = 1

const entities = computed(() => store.state.game.entities)
const seenById = computed(() => store.getters['game/getSeenById'])
const isPointVisible = (point) => store.getters['game/isPointVisible'](point)

// эффект живет EFFECT_TIME и сам удаляется из списка
const addEffect = (list, effect) => {
  const id = nextId++
  list.value = [...list.value, { id, ...effect }]
  setTimeout(() => {
    list.value = list.value.filter((item) => item.id !== id)
  }, EFFECT_TIME)
}

const addMarker = (point, className) => {
  addEffect(markers, { circle: { cx: point.x, cy: point.y, r: MARKER_RADIUS, class: className } })
}

// приказ идти: кольцо там, куда кликнули, если есть кого вести
const onMove = ({ point }) => {
  const hasUnits = store.getters['game/getSelected'].some((unit) => isUnit(unit))
  if (!hasUnits) return
  const { camera, viewport } = store.state.game
  addMarker(screenToWorld(camera, viewport, point), 'map-effects__marker--move')
}

// приказ атаковать: красное кольцо на цели
const onAttack = ({ targetId }) => {
  const target = seenById.value.get(targetId)
  if (target) addMarker(target, 'map-effects__marker--attack')
}

// кто пропал из списка за кадр - погиб; при загрузке сценария вспышек не нужно
// гибель в тумане не показываем: о ней не должно быть известно
watch(entities, (now, before) => {
  if (store.state.game.phase === PHASES.READY) return
  const aliveIds = new Set(now.map((entity) => entity.id))
  const isVisible = (entity) => store.getters['game/isEntityVisible'](entity)
  before.filter((entity) => !aliveIds.has(entity.id) && isVisible(entity)).forEach((entity) => {
    const color = colorOf(store.getters['game/getGroup'](entity.groupId))
    addEffect(deaths, { circle: { cx: entity.x, cy: entity.y, r: typeOf(entity).size / 2, fill: color } })
  })
})

// атакующий вплотную к цели (уже не идет к ней) - рисуем удары ближнего боя; удар в тумане не виден
const strikes = computed(() => {
  const byId = new Map(entities.value.map((entity) => [entity.id, entity]))
  return entities.value
    .filter((unit) => isUnit(unit) && seenById.value.has(unit.id))
    .filter((unit) => unit.attackTargetId !== null && !unit.target && byId.has(unit.attackTargetId))
    .filter((unit) => distanceToTarget(unit, byId.get(unit.attackTargetId)) <= meleeReach(unit) + 1e-6)
    .map((unit) => {
      const target = byId.get(unit.attackTargetId)
      return { id: unit.id, line: { x1: unit.x, y1: unit.y, x2: target.x, y2: target.y } }
    })
})

// снаряд между стрелком и целью: progress 0 - вылетел, 1 - долетел
// виден, если виден стрелок или сам снаряд уже в зоне обзора: откуда прилетело - видно, кто стрелял - нет
const shots = computed(() => {
  const byId = new Map(entities.value.map((entity) => [entity.id, entity]))
  return entities.value.filter((unit) => isUnit(unit)).flatMap((unit) => (unit.shots ?? [])
    .filter((shot) => byId.has(shot.targetId))
    .map((shot) => {
      const target = byId.get(shot.targetId)
      const progress = 1 - (shot.time / shot.flight || 0)
      const look = SHOT_LOOKS[unit.type]
      return {
        id: shot.id,
        shooterSeen: seenById.value.has(unit.id),
        circle: {
          cx: unit.x + (target.x - unit.x) * progress,
          cy: unit.y + (target.y - unit.y) * progress,
          r: look.r + look.grow * progress,
          class: `map-effects__shot--${unit.type}`,
        },
      }
    })
    .filter((shot) => shot.shooterSeen || isPointVisible({ x: shot.circle.cx, y: shot.circle.cy })))
})

// callbacks стора показывают маркеры приказов; при уходе с поля отписываемся
const unsubscribe = store.subscribeAction(({ type, payload }) => {
  if (type === 'game/moveSelected') onMove(payload)
  if (type === 'game/attackSelected') onAttack(payload)
})
onBeforeUnmount(() => unsubscribe())
</script>

<style scoped lang="scss">
.map-effects {
  pointer-events: none;

  circle {
    transform-box: fill-box;
    transform-origin: center;
    vector-effect: non-scaling-stroke;
  }

  &__strike {
    stroke: #ffe08a;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-dasharray: 3 12;
    vector-effect: non-scaling-stroke;
    animation: strike 0.35s linear infinite;
  }

  // снаряды: пуля - точка, остальное - кольца
  &__shot {
    fill: none;
    stroke-width: 2;
    vector-effect: non-scaling-stroke;

    &--slow {
      stroke: rgba(220, 220, 230, 0.35); // вой едва заметен, как и его урон
    }

    &--fast {
      stroke: #d0313a;
    }

    &--worker {
      fill: #2b2b2b;
      stroke: #ffe08a;
      stroke-width: 1;
    }

    &--swimmer {
      stroke: #7fd8ff;
    }
  }

  &__death {
    stroke: #fff3c4;
    stroke-width: 2;
    animation: death 0.7s ease-out forwards;
  }

  &__marker {
    fill: none;
    stroke-width: 3;
    animation: marker 0.7s ease-out forwards;

    &--move {
      stroke: #9cf0a0;
    }

    &--attack {
      stroke: #ff6b5e;
    }
  }
}

// уменьшаем сдвиг штриха - штрихи бегут от начала линии к концу
@keyframes strike {
  from {
    stroke-dashoffset: 15;
  }

  to {
    stroke-dashoffset: 0;
  }
}

@keyframes death {
  from {
    opacity: 0.9;
    transform: scale(1);
  }

  to {
    opacity: 0;
    transform: scale(2);
  }
}

@keyframes marker {
  from {
    opacity: 1;
    transform: scale(0.2);
  }

  to {
    opacity: 0;
    transform: scale(1.3);
  }
}
</style>
