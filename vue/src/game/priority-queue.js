export class PriorityQueue {
  constructor(priorityOf) {
    this.priorityOf = priorityOf;
    this.items = [];
  }

  get size() {
    return this.items.length;
  }

  push(item) {
    const { items, priorityOf } = this;
    let index = items.length;
    items.push(item);

    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (priorityOf(items[parent]) <= priorityOf(item)) {
        break;
      }
      items[index] = items[parent];
      index = parent;
    }
    items[index] = item;
  }

  pop() {
    const { items, priorityOf } = this;
    const first = items[0];
    const last = items.pop();
    if (!items.length) {
      return first;
    }

    let index = 0;
    while (index * 2 + 1 < items.length) {
      const left = index * 2 + 1;
      const right = left + 1;
      const preferRight = right < items.length && priorityOf(items[right]) < priorityOf(items[left]);
      const child = preferRight ? right : left;

      if (priorityOf(last) <= priorityOf(items[child])) {
        break;
      }
      items[index] = items[child];
      index = child;
    }

    items[index] = last;
    return first;
  }
}
