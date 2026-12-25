<template>
  <section class="diplomacy-window" role="dialog" aria-label="Политика">
    <header class="diplomacy-window__header">
      <div class="diplomacy-window__title">
        <strong class="diplomacy-window__title-text">Политика</strong>
        <label class="diplomacy-window__player-select">
          <span>Нация:</span>
          <select class="diplomacy-window__select" :value="playerGroup" @change="changePlayerNation">
            <option
              v-for="nation in allNations"
              :key="nation.id"
              :value="nation.id"
            >
              {{ nation.name }}
            </option>
          </select>
        </label>
      </div>
      <button
        type="button"
        class="diplomacy-window__close"
        aria-label="Закрыть"
        @click="$emit('close')"
      >
        ×
      </button>
    </header>

    <div class="diplomacy-window__player-strength">
      <span>Сила игрока:</span>
      <strong class="diplomacy-window__player-strength-value">
        {{ formatStrength(playerStrength) }}
      </strong>
    </div>

    <div class="diplomacy-window__picker">
      <label class="diplomacy-window__select-label">
        <span>Выбор нации:</span>
        <select
          class="diplomacy-window__select diplomacy-window__select--nation"
          :value="selectedNationId"
          @change="changeSelectedNation"
        >
          <option
            v-for="nation in nations"
            :key="nation.id"
            :value="nation.id"
          >
            {{ nation.name }}
          </option>
        </select>
      </label>

      <div v-if="selectedNation" class="diplomacy-window__selected-nation">
        <div class="diplomacy-window__selected-info">
          <span
            class="diplomacy-window__nation-name"
            :style="{ color: selectedNation.color }"
          >
            {{ selectedNation.name }}
          </span>
          <span
            class="diplomacy-window__nation-status"
            :class="`diplomacy-window__nation-status--${relationOf(selectedNation.id)}`"
          >
            {{ relationLabel(selectedNation.id) }}
          </span>
          <span class="diplomacy-window__nation-strength">
            Сила: {{ formatStrength(strengthOf(selectedNation.id)) }}
          </span>
        </div>
        <span class="diplomacy-window__actions">
          <button
            type="button"
            class="diplomacy-window__action"
            :disabled="relationOf(selectedNation.id) === 'ally' || hasPending(selectedNation.id)"
            @click="askAlliance(selectedNation.id)"
          >
            Союз
          </button>
          <button
            type="button"
            class="diplomacy-window__action"
            :disabled="relationOf(selectedNation.id) === 'war'"
            @click="declareRivalry(selectedNation.id)"
          >
            Соперничество
          </button>
        </span>
      </div>
    </div>

    <small v-if="pendingForPlayer.length" class="diplomacy-window__pending">
      Ожидают ответа: {{ pendingForPlayer.length }}
    </small>

    <div class="diplomacy-window__log">
      <strong class="diplomacy-window__log-title">Лог</strong>
      <div v-if="recentMessages.length" class="diplomacy-window__log-entries">
        <small v-for="(message, index) in recentMessages" :key="index">
          {{ message }}
        </small>
      </div>
      <small v-else>Событий пока нет</small>
    </div>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useStore } from 'vuex'
import {
  NATIONS,
  RELATION_LABELS,
  declareWar,
  ensureNationsState,
  getRelation,
  nationStrength,
  otherNations,
  requestAlliance
} from '@/store/game/nations'

defineEmits(['close'])

const store = useStore()

const playerGroup = computed(() => store.state.game.activeGroup || 1)
const allNations = computed(() => Object.values(NATIONS))
const nations = computed(() => otherNations(playerGroup.value))
const selectedNationId = ref(nations.value[0]?.id ?? null)

watch(playerGroup, (groupId) => {
  selectedNationId.value = otherNations(groupId)[0]?.id ?? null
})

const selectedNation = computed(() =>
  nations.value.find(nation => nation.id === selectedNationId.value) ||
  nations.value[0] ||
  null
)

const diplomacy = computed(() => ensureNationsState(store.state.game))
const pendingForPlayer = computed(() =>
  (diplomacy.value.pendingAlliance || []).filter(
    request => request.from === playerGroup.value
  )
)
const recentMessages = computed(() =>
  diplomacy.value.messages || []
)

const playerStrength = computed(() =>
  nationStrength(store.state.game, playerGroup.value)
)

const strengthOf = (nationId) =>
  nationStrength(store.state.game, nationId)

const formatStrength = (value) => Math.round(value)

const relationOf = (nationId) =>
  getRelation(store.state.game, playerGroup.value, nationId)

