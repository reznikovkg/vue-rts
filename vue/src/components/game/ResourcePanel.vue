<template>
  <div class="controls-section economy-panel">
    <strong>Ресурсы · группа {{ activeGroup }}</strong>
    <div class="resource-chips">
      <span v-for="type in typeList" :key="type" class="resource-chip">
        <span class="resource-icon">{{ resourceTypes[type].icon }}</span>
        {{ resourceTypes[type].name }}: {{ resources[type] }}
      </span>
    </div>
    <small>
      Объектов с запасом: {{ resourceNodes.length }} · складов группы {{ activeGroup }}: {{ storages.length }}
    </small>
    <small v-if="message">{{ message }}</small>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useStore } from 'vuex'
import {
  RESOURCE_TYPES,
  getGroupResources,
} from '@/store/game/resources'

const store = useStore()
const resourceTypes = RESOURCE_TYPES
const typeList = Object.keys(RESOURCE_TYPES)

const activeGroup = computed(() => store.state.game.activeGroup || 1)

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

const message = computed(() => store.state.game.economy?.lastMessage || '')
</script>

<style scoped>
.economy-panel .resource-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.resource-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 7px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.08);
  font-size: 12px;
}

.resource-icon {
  font-size: 13px;
}
</style>
