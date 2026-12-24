<template>
  <div class="victory-settings">
    <label>
      Условие победы
      <select
        :value="value.mode"
        :disabled="disabled"
        @change="change({ mode: $event.target.value })"
      >
        <option value="units">Уничтожение</option>
        <option value="destruction">Разрушение</option>
        <option value="economy">Экономика</option>
      </select>
    </label>
    <label v-if="value.mode === 'economy'">
      Цель золота
      <input
        type="number"
        min="1"
        :value="value.goldTarget"
        :disabled="disabled"
        @change="changeGold"
      />
    </label>
    <small>{{ labels[value.mode] }}</small>
  </div>
</template>

<script setup>
const props = defineProps({
  value: { type: Object, required: true },
  disabled: Boolean
});

const emit = defineEmits(['change']);
const labels = {
  units: 'У соперников не должно остаться бойцов.',
  destruction: 'У соперников не должно остаться ни бойцов, ни зданий.',
  economy: 'Первым накопите нужное количество золота.'
};

const change = patch => emit('change', {
  ...props.value,
  ...patch
});

const changeGold = event => {
  const goldTarget = Number(event.target.value);
  if (Number.isSafeInteger(goldTarget) && goldTarget > 0) {
    change({ goldTarget });
  } else {
    event.target.value = props.value.goldTarget;
  }
};
</script>

<style scoped>
.victory-settings, label { display: grid; gap: 7px; }
input, select {
  width: 100%;
  border-radius: 5px;
  border: 1px solid #415667;
  background: #172d40;
  font: inherit;
  color: #f1f3f5;
  padding: 9px;
}
select { cursor: pointer; }
small { color: #adbecc; font-size: 14px; line-height: 1.45; }
</style>
