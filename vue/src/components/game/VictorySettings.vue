<template>
  <div class="victory-settings">
    <label>Режим: <select
        :value="value.mode"
        :disabled="disabled"
        @change="change({mode:$event.target.value})"
      >
        <option value="units">Уничтожение</option>
        <option value="destruction">Разрушение</option>
        <option value="economy">Экономика</option>
      </select></label>
    <label v-if="value.mode === 'economy'">Цель золота <input
        type="number"
        min="1"
        :value="value.goldTarget"
        :disabled="disabled"
        @change="changeGold"
      /></label>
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
  units: 'Останутся персонажи только одной стороны',
  destruction: 'Останутся персонажи и здания одной стороны',
  economy: 'Достигнуть указанного запаса золота'
};
const change = patch => emit('change', {
  ...props.value,
  ...patch
});

const changeGold = event => {
  const n = Number(event.target.value);
  if (Number.isSafeInteger(n) && n > 0) {
    change({ goldTarget: n });
  } else {
    event.target.value = props.value.goldTarget;
  }
};
</script>

<style scoped>
.victory-settings {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin: 5px 0;
}
small {
  display: block;
  width: 100%;
}
input {
  width: 80px;
}
</style>
