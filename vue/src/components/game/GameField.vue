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
import { clamp } from '@/game/camera';
import { isBuilding, isResource, typeOf } from '@/game/entities';
import { colorOf } from '@/game/groups';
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

const onLeftClick = async e => {
  if (placement.value) {
    if (!e.ctrlKey && pointVisible(store.getters['game/getVisibility'], placement.value)) {
      await props.actions.placeBuilding({ keep: e.shiftKey });
    }
    return;
  }
  if (e.ctrlKey || e.altKey || e.metaKey) {
    return;
  }
  const point = toLocal(e);
  drag.value = { from: point, to: point, add: e.shiftKey };
};

const onMouseUp = async () => {
  if (!drag.value) {
    return;
  }
  const { from, to, add } = drag.value;
  drag.value = null;
  if (!isClick(toRect(from, to))) {
    await props.actions.selectArea({
      from,
      to,
      add,
      visibleOnly: true
    });
  } else if (!add) {
    await props.actions.select(null);
  }
};

const onRightClick = async event => {
  const unitId = event.target.closest('[data-unit-id]')?.dataset.unitId;
  await store.dispatch('game/rightClick', {
    point: toLocal(event),
    unitId: unitId ? Number(unitId) : null,
    append: event.shiftKey
  });
};

const onMouseMove = async e => {
  const point = toLocal(e);
  Object.assign(mouse, point, { inside: true });
  if (drag.value) {
    drag.value.to = point;
  }
  if (placement.value) {
    await store.dispatch('game/movePlacement', point);
  }
};

const onMouseLeave = () => {
  mouse.inside = false;
};

const onWheel = async e => {
  if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
    await store.dispatch('game/panCamera', { dx: e.deltaX, dy: e.deltaY });
    return;
  }
  const pixels = e.deltaMode === 0 ? e.deltaY : e.deltaY * 16;
  await store.dispatch('game/zoomCamera', {
    point: toLocal(e),
    factor: Math.exp(-clamp(pixels, -100, 100) * (e.ctrlKey ? 0.01 : 0.002))
  });
};

const moveCamera = async dt => {
  const { width, height } = store.getters['game/getViewport'];
  const at = edge => mouse.inside && edge;
  const dx = (isPressed('KeyD', 'ArrowRight')
    || at(mouse.x > width - EDGE)) - (isPressed('KeyA', 'ArrowLeft') || at(mouse.x < EDGE));
  const dy = (isPressed('KeyS', 'ArrowDown')
    || at(mouse.y > height - EDGE)) - (isPressed('KeyW', 'ArrowUp') || at(mouse.y < EDGE));
  if (!dx && !dy) {
    return;
  }
  const len = Math.hypot(dx, dy);
  await store.dispatch('game/panCamera', {
    dx: dx / len * PAN_SPEED * dt,
    dy: dy / len * PAN_SPEED * dt
  });
};
useGameLoop(async dt => {
  await moveCamera(dt);
  if (store.getters['game/getPhase'] === PHASES.RUNNING) {
    await store.dispatch('game/tick', dt);
  }
});

const resizeObserver = new ResizeObserver(async ([entry]) => {
  const { width, height } = entry.contentRect;
  await store.dispatch('game/setViewport', { width, height });
});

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
