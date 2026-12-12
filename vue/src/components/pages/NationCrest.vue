<template>
  <svg viewBox="0 0 48 56" :style="{ color: groupColor(group) }" aria-hidden="true" class="crest">
    <path d="M1 5 24 1l23 4v19q0 18-23 31Q1 42 1 24Z" fill="#141720" />
    <path d="M3 6 24 2l21 4v18q0 17-21 29Q3 41 3 24Z" fill="currentColor" />
    <path d="M24 2 3 6v18q0 17 21 29Z" fill="#fff" opacity=".22" />
    <path d="M24 2 45 6v18q0 17-21 29Z" fill="#361d15" opacity=".22" />
    <path d="M6 9 24 6l18 3v15q0 15-18 25Q6 39 6 24Z" stroke="#382617" opacity=".45" fill="none" />
    <path :d="marks[(group - 1) % marks.length]" fill="#2b2730" fill-rule="evenodd" />
  </svg>
</template>

<script setup lang="ts">
import { groupColor } from '@/game/groups'

defineProps<{ group: number }>()
const marks = [
  'M24 11l5 11 8-6-4 14H15l-4-14 8 6zm-9 21h18v3H15z',
  'M21 11h6v9h9v6h-9v12h-6V26h-9v-6h9z',
  'M28 11a13 13 0 1 0 9 20 11 11 0 0 1-9-20M31 16l2 4 4 1-4 2-2 4-1-4-4-2 4-1z',
  'M24 11 35 25 24 39 13 25zm0 7-5 7 5 7 5-7z',
  'M24 10l7 10-7 17-7-17zm-12 8 8 6v7l-8-7zm24 0-8 6v7l8-7z',
  'M24 10l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z',
  'M35 24a11 11 0 1 1-22 0 11 11 0 1 1 22 0',
  'M11 31l13-20 13 20zm8-4h10l-5-8zm-1 6h12v3H18z',
]
</script>
