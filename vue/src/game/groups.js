import { createResources } from './economy.js';

const TOTEMS = ['Ворона', 'Волка', 'Рыси', 'Совы', 'Медведя', 'Лиса', 'Вепря', 'Змея'];

const PALETTE = [
  '#e0565b', '#f0b445', '#e6edf3', '#4fd1c5',
  '#b48cff', '#a6e05a', '#ff8a3d', '#ff7eb6'
];

export const nextGroupNumber = groups => {
  const numbers = groups.map(group => Number(group.id.replace('group', '')));
  return Math.max(0, ...numbers) + 1;
};

export const createGroup = index => {
  const totem = TOTEMS[(index - 1) % TOTEMS.length];
  const round = Math.ceil(index / TOTEMS.length);
  return {
    id: `group${index}`,
    resources: createResources(),
    nationNumber: index,
    name: `Клан ${totem}${round > 1 ? ` ${round}` : ''}`,
    color: PALETTE[index - 1] ?? `hsl(${index * 137.508 % 360} 70% 66%)`
  };
};

export const createGroups = count =>
  Array.from({ length: count }, (_, index) => createGroup(index + 1));

export const colorOf = group => group?.color ?? '#999999';
