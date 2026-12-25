<template>
  <div class="build-panel">
    <button
      v-for="item in items"
      :key="item.key"
      class="building"
      :disabled="finished || !item.affordable"
      :title="item.affordable ? item.name : 'Недостаточно ресурсов'"
      @click="startPlacement(item.key)"
    >
      <svg :viewBox="item.viewBox" width="56" height="52" aria-hidden="true">
        <g transform="matrix(1 .5 -1 .5 0 0)">
          <MapBuilding :building="item.preview" :actions="actions" />
        </g>
      </svg>
      <span class="building__info">
        <span>{{ item.name }} <small>{{ item.size }} × {{ item.size }}</small></span>
        <span class="building__cost">
          <span
            v-for="(cost, resource) in item.cost"
            :key="resource"
            :class="{ short: group.resources[resource] < cost }"
            :title="RESOURCE_TYPES[resource]"
          >
            <HudIcon :name="resource" />{{ cost }}
          </span>
        </span>
      </span>
    </button>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';
import { BUILDING_TYPES } from '@/game/entities';
import { BUILDING_COSTS, RESOURCE_TYPES, canAfford } from '@/game/economy';
import { buildingTop } from '@/game/building-models';
import MapBuilding from './MapBuilding.vue';
import HudIcon from './HudIcon.vue';

const props = defineProps({ actions: { type: Object, required: true } });
const store = useStore();
const group = computed(() => store.getters['game/getActiveGroup']);
const finished = computed(() => store.getters['game/isFinished']);

const startPlacement = async type => {
  await props.actions.startPlacement(type);
};

const items = computed(() => Object.entries(BUILDING_TYPES).map(([key, type]) => {
  const preview = {
    id: 'preview-' + key,
    type: key,
    groupId: group.value.id,
    direction: 'east',
    x: 0,
    y: 0,
    hp: type.maxHp
  };
  const radius = type.size + .4;
  const top = buildingTop(preview, type.height) + radius / 2;
  return {
    key,
    name: type.name,
    size: type.size,
    cost: BUILDING_COSTS[key],
    affordable: canAfford(group.value.resources, BUILDING_COSTS[key]),
    preview,
    viewBox: `${-radius} ${-top} ${radius * 2} ${top + radius / 2}`
  };
}));
</script>

<style scoped lang="scss">
@use '@/assets/game-ui' as ui;
.build-panel { display: grid; gap: 7px; }
.building {
  @include ui.button;
  display: flex;
  gap: 14px;
  align-items: center;
  text-align: left;
  padding: 6px 12px;
}
.building > svg { pointer-events: none; }
.building__info { display: grid; flex: 1; gap: 4px; font-size: 15px; }
small { float: right; color: ui.$muted; }
.building__cost, .building__cost span {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: ui.$silver;
}
.building__cost span { gap: 3px; }
.building__cost svg { width: 15px; height: 15px; }
.building__cost .short { color: #ff887c; }
.building:disabled { opacity: .68; }
</style>
