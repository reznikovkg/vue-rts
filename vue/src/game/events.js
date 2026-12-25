export const ORDER_TYPES = {
  MOVE: 'move',
  ATTACK: 'attack',
  GATHER: 'gather',
  DELIVER: 'deliver'
};

export const addOrders = (events, nextId, unitIds, order, append = false) => {
  const ids = new Set(unitIds);
  const next = events.filter(event => append || !ids.has(event.unitId)).map(event => ({
    ...event
  }));
  const lastOrders = new Map(next.map(event => [event.unitId, event]));
  unitIds.forEach(unitId => {
    const previous = lastOrders.get(unitId);
    const event = {
      ...order,
      id: nextId++,
      unitId,
      nextId: null
    };
    if (previous) {
      previous.nextId = event.id;
    }
    next.push(event);
    lastOrders.set(unitId, event);
  });
  return { events: next, nextEventId: nextId };
};

export const removeOrder = (events, id) => {
  const finished = events.find(event => event.id === id);
  if (!finished) {
    return events;
  }
  return events.filter(event => event.id !== id).map(event => event.nextId === id ? {
    ...event,
    nextId: finished.nextId
  } : event);
};
