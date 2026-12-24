<template>
  <g
    :transform="`translate(${resource.x} ${resource.y})`"
    class="map-resource"
    @mousedown.left.exact.stop="actions.select(resource.id)"
    @mousedown.left.shift.exact.stop="actions.toggleSelected(resource.id)"
  >
    <circle
      r="0.5"
      :fill="type.color"
      :stroke="selected ? '#ffffff' : '#242a28'"
      stroke-width="0.1"
    />
    <g :transform="UPRIGHT" pointer-events="none">
      <text
        y="0.12"
        text-anchor="middle"
        font-size="0.5"
        fill="#101510"
        font-weight="bold"
      >{{ letter }}</text>
    </g>
  </g>
</template>

<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';
import { typeOf } from '@/game/entities';
import { UPRIGHT } from '@/game/visuals';

const props = defineProps({
  resource: { type: Object, required: true },
  actions: { type: Object, required: true }
});

const store = useStore();
const type = computed(() => typeOf(props.resource));
const selected = computed(() => store.getters['game/isSelected'](props.resource.id));
const letter = computed(() => ({
  wood: 'Л',
  stone: 'К',
  ore: 'Р',
  gold: 'З'
})[props.resource.type]);
</script>

<style scoped>
.map-resource {
  cursor: pointer;
}
</style>
