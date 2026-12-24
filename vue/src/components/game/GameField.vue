<template>
  <svg
    ref="svg"
    class="game-field"
    @mousedown.left="onLeftClick"
    @pointerdown.right.prevent="onRightClick"
    @contextmenu.prevent
    @wheel.prevent="onWheel"
    @mousemove="onMouseMove"
    @mouseleave="onMouseLeave"
  >

    <g :transform="matrix">
      <MapGround :map="map" />

      <g :class="objectsClass">
        <template v-for="item in objects" :key="item.entity.id">
          <MapBuilding
            v-if="item.building"
            :building="item.entity"
            :actions="actions"
          />
          <MapResource
            v-else-if="isResource(item.entity)"
            :resource="item.entity"
            :actions="actions"
          />
          <MapUnit
            v-else
            :unit="item.entity"
            :actions="actions"
          />
        </template>
      </g>
      <MapEffects />
      <BuildingGhost />
    </g>

    <g
      v-for="bar in healthBars"
      :key="bar.id"
      class="game-field__health"
      :transform="bar.transform"
    >
      <rect
        x="-21"
        y="-3"
        width="42"
        height="7"
        rx="2"
        class="game-field__health-back"
      />
      <rect
        x="-20"
        y="-2"
        :width="bar.width"
        height="5"
        rx="1"
        :fill="bar.color"
      />
    </g>

    <rect
      v-if="box"
      v-bind="box"
      class="game-field__box"
    />
  </svg>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useStore } from 'vuex';
import { clamp, screenToWorld } from '@/game/camera';
import {
  canAttack,
  entityAtPoint,
  isBuilding,
  isResource,
  isWorker,
  typeOf,
} from '@/game/entities';
import { colorOf } from '@/game/groups';
import { canDeliverTo } from '@/game/gathering';
import { isClick, toRect } from '@/game/selection';
import { rectOf } from '@/game/visuals';
import { buildingTop } from '@/game/building-models';
import { pointVisible } from '@/game/visibility';
import { PHASES } from '@/store/game';
import { useGameLoop } from '@/composables/useGameLoop';
import { useKeyboard } from '@/composables/useKeyboard';
import MapGround from './MapGround.vue';
import MapBuilding from './MapBuilding.vue';
import MapUnit from './MapUnit.vue';
import MapResource from './MapResource.vue';
import BuildingGhost from './BuildingGhost.vue';
import MapEffects from './MapEffects.vue';

const EDGE = 16;
const PAN_SPEED = 700;
const HP_WIDTH = 40;
const UNIT_HEIGHT = 1.4;
const SHIP_HEIGHT = 1.85;
const HP_OFFSET = 8;

const props = defineProps({
  actions: { type: Object, required: true }
});

const store = useStore();
const svg = ref(null);
const mouse = { x: 0, y: 0, inside: false };
const { isPressed } = useKeyboard();
const drag = ref(null);

const map = computed(() => store.getters['game/getMap']);
const objects = computed(() => store.getters['game/getObjects'].map(entity => ({
  entity,
  building: isBuilding(entity)
})));
const toScreen = point => store.getters['game/toScreen'](point);
const groupColor = id => colorOf(store.getters['game/getGroup'](id));
const matrix = computed(() => store.getters['game/getCameraMatrix']);
const placement = computed(() => store.getters['game/getPlacement']);
const objectsClass = computed(() => ({
  'game-field__objects--placing': !!placement.value
}));
const box = computed(() => drag.value && rectOf(toRect(drag.value.from, drag.value.to)));

const healthTop = entity => {
  const type = typeOf(entity);
  let lift = type.ship ? SHIP_HEIGHT : UNIT_HEIGHT;
  if (isBuilding(entity)) {
    lift = type.size / 2 + buildingTop(entity, type.height);
  }
  return toScreen({
    x: entity.x - lift,
    y: entity.y - lift
  }).y - HP_OFFSET;
};

const showHealth = entity => {
  const selected = store.getters['game/isSelected'](entity.id);
  return !isResource(entity) && (selected || entity.hp < typeOf(entity).maxHp);
};

const healthBar = entity => ({
  id: entity.id,
  transform: `translate(${toScreen(entity).x}, ${healthTop(entity)})`,
  width: HP_WIDTH * entity.hp / typeOf(entity).maxHp,
  color: groupColor(entity.groupId)
});

const healthBars = computed(() =>
  store.getters['game/getVisibleEntities'].filter(showHealth).map(healthBar)
);

const toLocal = e => {
  const rect = svg.value.getBoundingClientRect();
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top
  };
};

