<template>
  <div class="controls-section economy-panel" :title="summary">
    <div class="economy-panel__chips">
      <span
        v-for="type in typeList"
        :key="type"
        class="economy-panel__chip"
        :title="`${resourceTypes[type].name}: ${resources[type]}`"
      >
        <span class="economy-panel__icon">{{ resourceTypes[type].icon }}</span>
        {{ resources[type] }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useStore } from 'vuex'
import {
  RESOURCE_TYPES,
  getGroupResources,
} from '@/store/game/resources'
import { nationName } from '@/store/game/nations'

const store = useStore()
const resourceTypes = RESOURCE_TYPES
const typeList = Object.keys(RESOURCE_TYPES)

const activeGroup = computed(() => store.state.game.activeGroup || 1)
const activeNationName = computed(() => nationName(activeGroup.value))

const resources = computed(() => {
  const pile = getGroupResources(store.state.game, activeGroup.value)
  const result = {}
  typeList.forEach((type) => {
    result[type] = Math.floor(pile[type] || 0)
  })
  return result
})

const resourceNodes = computed(() =>
  (store.state.game.buildings || []).filter(building => building.isResourceNode),
)

const storages = computed(() =>
  (store.state.game.buildings || []).filter(
    building =>
      building.type === 'storage' &&
      building.groupId === activeGroup.value,
  ),
)

const summary = computed(() =>
  `Ресурсы · ${activeNationName.value}: объектов с запасом ${resourceNodes.value.length} · складов ${storages.value.length}`,
)
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;

.economy-panel {
  &__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  &__chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 7px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.08);
    color: tokens.$color-light;
    font-size: 12px;
  }

  &__icon {
    font-size: 13px;
  }
}
</style>