const relationLabel = (nationId) =>
  RELATION_LABELS[relationOf(nationId)] || relationOf(nationId)

const hasPending = (nationId) =>
  (diplomacy.value.pendingAlliance || []).some(
    request => request.from === playerGroup.value && request.to === nationId
  )

const changePlayerNation = (event) => {
  const target = event.target
  if (!(target instanceof HTMLSelectElement))
    return
  const groupId = Number(target.value)
  if (!groupId || groupId === playerGroup.value)
    return
  store.commit('events/enqueue', { type: 'selectGroup', groupId })
}

const changeSelectedNation = (event) => {
  const target = event.target
  if (!(target instanceof HTMLSelectElement))
    return
  selectedNationId.value = Number(target.value)
}

const askAlliance = (nationId) => {
  requestAlliance(store.state.game, playerGroup.value, nationId)
}

const declareRivalry = (nationId) => {
  declareWar(store.state.game, playerGroup.value, nationId)
}
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.diplomacy-window {
  display: grid;
  gap: 10px;
  width: min(620px, calc(100vw - 32px));
  max-height: calc(100vh - 140px);
  overflow-y: auto;
  padding: 14px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 12px;
  background: linear-gradient(145deg, rgba(24, 35, 29, 0.97), rgba(8, 15, 11, 0.95));
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.45);
  color: tokens.$color-light;
  font: 13px/1.45 Arial, sans-serif;
  backdrop-filter: blur(8px);

  small {
    color: tokens.$color-muted;
    font-size: 11px;
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  &__title {
    display: flex;
    align-items: baseline;
    gap: 10px;
  }

  &__title-text {
    color: tokens.$color-accent;
    font-size: 15px;
    letter-spacing: 0.02em;
  }

  &__player-select {
    display: flex;
    align-items: center;
    gap: 6px;
    color: tokens.$color-muted;
    font-size: 12px;
  }

  &__select {
    @include mixins.control;
    min-height: 28px;
    padding: 4px 8px;
    color: tokens.$color-light;
    font: 12px/1.2 Arial, sans-serif;
    cursor: pointer;

    option {
      color: #172019;
    }

    &--nation {
      min-width: 180px;
    }
  }

  &__close {
    width: 30px;
    height: 30px;
    padding: 0;
    @include mixins.control;
    font: 18px/1 Arial, sans-serif;
    cursor: pointer;

    &:hover {
      border-color: rgba(143, 255, 161, 0.75);
      background: rgba(143, 255, 161, 0.14);
    }
  }

  &__player-strength {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.07);
  }

  &__player-strength-value {
    color: tokens.$color-accent;
  }

  &__picker {
    display: grid;
    gap: 8px;
  }

  &__select-label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 10px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.07);
    color: tokens.$color-muted;
    font-size: 12px;
  }

  &__selected-nation {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 10px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.16);
  }

  &__selected-info {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 12px;
  }

  &__nation-name {
    font-weight: 600;
  }

  &__nation-strength {
    font-weight: 600;
    white-space: nowrap;
  }

  &__nation-status {
    display: inline-block;
    padding: 1px 6px;
    border-radius: 4px;
    font-size: 10px;
    background: rgba(255, 255, 255, 0.1);
    white-space: nowrap;

    &--war {
      color: #ff9a94;
    }

    &--ally {
      color: #9dffa8;
    }

    &--neutral {
      color: #ffe08a;
    }
  }

  &__actions {
    display: flex;
    gap: 4px;
    justify-content: flex-end;
  }

  &__action {
    padding: 4px 7px;
    @include mixins.control;
    font: 11px/1.2 Arial, sans-serif;
    cursor: pointer;
    white-space: nowrap;

    &:hover:not(:disabled) {
      border-color: rgba(143, 255, 161, 0.75);
      background: rgba(143, 255, 161, 0.14);
    }

    &:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }
  }

  &__log {
    display: grid;
    gap: 4px;
    padding-top: 8px;
    border-top: 1px solid rgba(255, 255, 255, 0.16);
  }

  &__log-title {
    color: tokens.$color-accent;
    font-size: 12px;
  }

  &__log-entries {
    display: grid;
    gap: 3px;
    max-height: 160px;
    overflow-y: auto;
    padding-right: 4px;
    overflow-wrap: anywhere;

    small {
      display: block;
      line-height: 1.35;
    }
  }

  @media (max-width: 700px) {
    width: calc(100vw - 16px);
    max-height: calc(100vh - 120px);
    padding: 10px;
  }
}
</style>
