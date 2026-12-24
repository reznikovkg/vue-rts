<template>
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linejoin="round"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <path :d="paths[name]" />
  </svg>
</template>

<script setup>
defineProps({ name: { type: String, required: true } });

const paths = {
  battle: 'M3 3l4 1 12 13-2 2L4 7zM14 20l6-6m-2 4 3 3M14 8l3-4 4-1-1 4-4 4M8 14l-3 3 2 2 3-3M4 14l6 6m-4-2-3 3',
  load: 'M3 18V5h7l2 3h9v4M3 19l3-8h16l-3 8z',
  editor: 'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
  save: 'M4 3h13l4 4v14H3V3zM7 3v6h9V3M7 21v-8h10v8',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  keys: 'M2 5h20v14H2zM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
  arrow: 'M9 5l7 7-7 7',
  back: 'M10 5l-7 7 7 7M3 12h18',
  play: 'M6 4l13 8-13 8z',
  pause: 'M7 5h2v14H7zM15 5h2v14h-2z',
  menu: 'M3 5h18M3 12h18M3 19h18',
  build: 'M3 21V4h3v3h3V4h2v7h2V4h2v3h3V4h3v17zM9 21v-4a3 3 0 0 1 6 0v4',
  clans: 'M3 4l9-2 9 2v7q0 7-9 11-9-4-9-11zM12 2v20M3 10h18',
  rules: 'M4 22V3m0 1q4-3 8 0t8 0v10q-4 3-8 0t-8 0',
  close: 'M5 5l14 14M5 19 19 5',
  wood: 'M12 2l-6 9h3l-5 7h16l-5-7h3zM12 18v4',
  stone: 'M2 16l3-9 8-4 6 3 3 11-5 3H7zM5 7l7 3 7-4M7 20l5-10 5 10',
  ore: 'M6 9l6-7 6 7-6 13zM6 9h12M12 2v20M8 16l-5-4v5l9 5 9-5v-5l-5 4',
  gold: 'M3 7a7 3 0 1 0 14 0 7 3 0 1 0-14 0v9q0 3 7 3M3 12q1 3 7 3M17 7v3M21 16a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  home: 'M2 11l10-9 10 9M5 9v12h14V9M10 21v-7h4v7',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14'
};
</script>
