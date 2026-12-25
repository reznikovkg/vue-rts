<template>
  <div class="building-art" :class="`building-art--${kind}`">
    <svg v-if="kind === 'forest'" viewBox="0 0 280 250">
      <ellipse cx="140" cy="216" rx="92" ry="20" fill="rgba(0,0,0,0.20)" />
      <rect x="60" y="165" width="11" height="42" rx="3" fill="#6b4a2f" />
      <polygon points="66,138 118,206 14,206" fill="#2f6b34" />
      <polygon points="66,112 110,176 22,176" fill="#3f8a45" />
      <polygon points="66,86 102,146 30,146" fill="#57a85c" />
      <rect x="138" y="150" width="13" height="58" rx="4" fill="#6b4a2f" />
      <polygon points="144,118 202,206 86,206" fill="#275c2d" />
      <polygon points="144,88 192,172 96,172" fill="#3f8a45" />
      <polygon points="144,58 182,136 106,136" fill="#5fae63" />
      <rect x="204" y="170" width="10" height="38" rx="3" fill="#6b4a2f" />
      <polygon points="209,146 258,206 160,206" fill="#2f6b34" />
      <polygon points="209,122 250,176 168,176" fill="#3f8a45" />
      <polygon points="209,100 242,146 176,146" fill="#57a85c" />
    </svg>

    <svg v-else-if="kind === 'stone'" viewBox="0 0 280 250">
      <ellipse cx="140" cy="218" rx="104" ry="20" fill="rgba(0,0,0,0.20)" />
      <polygon points="112,214 84,168 118,126 176,110 218,150 206,202 158,218" fill="#8a9099" />
      <polygon points="118,126 176,110 198,150 150,168" fill="#a6adb6" />
      <polygon points="118,126 150,168 112,214 84,168" fill="#6f767f" />
      <polygon points="206,202 176,110 218,150" fill="#767d86" />
      <polygon points="44,214 34,182 60,160 98,176 102,208 74,218" fill="#9aa0a6" />
      <polygon points="60,160 98,176 86,198 54,186" fill="#b6bcc4" />
      <polygon points="198,208 194,182 220,170 252,186 246,212 220,218" fill="#7f868f" />
      <polygon points="220,170 252,186 238,200 210,192" fill="#9aa0a6" />
    </svg>

    <svg v-else-if="kind === 'ore'" viewBox="0 0 280 250">
      <ellipse cx="140" cy="218" rx="104" ry="20" fill="rgba(0,0,0,0.20)" />
      <polygon points="112,214 84,168 118,126 176,110 218,150 206,202 158,218" fill="#7f858c" />
      <polygon points="118,126 176,110 198,150 150,168" fill="#9aa0a6" />
      <polygon points="118,126 150,168 112,214 84,168" fill="#666c74" />
      <polygon points="44,214 34,182 60,160 98,176 102,208 74,218" fill="#8a9099" />
      <polygon points="198,208 194,182 220,170 252,186 246,212 220,218" fill="#767d86" />
      <polygon points="150,150 166,112 182,150 166,182" fill="#c96a2c" />
      <polygon points="166,112 182,150 166,150" fill="#e88b45" />
      <polygon points="128,168 138,138 148,168 138,190" fill="#d9772f" />
      <polygon points="138,138 148,168 138,168" fill="#f0a25a" />
      <polygon points="186,176 195,150 204,176 195,196" fill="#b85f28" />
      <circle cx="120" cy="196" r="3" fill="#e88b45" />
      <circle cx="196" cy="200" r="2.5" fill="#e88b45" />
      <circle cx="162" cy="198" r="2" fill="#f0a25a" />
    </svg>

    <svg v-else-if="kind === 'gold'" viewBox="0 0 280 250">
      <ellipse cx="140" cy="218" rx="104" ry="20" fill="rgba(0,0,0,0.20)" />
      <polygon points="112,214 84,168 118,126 176,110 218,150 206,202 158,218" fill="#8a9099" />
      <polygon points="118,126 176,110 198,150 150,168" fill="#a6adb6" />
      <polygon points="118,126 150,168 112,214 84,168" fill="#6f767f" />
      <polygon points="44,214 34,182 60,160 98,176 102,208 74,218" fill="#9aa0a6" />
      <polygon points="198,208 194,182 220,170 252,186 246,212 220,218" fill="#7f868f" />
      <circle cx="150" cy="165" r="14" fill="#e3bd4d" stroke="#b9922f" stroke-width="3" />
      <circle cx="146" cy="160" r="4" fill="#fff2b0" />
      <circle cx="183" cy="188" r="10" fill="#e3bd4d" stroke="#b9922f" stroke-width="2.5" />
      <circle cx="120" cy="190" r="8" fill="#e3bd4d" stroke="#b9922f" stroke-width="2" />
      <circle cx="202" cy="150" r="7" fill="#f0d06a" />
      <circle cx="72" cy="188" r="6" fill="#e3bd4d" />
    </svg>

    <svg v-else-if="kind === 'storage'" viewBox="0 0 280 250">
      <ellipse cx="140" cy="216" rx="100" ry="20" fill="rgba(0,0,0,0.20)" />
      <polygon points="216,126 242,114 242,194 216,214" fill="#5a381f" stroke="#452a16" stroke-width="2" />
      <rect x="54" y="118" width="166" height="96" rx="5" fill="#8a5a35" stroke="#5c3a21" stroke-width="3" />
      <polygon points="54,118 220,118 220,134 54,134" fill="#a66e42" opacity="0.55" />
      <line x1="60" y1="148" x2="214" y2="148" stroke="#6b4526" stroke-width="2.5" opacity="0.65" />
      <line x1="60" y1="170" x2="214" y2="170" stroke="#6b4526" stroke-width="2.5" opacity="0.65" />
      <line x1="60" y1="192" x2="214" y2="192" stroke="#6b4526" stroke-width="2.5" opacity="0.65" />
      <rect x="108" y="148" width="64" height="66" rx="2" fill="#3b2414" stroke="#2f1d10" stroke-width="2" />
      <rect x="115" y="155" width="50" height="59" fill="#5a371e" stroke="#7a4d2a" stroke-width="2" />
      <line x1="140" y1="155" x2="140" y2="214" stroke="#3a2415" stroke-width="2" />
      <circle cx="134" cy="186" r="2.2" fill="#d2a25c" />
      <polygon points="36,126 140,66 244,126 234,140 140,86 46,140" fill="#6b4526" stroke="#4a2d19" stroke-width="2" stroke-linejoin="round" />
      <polygon points="40,124 140,62 240,124" fill="#a86a3c" stroke="#5c3a21" stroke-width="3" stroke-linejoin="round" />
      <polygon points="140,62 240,124 140,124" fill="#8a5a35" opacity="0.6" />
      <line x1="78" y1="123" x2="140" y2="82" stroke="#c18556" stroke-width="2" opacity="0.55" />
      <polygon points="190,172 202,160 246,160 234,172" fill="#c7925c" stroke="#6b4526" stroke-width="2" stroke-linejoin="round" />
      <polygon points="190,172 234,172 234,212 190,212" fill="#b07a45" stroke="#6b4526" stroke-width="2" />
      <polygon points="234,172 246,160 246,200 234,212" fill="#80502b" stroke="#5c3a21" stroke-width="2" />
      <line x1="190" y1="172" x2="234" y2="212" stroke="#6b4526" stroke-width="2" />
      <line x1="234" y1="172" x2="190" y2="212" stroke="#6b4526" stroke-width="2" />
    </svg>

    <svg v-else-if="kind === 'market'" viewBox="0 0 280 250">
      <ellipse cx="140" cy="218" rx="104" ry="20" fill="rgba(0,0,0,0.20)" />
      <rect x="60" y="118" width="7" height="92" fill="#6b4526" />
      <rect x="213" y="118" width="7" height="92" fill="#6b4526" />
      <rect x="66" y="168" width="148" height="18" fill="#8a5a35" stroke="#5c3a21" stroke-width="2" />
      <rect x="74" y="186" width="10" height="24" fill="#6b4526" />
      <rect x="196" y="186" width="10" height="24" fill="#6b4526" />
      <circle cx="100" cy="160" r="9" fill="#d6544c" />
      <circle cx="124" cy="162" r="7" fill="#e8a33c" />
      <circle cx="150" cy="160" r="8" fill="#7fae4a" />
      <circle cx="176" cy="162" r="7" fill="#d6544c" />
      <rect x="52" y="108" width="176" height="42" fill="#f2ede0" stroke="#7a3a35" stroke-width="3" />
      <rect
        v-for="stripe in awningStripes"
        :key="stripe.x"
        :x="stripe.x"
        y="110"
        :width="stripe.width"
        height="38"
        :fill="stripe.color"
      />
      <rect x="52" y="108" width="176" height="42" fill="none" stroke="#7a3a35" stroke-width="3" />
      <circle
        v-for="scallop in awningScallops"
        :key="`s-${scallop.x}`"
        :cx="scallop.x"
        cy="150"
        r="6"
        :fill="scallop.color"
      />
    </svg>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  kind: { type: String, default: 'barracks' },
})

const awningStripes = computed(() => {
  const stripes = []
  const start = 52
  const end = 228
  const width = 16
  let index = 0
  for (let x = start; x < end; x += width) {
    stripes.push({
      x,
      width: Math.min(width, end - x),
      color: index % 2 === 0 ? '#c94b45' : '#f2ede0',
    })
    index += 1
  }
  return stripes
})

const awningScallops = computed(() => {
  const result = []
  const end = 228
  let index = 0
  for (let x = 58; x <= end; x += 16) {
    result.push({ x, color: index % 2 === 0 ? '#c94b45' : '#f2ede0' })
    index += 1
  }
  return result
})
</script>

<style scoped lang="scss">
@use '@/assets/styles/mixins' as mixins;

.building-art {
  @include mixins.absolute-fill;
  pointer-events: none;

  & > svg {
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;

    * {
      pointer-events: visiblePainted;
    }

    ellipse {
      pointer-events: none;
    }
  }
}
</style>
