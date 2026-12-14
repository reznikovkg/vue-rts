<template>
  <!-- обмен на рынке: сколько и какого ресурса отдать, на что поменять; рынок берет комиссию -->
  <div class="market-panel">
    <span>Отдать</span>
    <input
      v-model.number="amount"
      type="number"
      min="1"
      class="market-panel__amount"
      aria-label="Сколько отдать"
    >
    <select v-model="give" aria-label="Что отдать">
      <option
        v-for="option in options"
        :key="option.key"
        :value="option.key"
      >{{ option.label }}</option>
    </select>
    <span>→</span>
    <select v-model="get" aria-label="Что получить">
      <option
        v-for="option in options"
        :key="option.key"
        :value="option.key"
      >{{ option.label }}</option>
    </select>
    <span>получите <strong>{{ received }}</strong></span>
    <button
      type="button"
      class="market-panel__trade"
      :disabled="!canTrade"
      @click="onTrade"
    >Обменять</button>
    <span class="market-panel__fee">комиссия {{ FEE_PERCENT }}%</span>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useStore } from 'vuex'
import { exchange, MARKET_FEE, tradeResult } from '@/game/market'
import { stockRows } from '@/game/resources'
import { PHASES } from '@/store/game'

const FEE_PERCENT = MARKET_FEE * 100

const props = defineProps({
  market: { type: Object, required: true },
  actions: { type: Object, required: true },
})

const store = useStore()
const give = ref('wood')
const get = ref('blood')
const amount = ref(10)

// платит клан хозяина рынка, в списке видно, сколько чего у него есть
const stock = computed(() => store.getters['game/getGroup'](props.market.groupId)?.resources)
const options = computed(() => stockRows(stock.value).map((row) => ({
  key: row.key,
  label: `${row.name} (${row.amount})`,
})))
// пустое поле дает NaN - тогда показываем 0
const received = computed(() => {
  const result = tradeResult(give.value, get.value, amount.value)
  return Math.max(0, result || 0)
})
const finished = computed(() => store.state.game.phase === PHASES.FINISHED)
const canTrade = computed(() => {
  if (finished.value || !stock.value) return false
  return !!exchange(stock.value, give.value, get.value, amount.value)
})

const onTrade = () => props.actions.trade({
  marketId: props.market.id,
  give: give.value,
  get: get.value,
  amount: amount.value,
})
</script>

<style scoped lang="scss">
@use '@/assets/game-ui' as ui;

.market-panel {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 4px 6px;

  span {
    color: ui.$muted;
  }

  strong {
    color: #fff;
  }

  select,
  input {
    @include ui.button;
    padding: 2px 4px;
  }

  &__amount {
    width: 56px;
  }

  &__trade {
    @include ui.button;
    padding: 3px 8px;
    border-color: ui.$accent;
  }

  &__fee {
    font-size: 11px;
  }
}
</style>
