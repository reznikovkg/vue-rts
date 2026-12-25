<template>
  <section class="editor-palette">
    <div class="editor-palette__group">
      <strong class="editor-palette__title">Местность</strong>
      <button
        v-for="tool in terrainTools"
        :key="tool.value"
        type="button"
        class="editor-palette__button"
        :class="{ 'editor-palette__button--active': state.tool === tool.value }"
        @click="selectTool(tool.value)"
      >{{ tool.label }}</button>
    </div>

    <div class="editor-palette__group">
      <strong class="editor-palette__title">Нация</strong>
      <select v-model.number="state.nationId" class="editor-palette__select">
        <option v-for="nation in nations" :key="nation.id" :value="nation.id">
          {{ nation.name }}
        </option>
      </select>
    </div>

    <div class="editor-palette__group">
      <strong class="editor-palette__title">Персонажи</strong>
      <button
        type="button"
        class="editor-palette__button"
        :class="{ 'editor-palette__button--active': state.tool === 'unit' }"
        @click="selectTool('unit')"
      >Персонаж</button>
      <select v-model="state.unitRole" class="editor-palette__select">
        <option v-for="role in unitRoles" :key="role.value" :value="role.value">
          {{ role.label }}
        </option>
      </select>
    </div>

    <div class="editor-palette__group">
      <strong class="editor-palette__title">Здания</strong>
      <button
        type="button"
        class="editor-palette__button"
        :class="{ 'editor-palette__button--active': state.tool === 'building' }"
        @click="selectTool('building')"
      >Здание</button>
      <select v-model="state.buildingType" class="editor-palette__select">
        <option v-for="type in buildingTypes" :key="type.value" :value="type.value">
          {{ type.label }}
        </option>
      </select>
    </div>

    <div class="editor-palette__group">
      <strong class="editor-palette__title">Объекты ресурсов</strong>
      <button
        v-for="tool in resourceTools"
        :key="tool.value"
        type="button"
        class="editor-palette__button"
        :class="{ 'editor-palette__button--active': state.tool === tool.value }"
        @click="selectTool(tool.value)"
      >{{ tool.label }}</button>
    </div>

    <div class="editor-palette__group editor-palette__group--resources">
      <strong class="editor-palette__title">Начальные ресурсы</strong>
      <div
        v-for="nation in nations"
        :key="nation.id"
        class="editor-palette__resource-row"
      >
        <span
          class="editor-palette__side"
          :class="`editor-palette__side--${nation.id}`"
        >{{ nation.name }}</span>
        <label
          v-for="type in resourceTypes"
          :key="`${nation.id}-${type}`"
          class="editor-palette__resource-label"
        >
          {{ RESOURCE_TYPES[type].name }}
          <input
            class="editor-palette__input"
            type="number"
            min="0"
            :value="state.resources[nation.id][type]"
            @input="setResource(nation.id, type, $event.target.value)"
          >
        </label>
      </div>
    </div>

    <small class="editor-palette__hint">ЛКМ - разместить объект, ПКМ - удалить</small>
  </section>
</template>

<script setup>
import { useMapEditor } from '@/composables/useMapEditor'
import { UNIT_ROLES } from '@/store/game/units'
import { NATIONS } from '@/store/game/nations'
import { RESOURCE_TYPES } from '@/store/game/resources'

const { state, setResource } = useMapEditor()

const selectTool = (tool) => (state.tool = tool)

const resourceTypes = Object.keys(RESOURCE_TYPES)

const nations = Object.values(NATIONS)

const terrainTools = [
  { value: 'land', label: 'Трава' },
  { value: 'water', label: 'Вода' }
]

const unitRoles = ['melee', 'ranged', 'worker'].map(value => ({
  value,
  label: UNIT_ROLES[value].roleName
}))

const buildingTypes = [
  { value: 'barracks', label: 'Казарма' },
  { value: 'outpost', label: 'Пост' },
  { value: 'storage', label: 'Склад' },
  { value: 'market', label: 'Рынок' }
]

const resourceTools = [
  { value: 'resource-forest', label: `${RESOURCE_TYPES.wood.icon} Лес` },
  { value: 'resource-stone', label: `${RESOURCE_TYPES.stone.icon} Камень` },
  { value: 'resource-ore', label: `${RESOURCE_TYPES.ore.icon} Руда` },
  { value: 'resource-gold', label: `${RESOURCE_TYPES.gold.icon} Золото` }
]
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.editor-palette {
  @include mixins.panel(rgba(24, 35, 29, 0.85), 10px);
  display: grid;
  gap: 10px;
  padding: 10px;

  &__group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;

    &--resources {
      flex-direction: column;
      align-items: flex-start;
    }
  }

  &__title {
    min-width: 110px;
    color: tokens.$color-accent;
    font-size: 12px;
  }

  &__button {
    @include mixins.control;
    @include mixins.interactive;

    &--active {
      border-color: tokens.$color-selection;
      background: rgba(114, 255, 114, 0.16);
      color: tokens.$color-light;
    }
  }

  &__select,
  &__input {
    @include mixins.control;
    padding: 4px 6px;
  }

  &__select option {
    color: #000;
    background: tokens.$color-white;
  }

  &__resource-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  &__resource-label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
  }

  &__resource-row &__input {
    width: 64px;
  }

  &__side {
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 11px;

    &--1 {
      background: rgba(79, 124, 255, 0.35);
    }

    &--2 {
      background: rgba(255, 91, 84, 0.35);
    }

    &--3 {
      background: rgba(242, 201, 76, 0.35);
    }
  }

  &__hint {
    color: tokens.$color-muted;
    font-size: 11px;
  }
}
</style>