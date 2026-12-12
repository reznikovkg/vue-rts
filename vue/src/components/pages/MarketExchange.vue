<template>
  <form class="market" aria-label="Обмен ресурсов" @submit.prevent="exchange"
        @mousedown.stop @click.stop @wheel.stop @keydown.esc="emit('close')">
    <header>
      <h2>Рынок</h2>
      <button type="button" aria-label="Закрыть рынок" @click="emit('close')">×</button>
    </header>
    <div class="trade">
      <div v-for="{ side, other, title } in sides" :key="side">
        <label>
          {{ title }}
          <span class="resource">
            <svg width="24" height="24" viewBox="-24 -36 48 52" aria-hidden="true">
              <GameModel :model="trade[side]" />
            </svg>
            <select v-model="trade[side]">
              <option v-for="(label, type) in resourceNames" :key="type" :value="type"
                      :disabled="type === trade[other]">
                {{ label }}
              </option>
            </select>
          </span>
        </label>
        <input v-if="side === 'from'" v-model.number="trade.amount" type="number" aria-label="Количество для обмена"
               min="2" :max="stock[trade.from]" required>
        <output v-else>{{ quote?.received ?? '—' }}</output>
        <small>В запасе {{ stock[trade[side]] }}</small>
      </div>
      <button class="swap" type="button" aria-label="Поменять ресурсы местами" @click="swap">⇄</button>
    </div>
    <p>Комиссия {{ MARKET_FEE_PERCENT }}% · {{ quote?.fee ?? '—' }} ед. (округление вверх)</p>
    <button class="submit" :disabled="!!error">Обменять</button>
    <p role="status">{{ confirmation || error }}</p>
  </form>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { exchangeQuote, MARKET_FEE_PERCENT, type Exchange } from '@/game/economy'
import { resourceNames, type ResourceStock } from '@/game/resources'
import GameModel from './GameModel.vue'

const props = defineProps<{ stock: ResourceStock }>()
const emit = defineEmits<{ exchange: [trade: Exchange]; close: [] }>()
const sides = [
  { side: 'from', other: 'to', title: 'Отдаёте' },
  { side: 'to', other: 'from', title: 'Получаете' },
] as const
const trade = reactive<Exchange>({ from: 'forest', to: 'gold', amount: 10 })
const quote = computed(() => exchangeQuote(trade))
const error = computed(() => {
  if (!quote.value) return 'Введите целое число от 2'
  if (trade.amount > props.stock[trade.from]) return 'Недостаточно ресурсов'
  if (!Number.isSafeInteger(props.stock[trade.to] + quote.value.received)) return 'Превышен лимит запасов'
  return ''
})
const confirmation = ref('')
watch(trade, () => confirmation.value = '')

const swap = () => {
  const previous = trade.from
  trade.from = trade.to
  trade.to = previous
}

const exchange = () => {
  if (error.value || !quote.value) return
  emit('exchange', { ...trade })
  confirmation.value = `Обмен выполнен · ${resourceNames[trade.to]} +${quote.value.received}`
}
</script>

<style scoped lang="scss">
.market {
  position: absolute;
  top: 12px;
  left: 12px;
  width: min(320px, 100% - 24px);
  padding: 12px;
  background: #243421;
  border: 1px solid #b9cba5;
  color: #f0f4e7;

  header, .resource {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
  }

  h2 { font-size: 18px; }

  .trade {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    gap: 8px;
    margin-top: 6px;
  }

  .swap { grid-area: 1 / 2; align-self: center; }
  .resource { margin: 4px 0; }
  svg { flex-shrink: 0; filter: brightness(1.3); }

  button, select, input, output {
    padding: 4px 6px;
    border: 1px solid #829875;
    background: #354c2e;
    font: inherit;
    color: inherit;
  }

  button, select { cursor: pointer; }
  select, input, output { width: 100%; min-width: 0; }
  input, output { display: block; background: #18271e; }
  output { color: #ffe08a; }
  small, p { color: #c9d7c3; font-size: 13px; }
  p { margin: 6px 0; }
  [role="status"] { margin-bottom: 0; }
  [role="status"]:empty { margin: 0; }

  .submit {
    width: 100%;
    background: #ffe08a;
    color: #243421;
    font-weight: 600;

    &:disabled { opacity: 0.6; cursor: default; }
  }

  @media (max-width: 410px) {
    svg { display: none; }
    .trade { gap: 4px; }
    p { font-size: 12px; }
  }
}
</style>
