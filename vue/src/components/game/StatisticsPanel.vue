<template>
  <div class="stats">
    <h3>Статистика партии</h3>
    <table>
      <thead>
        <tr>
          <th>Нация</th>
          <th>Дерево</th>
          <th>Камень</th>
          <th>Руда</th>
          <th>Золото</th>
          <th>Персонажи</th>
          <th>Здания</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="group in groups"
          :key="group.id"
        >
          <th :style="{color:group.color}">{{ group.name }}</th>
          <td
            v-for="key in ['wood','stone','ore','gold']"
            :key="key"
          >{{ statistics[group.id]?.resources[key] ?? 0 }}</td>
          <td>{{ statistics[group.id]?.unitsDestroyed ?? 0 }}</td>
          <td>{{ statistics[group.id]?.buildingsDestroyed ?? 0 }}</td>
        </tr>
      </tbody>
    </table>
    <small>Ресурсы — доставленные на склад; персонажи и здания — уничтоженные в бою.</small>
  </div>
</template>

<script setup>
defineProps({
  groups: { type: Array, required: true },
  statistics: { type: Object, required: true }
});
</script>

<style scoped>
.stats {
  overflow: auto;
  margin: 12px 0;
  max-width: 85vw;
  max-height: 45vh;
}
table {
  border-collapse: collapse;
  font-size: 12px;
  margin-bottom: 8px;
}
th, td {
  padding: 5px;
  border: 1px solid #58615a;
  text-align: center;
}
</style>
