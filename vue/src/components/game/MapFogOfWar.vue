<template>
  <!-- туман войны: темный слой с маской; в маске белое - темно, серое - полутьма, черное - видно -->
  <g
    v-if="!revealed"
    class="map-fog-of-war"
  >
    <defs>
      <!-- размытие сглаживает ступеньки клеток и края кругов обзора -->
      <filter
        id="fog-of-war-blur"
        x="-5%"
        y="-5%"
        width="110%"
        height="110%"
      >
        <feGaussianBlur stdDeviation="0.7" />
      </filter>
      <mask
        id="fog-of-war-mask"
        maskUnits="userSpaceOnUse"
        v-bind="area"
      >
        <g filter="url(#fog-of-war-blur)">
          <rect
            v-bind="area"
            fill="#fff"
          />
          <path
            :d="explored"
            fill="#8a8a8a"
          />
          <circle
            v-for="eye in eyes"
            :key="eye.id"
            :cx="eye.x"
            :cy="eye.y"
            :r="eye.r"
            fill="#000"
          />
        </g>
      </mask>
    </defs>
    <rect
      v-bind="area"
      class="map-fog-of-war__shade"
      mask="url(#fog-of-war-mask)"
    />
  </g>
</template>

<script setup>
import { computed } from 'vue'
import { useStore } from 'vuex'

const MARGIN = 4 // клеток за краем карты: размытие у края не должно светлеть

const store = useStore()
const revealed = computed(() => store.getters['game/isMapRevealed'])
const explored = computed(() => store.getters['game/getExploredPath'])
const eyes = computed(() => store.getters['game/getSightCircles'])
const area = computed(() => {
  const { minX, minY, maxX, maxY } = store.getters['game/getMap'].bounds
  return { x: minX - MARGIN, y: minY - MARGIN, width: maxX - minX + 2 * MARGIN, height: maxY - minY + 2 * MARGIN }
})
</script>

<style scoped lang="scss">
.map-fog-of-war {
  pointer-events: none;

  &__shade {
    fill: #07090b;
  }
}
</style>
