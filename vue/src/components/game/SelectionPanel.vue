<template>
  <div v-if="selected.length" class="selection-panel">
    <button
      class="dismiss"
      title="Снять выбор (Esc)"
      aria-label="Снять выбор"
      @click="actions.select(null)"
    >×</button>
    <template v-if="multiple">
      <strong>Выбрано: {{ selected.length }}</strong>
      <span> · {{ selectedSummary }}</span>
    </template>
    <template v-else-if="entity">
      <div class="selection-panel__heading">
        <UnitIcon v-if="entityIsUnit" :type="entity.type" :color="group?.color" width="36" height="36" />
        <strong>{{ type.name }}</strong>
        <span class="selection-panel__group" :style="groupStyle">{{ groupName }}</span>
      </div>
      <div class="selection-panel__details">
        <span v-if="entityIsResource">Запас: <strong>{{ entity.remaining }}</strong></span>
        <span v-else>Здоровье: <strong>{{ entity.hp }} / {{ type.maxHp }}</strong></span>
        <template v-if="entityIsUnit">
          <span v-if="type.attack > 0">{{ attackLabel }}</span>
          <span>Сила: <strong>{{ type.attack }}</strong></span>
          <span>Направление: <strong>{{ directionLabel }}</strong></span>
          <span>Ходьба: <strong>{{ type.speed }} кл/с</strong></span>
          <span v-if="!type.capacity">Атака: <strong>{{ type.attackSpeed }} уд/с</strong></span>
          <span v-if="type.capacity">Груз: <strong>{{ cargoLabel }}</strong></span>
        </template>
        <span v-if="type.storage">Принимает все виды ресурсов своего клана</span>
        <span v-if="!entityIsResource">Обзор: <strong>{{ visionRadius(entity) }} кл.</strong></span>
        <span>Клетка: <strong>{{ cell }}</strong></span>
      </div>

      <div v-if="constructing" class="selection-panel__actions">
        <span>Строится: {{ buildPercent }}%</span>
        <div class="selection-panel__progress">
          <div class="selection-panel__progress-fill" :style="progressStyle"></div>
        </div>
      </div>
      <template v-else>
        <div
          v-for="spawn in spawnOptions"
          :key="spawn.type"
          class="selection-panel__actions"
        >
          <UnitIcon :type="spawn.type" :color="group?.color" width="32" height="32" />
          <span>Создать: {{ spawn.name }} ({{ spawn.cost }})</span>
          <button
            v-for="count in SPAWN_COUNTS"
            :key="count"
            type="button"
            class="selection-panel__spawn"
            :disabled="finished || !canSpawn(spawn.type, count)"
            @click="onSpawn(spawn.type, count)"
          >×{{ count }}</button>
        </div>
      </template>
      <MarketPanel v-if="type.market && !constructing" :key="entity.id" :market="entity" />
      <div v-if="entityIsUnit && group?.id === store.state.game.buildGroupId" class="selection-panel__actions">
        <span>{{ orderStatus }} · Команд: {{ orders.length }}</span>
        <button
          v-if="canSelfDestruct"
          type="button"
          class="selection-panel__destroy"
          @click="onSelfDestruct"
        >
          Самоуничтожение
        </button>
      </div>
    </template>

    <div v-if="attackOptions.length" class="selection-panel__actions">
      <span>Атаковать клан:</span>
      <button
        v-for="option in attackOptions"
        :key="option.id"
        type="button"
        class="selection-panel__clan"
        :style="option.style"
        @click="onAttackGroup(option.id)"
      >{{ option.name }}</button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';
import UnitIcon from './UnitIcon.vue';
import MarketPanel from './MarketPanel.vue';
import {
  canAttack,
  isBuilt,
  isResource,
  isUnit,
  isWorker,
  recruitableTypes,
  typeOf,
  UNIT_TYPES,
} from '@/game/entities';
import { PHASES } from '@/store/game';
import {
  RESOURCE_TYPES as resourceLabels,
  UNIT_COSTS,
  canAfford,
  formatCost,
} from '@/game/economy';
import { attackRangeOf } from '@/game/combat';
import { visionRadius } from '@/game/visibility';

const SPAWN_COUNTS = [1, 5, 10];
const props = defineProps({
  actions: { type: Object, required: true }
});

const store = useStore();
const selected = computed(() => store.getters['game/getSelected']);
const multiple = computed(() => selected.value.length > 1);
const entity = computed(() => selected.value[0] ?? null);
const entityIsResource = computed(() => isResource(entity.value));
const directionLabel = computed(() => ({
  east: 'В',
  southEast: 'ЮВ',
  south: 'Ю',
  southWest: 'ЮЗ',
  west: 'З',
  northWest: 'СЗ',
  north: 'С',
  northEast: 'СВ'
})[entity.value?.direction] ?? 'Ю');
const entityIsUnit = computed(() => !!entity.value && isUnit(entity.value));
const type = computed(() => entity.value && typeOf(entity.value));
const attackLabel = computed(() => {
  const combatType = type.value.attackRange > 1 ? 'Дальний бой' : 'Ближний бой';
  return `${combatType} · Дальность: ${attackRangeOf(entity.value)} кл.`;
});

