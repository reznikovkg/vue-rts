<template>
  <!-- маршрут и будущие точки видны только у выбранного персонажа -->
  <template v-if="selected">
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
    <g v-else :class="{ 'map-unit__pose--hit': hit }">
      <polygon :points="cube.left" :class="`map-unit__wall--${cube.leftSide}`" />
      <polygon :points="cube.right" :class="`map-unit__wall--${cube.rightSide}`" />
      <polygon :points="cube.roof" class="map-unit__body" />
      <polygon :points="cube.back" class="map-unit__back-mark" />
      <polygon :points="cube.arrow" class="map-unit__front-mark" />
      <circle
        v-if="type.attackRange > 1"
        :cx="unit.x - type.size * .8"
        :cy="unit.y - type.size * .8"
        r=".13"
        fill="#f4d278"
        stroke="none"
      />
      <title>{{ type.name }}</title>
    </g>
  </g>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useStore } from 'vuex';
import { shipPoints, UNIT_TYPES } from '@/game/entities';
import { colorOf } from '@/game/groups';
import { toPoints } from '@/game/visuals';
import { unitLook } from '@/game/unit-look';

const FINISH_SIZE = 0.5;
const HIT_TIME = 200; // мс, вспышка при попадании

const props = defineProps({
  unit: { type: Object, required: true },
  actions: { type: Object, required: true }
});
const store = useStore();
const type = computed(() => UNIT_TYPES[props.unit.type]);
const group = computed(() => store.getters['game/getGroup'](props.unit.groupId));
const selected = computed(() => store.getters['game/isSelected'](props.unit.id));
const classes = computed(() => ({ 'map-unit--selected': selected.value }));
const orders = computed(() => store.getters['game/getUnitEvents'](props.unit.id));
const colorStyle = computed(() => ({
  '--color': colorOf(group.value)
}));
const hull = computed(() => type.value.ship ? shipPoints(props.unit.x, props.unit.y,
  type.value.size, props.unit.direction) : null);
const cube = computed(() => unitLook(props.unit, type.value.size));

// попадание: здоровье упало - короткая вспышка
const hit = ref(false);
watch(() => props.unit.hp, (now, before) => {
  if (now >= before) {
    return;
  }
  hit.value = true;
  setTimeout(() => hit.value = false, HIT_TIME);
});
const findEntity = id => store.getters['game/getVisibleEntities'].find(entity => entity.id === id);
const attackTarget = computed(() => orders.value[0]?.type === 'attack'
  ? findEntity(orders.value[0].targetId) : null);
const attackLine = computed(() => attackTarget.value && {
  x1: props.unit.x,
  y1: props.unit.y,
  x2: attackTarget.value.x,
  y2: attackTarget.value.y
});
const finish = computed(() => orders.value[0]?.type === 'move' ? orders.value[0].target : null);
const finishBox = computed(() => finish.value && {
  x: finish.value.x - FINISH_SIZE / 2,
  y: finish.value.y - FINISH_SIZE / 2,
  width: FINISH_SIZE,
  height: FINISH_SIZE
});

// текущий путь в обход зданий, затем точки следующих приказов из очереди
const routePoints = computed(() => {
  const active = props.unit.activeEventId === orders.value[0]?.id;
  const hiddenAttack = orders.value[0]?.type === 'attack' && !findEntity(orders.value[0].targetId);
  const path = active && props.unit.target
    && !hiddenAttack ? [props.unit.target, ...props.unit.path] : [];
  const queued = orders.value.slice(path.length ? 1 : 0, 8).map(order => order.type === 'move'
    ? order.target : findEntity(order.targetId)).filter(Boolean);
  return [...path, ...queued];
});
const route = computed(() => routePoints.value.length
  && toPoints([props.unit, ...routePoints.value]));
const waypoints = computed(() => routePoints.value.slice(1));
const onSelect = () => props.actions.select(props.unit.id);
const onToggle = () => props.actions.toggleSelected(props.unit.id);
</script>

<style scoped lang="scss">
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

  // цвета частей фигурки
  &__wall--front {
    fill: color-mix(in srgb, var(--color) 82%, #fff);
  }
  &__wall--side {
    fill: color-mix(in srgb, var(--color) 60%, #111);
  }
  &__wall--back {
    fill: color-mix(in srgb, var(--color) 35%, #111);
  }
  &__front-mark {
    fill: #fff;
    stroke: none;
  }
  &__back-mark {
    fill: #151515;
    stroke: none;
  }
  &__body {
    fill: var(--color);
  }
  &__dark {
    fill: color-mix(in srgb, var(--color) 55%, #111);
  }
  &__hull {
    fill: color-mix(in srgb, var(--color) 45%, #6b4a2c);
  }
  &__wood {
    fill: #6b4a2c;
  }
  &__pole {
    fill: none;
    stroke: #8a6a48;
    stroke-width: 2;
  }

  &__pale {
    fill: #ece8e1;
  }
  &__skin {
    fill: #d8b18c;
  }
  &__hair {
    fill: #1b1b22;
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
