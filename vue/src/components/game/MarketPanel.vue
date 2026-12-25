<template>
  <Teleport to="body">
    <div
      class="market-popup"
      :style="popupStyle"
      role="dialog"
      aria-label="Рынок"
      @contextmenu.prevent
    >
      <header class="market-popup__header">
        <strong class="market-popup__title">Рынок · {{ tradeNationName }}</strong>
        <button
          type="button"
          class="market-popup__close"
          title="Закрыть"
          aria-label="Закрыть"
          @click="$emit('close')"
        >
          ×
        </button>
      </header>

      <div class="market-popup__row">
        <label class="market-popup__field">
          Отдать
          <select v-model="giveType" class="market-popup__select">
            <option v-for="type in typeList" :key="type" :value="type">
              {{ resourceTypes[type].name }}
            </option>
          </select>
        </label>
        <label class="market-popup__field">
          Получить
          <select v-model="getType" class="market-popup__select">
            <option v-for="type in typeList" :key="type" :value="type">
              {{ resourceTypes[type].name }}
            </option>
          </select>
        </label>
      </div>

      <div class="market-popup__row">
        <label class="market-popup__field">
          Количество
          <input
            v-model.number="amount"
            class="market-popup__input"
            type="number"
            min="1"
            step="1"
          >
        </label>
        <button
          type="button"
          class="market-popup__button"
          :disabled="!canTrade"
          @click="trade"
        >
          Обменять
        </button>
      </div>

      <small class="market-popup__hint">
        Комиссия {{ commissionPercent }}% · получите
        {{ preview.toFixed(2) }} {{ resourceTypes[getType].name }}
      </small>
      <small class="market-popup__hint">
        В наличии: {{ resourceTypes[giveType].icon }} {{ availableGive }}
      </small>
      <small v-if="giveType === getType" class="market-popup__error">
        Выберите разные ресурсы
      </small>
      <small v-else-if="amount > availableGive" class="market-popup__error">
        Недостаточно ресурса
      </small>
      <small v-if="message" class="market-popup__message">{{ message }}</small>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useStore } from 'vuex'
import {
  exchange,
  priceFor,
} from '@/store/game/market'
import {
  RESOURCE_TYPES,
  getGroupResources,
} from '@/store/game/resources'
import { nationName } from '@/store/game/nations'

const props = defineProps({
  x: { type: Number, default: 0 },
  y: { type: Number, default: 0 },
  groupId: { type: Number, default: null },
})

const emit = defineEmits(['close'])
const store = useStore()
const resourceTypes = RESOURCE_TYPES
const typeList = Object.keys(RESOURCE_TYPES)

const giveType = ref('wood')
const getType = ref('gold')
const amount = ref(10)

const commission = computed(() => store.state.game.economy?.commission ?? 0.1)
const commissionPercent = computed(() => Math.round(commission.value * 100))
const tradeGroup = computed(() => props.groupId ?? store.state.game.activeGroup ?? 1)
const tradeNationName = computed(() => nationName(tradeGroup.value))

const preview = computed(() =>
  priceFor(giveType.value, getType.value, amount.value) * (1 - commission.value),
)

const availableGive = computed(() => {
  const pile = getGroupResources(store.state.game, tradeGroup.value)
  return Math.floor(Number(pile[giveType.value] || 0))
})

const canTrade = computed(() =>
  giveType.value !== getType.value &&
  amount.value > 0 &&
  availableGive.value >= amount.value,
)

const message = computed(() =>
  store.state.game.economy?.marketMessages?.[tradeGroup.value] || '',
)

const popupStyle = computed(() => {
  const width = 320
  const height = 280
  const left = Math.max(8, Math.min(props.x, window.innerWidth - width - 8))
  const top = Math.max(8, Math.min(props.y, window.innerHeight - height - 8))
  return { left: `${left}px`, top: `${top}px` }
})

const trade = () => {
  exchange(
    store.state.game,
    giveType.value,
    getType.value,
    amount.value,
    tradeGroup.value,
  )
}

const handleKeydown = (event) => {
  if (event.key === 'Escape') emit('close')
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.market-popup {
  position: fixed;
  z-index: 3000;
  width: 320px;
  display: grid;
  gap: 10px;
  padding: 14px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 10px;
  background: rgba(24, 34, 26, 0.97);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.45);
  color: tokens.$color-light;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  &__title {
    color: tokens.$color-accent;
  }

  &__close {
    width: 26px;
    height: 26px;
    padding: 0;
    @include mixins.control;
    color: inherit;
    font-size: 18px;
    line-height: 1;
    cursor: pointer;

    &:hover {
      border-color: rgba(143, 255, 161, 0.75);
      background: rgba(143, 255, 161, 0.16);
    }
  }

  &__row {
    display: flex;
    align-items: flex-end;
    gap: 8px;
  }

  &__field {
    display: grid;
    gap: 3px;
    flex: 1;
    font-size: 11px;
  }

  &__input,
  &__select {
    min-width: 0;
  }

  &__input {
    @include mixins.control;
    padding: 4px 6px;
  }

  &__select option {
    color: #000;
    background: tokens.$color-white;
  }

  &__button {
    @include mixins.control;
    @include mixins.interactive;
    padding: 5px 10px;

    &:disabled {
      opacity: 0.45;
    }
  }

  &__hint {
    font-size: 11px;
    opacity: 0.82;
  }

  &__error {
    color: tokens.$color-danger;
    font-size: 11px;
  }

  &__message {
    font-size: 11px;
    color: tokens.$color-success;
  }
}
</style>