const cargoLabel = computed(() => {
  const { amount, type: resourceType } = entity.value.cargo;
  return `${amount} / ${type.value.capacity} ${resourceLabels[resourceType] ?? ''}`;
});

const group = computed(() => entity.value && store.getters['game/getGroup'](entity.value.groupId));
const groupName = computed(() => group.value?.name);
const groupStyle = computed(() => ({
  borderColor: group.value?.color,
  color: group.value?.color
}));
const orders = computed(() => entity.value
  ? store.getters['game/getUnitEvents'](entity.value.id) : []);
const finished = computed(() => store.state.game.phase === PHASES.FINISHED);
const canSelfDestruct = computed(() => entityIsUnit.value && !finished.value);
const cell = computed(() => `${Math.floor(entity.value.x)}, ${Math.floor(entity.value.y)}`);

const selectedSummary = computed(() => {
  const counts = {};
  selected.value.forEach(item => {
    const name = typeOf(item).name;
    counts[name] = (counts[name] ?? 0) + 1;
  });
  return Object.entries(counts).map(([name, count]) => `${name} ×${count}`).join(', ');
});

const spawnOptions = computed(() => {
  return recruitableTypes(type.value).map(spawnType => ({
    type: spawnType,
    name: UNIT_TYPES[spawnType].name,
    cost: formatCost(UNIT_COSTS[spawnType])
  }));
});

const constructing = computed(() => !!entity.value && !entityIsUnit.value
  && !isBuilt(entity.value));
const buildPercent = computed(() => constructing.value
  ? Math.floor(entity.value.progress * 100) : 0);
const progressStyle = computed(() => ({
  width: `${buildPercent.value}%`
}));
const orderStatus = computed(() => {
  if (!orders.value.length) {
    return 'Ожидает приказа';
  }
  if (orders.value[0].type === 'deliver' || orders.value[0].delivering) {
    return 'Доставка / ожидание склада';
  }
  if (orders.value[0].type === 'gather') {
    return 'Добывает / идет к ресурсу';
  }
  return orders.value[0].type === 'attack' ? 'Атакует противника' : 'Перемещается';
});

const attackOptions = computed(() => {
  const units = selected.value.filter(unit => isUnit(unit) && !isWorker(unit));
  if (!units.length || finished.value) {
    return [];
  }
  const { groups, relations } = store.state.game;
  const targets = store.getters['game/getVisibleEntities'];
  const canBeAttacked = target => units.some(unit => canAttack(unit, target, relations));
  const enemyIds = new Set(targets.filter(canBeAttacked).map(target => target.groupId));

  return groups
    .filter(group => enemyIds.has(group.id))
    .map(({ id, name, color }) => ({
      id,
      name,
      style: { borderColor: color, color }
    }));
});

const onAttackGroup = groupId => props.actions.attackGroup({
  groupId,
  visibleOnly: true
});

const canSpawn = (spawnType, count) => canAfford(group.value?.resources, UNIT_COSTS[spawnType],
  count);
const onSpawn = (spawnType, count) => props.actions.spawn({
  id: entity.value.id,
  count,
  type: spawnType
});

const onSelfDestruct = () => props.actions.selfDestruct(entity.value.id);
</script>

<style scoped lang="scss">
@use '@/assets/game-ui' as ui;

.selection-panel {
  @include ui.panel;
  padding: 12px 35px 12px 16px;
  .dismiss {
    position: absolute;
    top: 6px;
    right: 6px;
    border: 0;
    background: transparent;
    font-size: 24px;
    line-height: 1;
    color: ui.$muted;
    cursor: pointer;
  }
  .dismiss:hover { color: white; }
  &__details { font-size: 13px; color: ui.$muted; }
  text-align: center;

  strong {
    color: #fff;
  }
  &__heading,
  &__details,
  &__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 4px 10px;
  }

  &__heading {
    margin-bottom: 4px;
    font-size: 13px;

    strong {
      @include ui.title;
      font-size: 16px;
    }
  }

  &__actions {
    margin-top: 10px;

    span {
      color: ui.$muted;
    }
  }

  &__group {
    padding: 1px 7px;
    border: 1px solid;
    border-radius: 4px;
    font-size: 12px;
  }

  &__progress {
    width: 120px;
    height: 8px;
    border: 1px solid ui.$border;
    border-radius: 4px;
    background: #0b0f12;
    overflow: hidden;
  }

  &__progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #5fa89a, ui.$accent);
  }

  &__spawn {
    @include ui.button;
    padding: 6px 10px;
  }

  &__clan {
    @include ui.button;
    padding: 6px 10px;
    font-size: 12px;
  }

  &__destroy {
    @include ui.button;
    border-color: ui.$danger;
    background: linear-gradient(180deg, #7a3330 0%, #55211f 100%);

    &:hover:not(:disabled) {
      background: linear-gradient(180deg, #934039 0%, #672826 100%);
    }
  }
}
</style>
