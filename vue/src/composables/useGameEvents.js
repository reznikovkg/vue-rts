import { useStore } from 'vuex';

export const useGameEvents = (store = useStore()) => {
  const bind = name => async payload => {
    await store.dispatch(name, payload);
  };

  return {
    select: bind('game/select'),
    toggleSelected: bind('game/toggleSelected'),
    selectArea: bind('game/selectArea'),
    move: bind('game/moveSelected'),
    deliver: bind('game/deliverSelected'),
    gather: bind('game/gatherSelected'),
    attack: bind('game/attackSelected'),
    attackGroup: bind('game/attackGroup'),
    selfDestruct: bind('game/selfDestruct'),
    startPlacement: bind('game/startPlacement'),
    placeBuilding: bind('game/placeBuilding'),
    cancelPlacement: bind('game/cancelPlacement'),
    spawn: bind('game/spawnUnits')
  };
};
