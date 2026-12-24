<template>
  <div class="market-panel">
    <strong>Рынок — комиссия {{ MARKET_COMMISSION }}%</strong>
    <label>Отдать
      <select v-model="from" aria-label="Отдаваемый ресурс">
        <option v-for="(label, key) in RESOURCE_TYPES" :key="key" :value="key">{{ label }}</option>
      </select>
    </label>
    <label>Получить
      <select v-model="to" aria-label="Получаемый ресурс">
        <option v-for="(label, key) in RESOURCE_TYPES" :key="key" :value="key">{{ label }}</option>
      </select>
    </label>
    <label>Количество
      <input
        v-model.number="amount"
        type="number"
        min="2"
        step="1"
        aria-label="Количество ресурсов"
      />
    </label>
    <span>Получишь: {{ received }} {{ RESOURCE_TYPES[to] }} · Доступно: {{ resources?.[from] ?? 0 }}</span>
    <button type="button" :disabled="!allowed" @click="exchange">Обменять</button>
    <span v-if="!allowed && !finished">Выбери разные ресурсы и доступное количество.</span>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useStore } from 'vuex';
import {
  MARKET_COMMISSION,
  RESOURCE_TYPES,
  exchangeReceived,
  exchangeResources,
} from '@/game/economy';
import { PHASES } from '@/store/game';

const props = defineProps({
  market: { type: Object, required: true }
});

const store = useStore();
const from = ref('wood');
const to = ref('gold');
const amount = ref(10);
const resources = computed(() => store.getters['game/getResources'](props.market.groupId));
const finished = computed(() => store.state.game.phase === PHASES.FINISHED);
const received = computed(() => exchangeReceived(amount.value));
const allowed = computed(() => !finished.value
  && !!exchangeResources(resources.value, from.value, to.value, amount.value));
const exchange = () => store.dispatch('game/exchangeResources', {
  id: props.market.id,
  from: from.value,
  to: to.value,
  amount: amount.value
});
</script>

<style scoped lang="scss">
@use '@/assets/game-ui' as ui;
.market-panel {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  margin-top: 8px;
}
.market-panel label {
  display: flex;
  align-items: center;
  gap: 4px;
}
.market-panel input, .market-panel select, .market-panel button {
  @include ui.button;
}
.market-panel input {
  width: 64px;
}
</style>
