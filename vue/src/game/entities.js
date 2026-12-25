export { BUILDING_TYPES, KINDS, RESOURCE_NODES, UNIT_TYPES } from './entity-types.js';

export {
  createBuilding,
  createResource,
  createUnit,
  ensureNextEntityId,
  getNextEntityId
} from './entity-factory.js';

export {
  canAttack,
  isBuilding,
  isBuilt,
  isMarket,
  isResource,
  isUnit,
  isWarehouse,
  isWorker,
  recruitableTypes,
  typeOf
} from './entity-rules.js';

export { entityAtPoint, shipPoints } from './entity-geometry.js';
export { stepToTarget } from './movement.js';
