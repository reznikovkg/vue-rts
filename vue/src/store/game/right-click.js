import { canAttack, entityAtPoint } from '../../game/entities.js';
import { canDeliverTo, canGather } from '../../game/gathering.js';

const targetAt = (getters, point, unitId) => {
  const visible = getters.getVisibleEntities;
  if (unitId != null) {
    return visible.find(entity => entity.id === unitId);
  }
  return entityAtPoint(visible, getters.toWorld(point));
};

const actionFor = (selected, target, relations) => {
  if (selected.some(unit => canGather(unit, target))) {
    return 'gatherSelected';
  }
  if (selected.some(unit => canDeliverTo(unit, target))) {
    return 'deliverSelected';
  }
  if (selected.some(unit => canAttack(unit, target, relations))) {
    return 'attackSelected';
  }
  return null;
};

export const rightClick = async ({ getters, dispatch }, { point, unitId, append = false }) => {
  if (getters.getPlacement) {
    await dispatch('cancelPlacement');
    return;
  }
  const target = targetAt(getters, point, unitId);
  const action = target && actionFor(getters.getSelected, target, getters.getRelations);
  if (action) {
    await dispatch(action, { targetId: target.id, append });
  } else {
    await dispatch('moveSelected', { point, append });
  }
};
