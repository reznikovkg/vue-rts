<template>
  <g
    fill="none"
    stroke="#151b29"
    stroke-width="1.8"
    stroke-linejoin="round"
    stroke-linecap="round"
  >
    <use
      :href="`#unit-${type}`"
      :transform="UNIT_TYPES[type].ship ? pose.deck : pose.portrait"
    />
    <use
      v-if="type === 'ship' || type === 'largeShip'"
      :href="`#rig-${type}`"
      :transform="pose.portrait"
    />
  </g>
</template>

<script setup>
import { computed } from 'vue';
import { UNIT_TYPES } from '@/game/entities';
import { unitPose } from '@/game/unit-look';

const props = defineProps({
  type: { type: String, required: true },
  direction: { type: String, default: 'northEast' }
});

const pose = computed(() => unitPose(props.direction));
</script>
