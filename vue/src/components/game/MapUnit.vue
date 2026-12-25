<template>
  <template v-if="selected && isOwn">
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

    <line
      v-if="attackLine"
      v-bind="attackLine"
      class="map-unit__attack-line"
    />

    <rect
      v-if="finishBox"
      v-bind="finishBox"
      class="map-unit__target"
    />
  </template>

  <g
    class="map-unit"
    :data-unit-id="unit.id"
    :transform="`translate(${unit.x} ${unit.y})`"
    :color="colorOf(group)"
    @mousedown.left.exact.stop="onSelect"
    @mousedown.left.shift.exact.stop="onToggle"
  >
    <title>{{ type.name }} · {{ group?.name }}</title>
    <circle
      :r="type.size / 2"
      class="map-unit__base"
      :class="{ 'map-unit__base--selected': selected }"
    />
    <g :transform="figureTransform" :class="{ 'map-unit__hit': hit }">
      <UnitFigure :type="unit.type" :direction="unit.direction" />
    </g>

    <path
      :transform="heading"
      d="M.56-.17L.82 0L.56.17L.61 0Z"
      class="map-unit__heading"
    />
  </g>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useStore } from 'vuex';
import { UNIT_TYPES } from '@/game/entities';
import { colorOf } from '@/game/groups';
import { toPoints, UPRIGHT } from '@/game/visuals';
import { figureScale, unitPose } from '@/game/unit-look';
import UnitFigure from './UnitFigure.vue';

const FINISH_SIZE = 0.5;
const HIT_TIME = 200;

const props = defineProps({
  unit: { type: Object, required: true },
  actions: { type: Object, required: true }
});

const store = useStore();
const isOwn = computed(() => props.unit.groupId === store.getters['game/getActiveGroupId']);
const type = computed(() => UNIT_TYPES[props.unit.type]);
const group = computed(() => store.getters['game/getGroup'](props.unit.groupId));
const selected = computed(() => store.getters['game/isSelected'](props.unit.id));
const orders = computed(() => store.getters['game/getUnitEvents'](props.unit.id));
const figureTransform = computed(() => `${UPRIGHT} scale(${figureScale(type.value)})`);
const heading = computed(() =>
  `${unitPose(props.unit.direction).heading} scale(${type.value.size})`);

const hit = ref(false);
let hitTimer;
watch(() => props.unit.hp, (now, before) => {
  if (now >= before) {
    return;
  }
  hit.value = true;
  clearTimeout(hitTimer);
  hitTimer = setTimeout(() => hit.value = false, HIT_TIME);
});
onBeforeUnmount(() => clearTimeout(hitTimer));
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

const routePoints = computed(() => {
  const active = props.unit.activeEventId === orders.value[0]?.id;
  const targetId = orders.value[0]?.targetId;
  const hiddenTarget = targetId != null && !findEntity(targetId);
  const path = active && props.unit.target
    && !hiddenTarget ? [props.unit.target, ...props.unit.path] : [];
  const queued = orders.value.slice(path.length ? 1 : 0, 8).map(order => order.type === 'move'
    ? order.target : findEntity(order.targetId)).filter(Boolean);
  return [...path, ...queued];
});

const route = computed(() => routePoints.value.length
  && toPoints([props.unit, ...routePoints.value]));
const waypoints = computed(() => routePoints.value.slice(1));
const onSelect = async () => {
  await props.actions.select(props.unit.id);
};
const onToggle = async () => {
  await props.actions.toggleSelected(props.unit.id);
};
</script>

<style scoped lang="scss">
.map-unit {
  cursor: pointer;

  &__base {
    fill: #0c1118;
    fill-opacity: .68;
    stroke: currentColor;
    stroke-width: 1.6;
    vector-effect: non-scaling-stroke;

    &--selected {
      stroke: white;
      stroke-width: 2.5;
      fill: currentColor;
    }
  }

  &__heading {
    fill: #fff7d9;
    stroke: #16212b;
    stroke-width: .035;
    pointer-events: none;
  }

  &__hit {
    filter: brightness(2);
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
</style>
