const nations = [
  { name: 'Русь', color: '#ffd376' },
  { name: 'Византия', color: '#b08cff' },
  { name: 'Орда', color: '#e8736b' },
  { name: 'Викинги', color: '#6fc3e8' },
  { name: 'Франки', color: '#f5a3d6' },
  { name: 'Халифат', color: '#9be07a' },
  { name: 'Япония', color: '#f4f1e8' },
  { name: 'Ацтеки', color: '#ff9f45' },
  { name: 'Армяне', color: '#00ffff' },
]

export const groupColor = (group: number) => nations[(group - 1) % nations.length].color
export const groupName = (group: number) => nations[group - 1]?.name ?? `Нация ${group}`
