<template>
  <svg ref="board" :viewBox="viewBox" class="editor-board" @click="onBoard">
    <defs>
      <pattern
        id="editor-grid"
        width="1"
        height="1"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M1 0H0V1"
          fill="none"
          stroke="#273c31"
          stroke-width="0.045"
        />
      </pattern>
    </defs>
    <rect :x="min" :y="min" :width="draft.size" :height="draft.size" fill="#567649" />
    <path
      v-for="layer in terrainLayers"
      :key="layer.kind"
      :d="layer.path"
      :fill="layer.color"
    />
    <rect :x="min" :y="min" :width="draft.size" :height="draft.size" fill="url(#editor-grid)" />
    <g
      v-for="object in boardObjects"
      :key="object.index"
      @click="onObject($event, object.index)"
    >
      <rect
        v-if="object.kind === 'building'"
        v-bind="object.box"
        :fill="object.color"
        stroke="#111"
        stroke-width=".08"
      />
      <UnitIcon
        v-else-if="object.kind === 'unit'"
        v-bind="object.box"
        :type="object.type"
        :color="object.color"
      />
      <circle
        v-else
        v-bind="object.circle"
        :fill="object.color"
        stroke="#111"
        stroke-width=".08"
      />
      <title>{{ objectLabel(object) }}</title>
    </g>
  </svg>
</template>

<script setup>
import { computed, ref } from 'vue';
import { draftMap, objectLabel } from '@/game/editor';
import { isResource, isUnit, typeOf } from '@/game/entities';
import { terrainPath } from '@/game/map';
import UnitIcon from './UnitIcon.vue';

const TERRAIN_COLORS = { water: '#387d9c', forest: '#294e33', mountain: '#777' };
const props = defineProps({
  draft: { type: Object, required: true },
  erasing: Boolean
});

const emit = defineEmits(['place', 'erase']);
const board = ref(null);
const map = computed(() => draftMap(props.draft));
const min = computed(() => map.value.bounds.minX);
const viewBox = computed(() =>
  `${min.value} ${min.value} ${props.draft.size} ${props.draft.size}`
);
const terrainLayers = computed(() =>
  Object.entries(TERRAIN_COLORS).map(([kind, color]) => ({
    kind,
    color,
    path: terrainPath(map.value, kind)
  }))
);

const boardObjects = computed(() => {
  const colors = new Map(props.draft.groups.map(group => [group.id, group.color]));
  return props.draft.objects.map((object, index) => {
    const type = typeOf(object);
    const size = isUnit(object) ? Math.max(1, type.size) : type.size;
    const color = isResource(object) ? type.color : colors.get(object.groupId) ?? '#aaa';
    const { x, y } = object;

    return {
      ...object,
      index,
      color,
      box: { x: x - size / 2, y: y - size / 2, width: size, height: size },
      circle: { cx: x, cy: y, r: size / 2 }
    };
  });
});

const onObject = (event, index) => {
  if (props.erasing) {
    event.stopPropagation();
    emit('erase', index);
  }
};

const onBoard = event => {
  if (props.erasing) {
    return;
  }
  const cursor = board.value.createSVGPoint();
  cursor.x = event.clientX;
  cursor.y = event.clientY;
  const point = cursor.matrixTransform(board.value.getScreenCTM().inverse());
  emit('place', { x: Math.floor(point.x) + 0.5, y: Math.floor(point.y) + 0.5 });
};
</script>

<style scoped>
.editor-board {
  display: block;
  width: 100%;
  max-width: min(94vw, max(430px, 80vh));
  background: #22312a;
  border: 1px solid #49635a;
  cursor: crosshair;
}
@media (max-width: 845px) {
  .editor-board { margin: 0 auto; }
}
</style>
