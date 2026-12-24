<template>
  <main>
    <RouterLink :to="{ name: $routes.INDEX }">В меню</RouterLink>
    <p>Счетчик {{ count }}</p>
    <label>Значение <input v-model.number="value" type="number" /></label>
    <label>Задержка, мс <input v-model.number="timeout" type="number" /></label>
    <button @click="increment">+</button>
    <button @click="setValue">Установить</button>
    <div v-for="item in list" :key="item">{{ item }}</div>
  </main>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useStore } from 'vuex';

const store = useStore();
const count = computed(() => store.getters.getCount);
const list = computed(() => store.getters['list/getList']);
const value = ref(1);
const timeout = ref(0);

const increment = () => store.dispatch('runIncrement', value.value);
const setValue = () => store.dispatch('setCount', {
  value: value.value,
  timeout: timeout.value
});
</script>
