<template>
  <div class="mini-map">
    <svg
      class="mini-map__svg"
      :viewBox="viewBox"
      @mousedown.left="onPointer"
      @mousemove="onDrag"
    >

      <g ref="world" transform="matrix(1 0.5 -1 0.5 0 0)">
        <polygon :points="outline" class="mini-map__ground" />
        <path :d="water" class="mini-map__water" />
        <path :d="forest" class="mini-map__forest" />
        <path :d="mountain" class="mini-map__mountain" />
        <MapFog />
        <rect
          v-for="dot in dots"
          :key="dot.id"
          v-bind="dot.rect"
          :fill="dot.color"
        />
        <polygon :points="outline" class="mini-map__outline" />
        <polygon :points="frame" class="mini-map__frame" />
      </g>
    </svg>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import MapFog from './MapFog.vue';
import { useStore } from 'vuex';
import { screenToWorld } from '@/game/camera';
import { isResource, typeOf } from '@/game/entities';
import { colorOf } from '@/game/groups';
import { TERRAIN_TYPES, terrainPath } from '@/game/map';
import { toBox } from '@/game/placement';
import { rectOf, toPoints } from '@/game/visuals';

const MIN_DOT = 3.5;

const store = useStore();
const world = ref(null);
const map = computed(() => store.getters['game/getMap']);

const viewBox = computed(() => {
  const { minX, minY, maxX, maxY } = map.value.bounds;
  const left = minX - maxY;
  const top = (minX + minY) / 2;
  return `${left} ${top} ${maxX - minY - left} ${(maxX + maxY) / 2 - top}`;
});

const outline = computed(() => toPoints(map.value.outline));
const water = computed(() => terrainPath(map.value, TERRAIN_TYPES.WATER));
const forest = computed(() => terrainPath(map.value, TERRAIN_TYPES.FOREST));
const mountain = computed(() => terrainPath(map.value, TERRAIN_TYPES.MOUNTAIN));
const mapDot = entity => {
  const type = typeOf(entity);
  const size = Math.max(type.size, MIN_DOT);
  const color = isResource(entity)
    ? type.color
    : colorOf(store.getters['game/getGroup'](entity.groupId));
  return {
    id: entity.id,
    rect: rectOf(toBox(entity.x, entity.y, size)),
    color
  };
};

const dots = computed(() => store.getters['game/getVisibleEntities'].map(mapDot));

const frame = computed(() => {
  const { camera, viewport } = store.state.game;
  const corners = [
    { x: 0, y: 0 },
    { x: viewport.width, y: 0 },
    { x: viewport.width, y: viewport.height },
    { x: 0, y: viewport.height }
  ];
  return toPoints(corners.map(corner => screenToWorld(camera, viewport, corner)));
});

const toWorld = e => new DOMPoint(e.clientX,
  e.clientY).matrixTransform(world.value.getScreenCTM().inverse());

const onPointer = e => {
  store.dispatch('game/centerCamera', toWorld(e));
};

const onDrag = e => {
  if (e.buttons === 1) {
    onPointer(e);
  }
};
</script>

<style scoped lang="scss">
@use '@/assets/game-ui' as ui;

.mini-map {
  @include ui.panel;
  padding: 4px;

  &__svg {
    display: block;
    width: clamp(124px, 14vw, 226px);
    aspect-ratio: 2;
    cursor: pointer;
  }

  &__ground {
    fill: #3f5f40;
  }
  &__water {
    fill: #3d5c6b;
  }
  &__forest {
    fill: #213528;
  }
  &__mountain {
    fill: #7b8285;
  }
  &__outline {
    fill: none;
    stroke: #738a92;
    vector-effect: non-scaling-stroke;
  }
  &__frame {
    fill: none;
    stroke: #fff;
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
  }
}
</style>