const onLeftClick = e => {
  if (placement.value) {
    if (!e.ctrlKey && pointVisible(store.getters['game/getVisibility'], placement.value)) {
      props.actions.placeBuilding({ keep: e.shiftKey });
    }
    return;
  }
  if (e.ctrlKey || e.altKey || e.metaKey) {
    return;
  }
  const point = toLocal(e);
  drag.value = { from: point, to: point, add: e.shiftKey };
};

const onMouseUp = () => {
  if (!drag.value) {
    return;
  }
  const { from, to, add } = drag.value;
  drag.value = null;
  if (!isClick(toRect(from, to))) {
    props.actions.selectArea({
      from,
      to,
      add,
      visibleOnly: true
    });
  } else if (!add) {
    props.actions.select(null);
  }
};

const targetAt = (event, point) => {
  const visible = store.getters['game/getVisibleEntities'];
  const unitId = event.target.closest('[data-unit-id]')?.dataset.unitId;
  if (unitId) {
    return visible.find(entity => entity.id === Number(unitId));
  }
  const { camera, viewport } = store.state.game;
  return entityAtPoint(visible, screenToWorld(camera, viewport, point));
};

const actionFor = target => {
  const selected = store.getters['game/getSelected'];
  if (isResource(target) && selected.some(isWorker)) {
    return props.actions.gather;
  }
  if (selected.some(unit => canDeliverTo(unit, target))) {
    return props.actions.deliver;
  }
  if (selected.some(unit => canAttack(unit, target, store.state.game.relations))) {
    return props.actions.attack;
  }
  return null;
};

const onRightClick = event => {
  if (placement.value) {
    props.actions.cancelPlacement();
    return;
  }
  const point = toLocal(event);
  const target = targetAt(event, point);
  const action = target && actionFor(target);
  const append = event.shiftKey;
  if (action) {
    action({ targetId: target.id, append });
  } else {
    props.actions.move({ point, append });
  }
};

const onMouseMove = e => {
  const point = toLocal(e);
  Object.assign(mouse, point, { inside: true });
  if (placement.value) {
    store.dispatch('game/movePlacement', point);
  }
  if (drag.value) {
    drag.value.to = point;
  }
};

const onMouseLeave = () => {
  mouse.inside = false;
};

const onWheel = e => {
  if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
    store.dispatch('game/panCamera', { dx: e.deltaX, dy: e.deltaY });
    return;
  }
  const pixels = e.deltaMode === 0 ? e.deltaY : e.deltaY * 16;
  store.dispatch('game/zoomCamera', {
    point: toLocal(e),
    factor: Math.exp(-clamp(pixels, -100, 100) * (e.ctrlKey ? 0.01 : 0.002))
  });
};

const moveCamera = dt => {
  const { width, height } = store.state.game.viewport;
  const at = edge => mouse.inside && edge;
  const dx = (isPressed('KeyD', 'ArrowRight')
    || at(mouse.x > width - EDGE)) - (isPressed('KeyA', 'ArrowLeft') || at(mouse.x < EDGE));
  const dy = (isPressed('KeyS', 'ArrowDown')
    || at(mouse.y > height - EDGE)) - (isPressed('KeyW', 'ArrowUp') || at(mouse.y < EDGE));
  if (!dx && !dy) {
    return;
  }
  const len = Math.hypot(dx, dy);
  store.dispatch('game/panCamera', {
    dx: dx / len * PAN_SPEED * dt,
    dy: dy / len * PAN_SPEED * dt
  });
};
useGameLoop(dt => {
  moveCamera(dt);
  if (store.state.game.phase === PHASES.RUNNING) {
    store.dispatch('game/tick', dt);
  }
});

const resizeObserver = new ResizeObserver(([entry]) => store.dispatch('game/setViewport', {
  width: entry.contentRect.width,
  height: entry.contentRect.height
}));

onMounted(() => {
  resizeObserver.observe(svg.value);
  window.addEventListener('mouseup', onMouseUp);
});
onBeforeUnmount(() => {
  resizeObserver.disconnect();
  window.removeEventListener('mouseup', onMouseUp);
});
</script>

<style scoped lang="scss">
.game-field {
  display: block;
  width: 100%;
  height: 100%;
  background: #0c1214;

  &__health,
  &__objects--placing {
    pointer-events: none;
  }
  &__health-back {
    fill: #1d2226;
    stroke: #0d1115;
  }

  &__box {
    fill: rgba(113, 212, 160, 0.12);
    stroke: #71d4a0;
    stroke-width: 1;
    pointer-events: none;
  }
}
</style>
