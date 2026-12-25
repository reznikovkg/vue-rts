
<template>
  <div class="unit-outfit unit-outfit__scene">

    <div
        v-if="isSoldier"
        class="unit-outfit__character unit-outfit__character--soldier"
        :style="facingStyle"
    >

      <div class="unit-outfit__cuboid unit-outfit__helmet">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        >
          <template v-if="face === 'front'">
            <div class="unit-outfit__helmet-band" />
            <div class="unit-outfit__eye unit-outfit__eye--left" />
            <div class="unit-outfit__eye unit-outfit__eye--right" />
            <div class="unit-outfit__face-guard" />
          </template>
          <div v-if="face === 'top'" class="unit-outfit__helmet-top" />
          <div v-if="face === 'back'" class="unit-outfit__helmet-back-detail" />
        </div>
      </div>


      <div class="unit-outfit__cuboid unit-outfit__soldier-body">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        >
          <template v-if="face === 'front'">
            <div class="unit-outfit__armor-center" />
            <div class="unit-outfit__armor-rivet unit-outfit__armor-rivet--left" />
            <div class="unit-outfit__armor-rivet unit-outfit__armor-rivet--right" />
            <div class="unit-outfit__belt" />
          </template>
          <div v-if="face === 'back'" class="unit-outfit__back-detail" />
        </div>
      </div>


      <div class="unit-outfit__cuboid unit-outfit__soldier-arm unit-outfit__soldier-arm--left">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        />
      </div>

      <div class="unit-outfit__cuboid unit-outfit__soldier-arm unit-outfit__soldier-arm--right">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        />
      </div>


      <div class="unit-outfit__cuboid unit-outfit__soldier-leg unit-outfit__soldier-leg--left">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        />
      </div>

      <div class="unit-outfit__cuboid unit-outfit__soldier-leg unit-outfit__soldier-leg--right">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        />
      </div>


      <div
          :key="attackAnimationId"
          class="unit-outfit__sword"
          :class="{ 'unit-outfit__sword--swinging': attackAnimationId > 0 }"
      >
        <div class="unit-outfit__sword-blade" />
        <div class="unit-outfit__sword-guard" />
        <div class="unit-outfit__sword-handle" />
      </div>

      <div class="unit-outfit__shield">
        <div class="unit-outfit__shield-emblem" />
      </div>
    </div>

    <div
        v-else-if="isArcher"
        class="unit-outfit__character unit-outfit__character--archer"
        :style="facingStyle"
    >
      <div class="unit-outfit__cuboid unit-outfit__archer-hood">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        >
          <template v-if="face === 'front'">
            <div class="unit-outfit__archer-face">
              <div class="unit-outfit__archer-eye unit-outfit__archer-eye--left" />
              <div class="unit-outfit__archer-eye unit-outfit__archer-eye--right" />
            </div>
          </template>
          <div v-if="face === 'back'" class="unit-outfit__hood-back" />
        </div>
      </div>


      <div class="unit-outfit__cuboid unit-outfit__archer-body">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        >
          <template v-if="face === 'front'">
            <div class="unit-outfit__archer-belt" />
            <div class="unit-outfit__archer-buckle" />
          </template>
        </div>
      </div>


      <div class="unit-outfit__cuboid unit-outfit__archer-arm unit-outfit__archer-arm--left">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        />
      </div>

      <div class="unit-outfit__cuboid unit-outfit__archer-arm unit-outfit__archer-arm--right">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        />
      </div>


      <div class="unit-outfit__cuboid unit-outfit__archer-leg unit-outfit__archer-leg--left">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        />
      </div>

      <div class="unit-outfit__cuboid unit-outfit__archer-leg unit-outfit__archer-leg--right">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        />
      </div>


      <div class="unit-outfit__quiver">
        <div class="unit-outfit__quiver-arrow" />
        <div class="unit-outfit__quiver-arrow unit-outfit__quiver-arrow--second" />
        <div class="unit-outfit__quiver-arrow unit-outfit__quiver-arrow--third" />
      </div>


      <div class="unit-outfit__bow">
        <div class="unit-outfit__bow-string" />
      </div>


      <div
          v-if="attackAnimationId > 0"
          :key="attackAnimationId"
          class="unit-outfit__arrow unit-outfit__arrow--flying"
      >
        <div class="unit-outfit__arrow-head" />
      </div>
    </div>

    <div
        v-else
        class="unit-outfit__character unit-outfit__character--worker"
        :style="facingStyle"
    >
      <div class="unit-outfit__cuboid unit-outfit__worker-hat">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        >
          <template v-if="face === 'front'">
            <div class="unit-outfit__worker-eye unit-outfit__worker-eye--left" />
            <div class="unit-outfit__worker-eye unit-outfit__worker-eye--right" />
          </template>
        </div>
      </div>

      <div class="unit-outfit__cuboid unit-outfit__worker-body">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        >
          <template v-if="face === 'front'">
            <div class="unit-outfit__worker-belt" />
            <div class="unit-outfit__worker-buckle" />
          </template>
        </div>
      </div>

      <div class="unit-outfit__cuboid unit-outfit__worker-arm unit-outfit__worker-arm--left">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        />
      </div>

      <div class="unit-outfit__cuboid unit-outfit__worker-arm unit-outfit__worker-arm--right">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        />
      </div>

      <div class="unit-outfit__cuboid unit-outfit__worker-leg unit-outfit__worker-leg--left">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        />
      </div>

      <div class="unit-outfit__cuboid unit-outfit__worker-leg unit-outfit__worker-leg--right">
        <div
            v-for="face in faces"
            :key="face"
            :class="`unit-outfit__face unit-outfit__face--${face}`"
        />
      </div>

      <div
          v-if="attackAnimationId > 0"
          :key="attackAnimationId"
          class="unit-outfit__worker-tool unit-outfit__worker-tool--swinging"
      >
        <div class="unit-outfit__worker-tool-head" />
        <div class="unit-outfit__worker-tool-handle" />
      </div>
      <div v-else class="unit-outfit__worker-tool">
        <div class="unit-outfit__worker-tool-head" />
        <div class="unit-outfit__worker-tool-handle" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  groupId: { type: Number, default: 1 },
  direction: { type: Number, default: 2 },
  attackRange: { type: Number, default: 65 },
  attackType: { type: String, default: '' },
  role: { type: String, default: '' },
  worker: { type: Boolean, default: false },
  attackAnimationId: { type: Number, default: 0 },
})

const direction = computed(() =>
    ((props.direction % 8) + 8) % 8
)

const isWorker = computed(() =>
  props.worker || props.role === 'worker' || props.attackType === 'worker',
)

const isArcher = computed(() => {
  if (isWorker.value) return false
  if (props.role) return props.role === 'ranged'
  if (props.attackType) return props.attackType === 'ranged'
  return props.attackRange > 65
})

const isSoldier = computed(() => !isWorker.value && !isArcher.value)

const faces = [
  'front',
  'back',
  'left',
  'right',
  'top',
  'bottom',
]


const facingStyle = computed(() => ({
  '--facing-angle': `${(2 - direction.value) * 45}deg`,
}))
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.unit-outfit {
  &__scene {
    position: absolute;
    @include mixins.center-x;
    bottom: 4px;
    width: 40px;
    height: 48px;
    perspective: 180px;
    perspective-origin: 50% 45%;
    pointer-events: none;
  }

  &__character {
    position: absolute;
    inset: 0;
    transform-style: preserve-3d;
    transform: rotateY(var(--facing-angle));
    transform-origin: 50% 50%;
  }

  &__cuboid {
    position: absolute;
    width: var(--w);
    height: var(--h);
    transform-style: preserve-3d;
  }

  &__face {
    position: absolute;
    left: 50%;
    top: 50%;
    box-sizing: border-box;
    backface-visibility: visible;
  }

  &__face--front {
    width: var(--w);
    height: var(--h);
    transform:
        translate(-50%, -50%)
        translateZ(calc(var(--d) / 2));
    background: var(--front);
  }

  &__face--back {
    width: var(--w);
    height: var(--h);
    transform:
        translate(-50%, -50%)
        rotateY(180deg)
        translateZ(calc(var(--d) / 2));
    background: var(--back);
  }

  &__face--left {
    width: var(--d);
    height: var(--h);
    transform:
        translate(-50%, -50%)
        rotateY(-90deg)
        translateZ(calc(var(--w) / 2));
    background: var(--side);
  }

  &__face--right {
    width: var(--d);
    height: var(--h);
    transform:
        translate(-50%, -50%)
        rotateY(90deg)
        translateZ(calc(var(--w) / 2));
    background: var(--side);
  }

  &__face--top {
    width: var(--w);
    height: var(--d);
    transform:
        translate(-50%, -50%)
        rotateX(90deg)
        translateZ(calc(var(--h) / 2));
    background: var(--top);
  }

  &__face--bottom {
    width: var(--w);
    height: var(--d);
    transform:
        translate(-50%, -50%)
        rotateX(-90deg)
        translateZ(calc(var(--h) / 2));
    background: var(--bottom);
  }

  &__character--soldier {
    --armor: var(--group-color, #{tokens.$color-group-1});
  }

  &__helmet {
    --w: 18px;
    --h: 15px;
    --d: 16px;
    --front: linear-gradient(135deg, #e4d4a3, #a18d61);
    --back: #82704c;
    --side: linear-gradient(90deg, #796747, #b5a078);
    --top: #e6d5a7;
    --bottom: #756344;

    left: 11px;
    top: 3px;
    z-index: 5;
  }

  &__helmet-band {
    position: absolute;
    left: 0;
    right: 0;
    top: 5px;
    height: 3px;
    background: #65563d;
  }

  &__helmet-top {
    position: absolute;
    inset: 1px 3px;
    border-radius: 50% 50% 0 0;
    background: #e6d5a7;
  }

  &__eye {
    position: absolute;
    top: 9px;
    width: 3px;
    height: 3px;
    border-radius: 50%;
    background: #252525;
  }

  &__eye--left {
    left: 4px;
  }

  &__eye--right {
    right: 4px;
  }

  &__face-guard {
    position: absolute;
    left: 4px;
    right: 4px;
    bottom: 0;
    height: 3px;
    background: #a58d5d;
  }

  &__helmet-back-detail {
    position: absolute;
    left: 7px;
    top: 3px;
    width: 4px;
    height: 9px;
    background: #65563d;
  }

  &__soldier-body {
    --w: 22px;
    --h: 22px;
    --d: 15px;
    --front: linear-gradient(
        90deg,
        color-mix(in srgb, var(--armor), black 25%),
        var(--armor),
        color-mix(in srgb, var(--armor), white 15%)
    );
    --back: color-mix(in srgb, var(--armor), black 40%);
    --side: color-mix(in srgb, var(--armor), black 30%);
    --top: color-mix(in srgb, var(--armor), white 20%);
    --bottom: #443c30;

    left: 9px;
    top: 19px;
    z-index: 3;
  }

  &__armor-center {
    position: absolute;
    left: 50%;
    top: 2px;
    bottom: 5px;
    width: 2px;
    transform: translateX(-50%);
    background: rgba(255, 255, 255, .3);
  }

  &__armor-rivet {
    position: absolute;
    top: 4px;
    width: 3px;
    height: 3px;
    border-radius: 50%;
    background: #e9d5a0;
  }

  &__armor-rivet--left {
    left: 3px;
  }

  &__armor-rivet--right {
    right: 3px;
  }

  &__belt {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 4px;
    height: 3px;
    background: #57412d;
    border-top: 1px solid #c2a66d;
  }

  &__back-detail {
    position: absolute;
    left: 50%;
    top: 3px;
    bottom: 3px;
    width: 3px;
    transform: translateX(-50%);
    background: #82704b;
  }

  &__soldier-arm {
    --w: 7px;
    --h: 13px;
    --d: 7px;
    --front: linear-gradient(90deg, #a18c60, #e0cea0);
    --back: #756344;
    --side: #a18c60;
    --top: #e0cea0;
    --bottom: #65543b;

    top: 23px;
    z-index: 2;
  }

  &__soldier-arm--left {
    left: 3px;
  }

  &__soldier-arm--right {
    right: 3px;
  }

  &__soldier-leg {
    --w: 8px;
    --h: 9px;
    --d: 10px;
    --front: #66513a;
    --back: #403326;
    --side: #51402f;
    --top: #806344;
    --bottom: #30271f;

    top: 39px;
    z-index: 2;
  }

  &__soldier-leg--left {
    left: 11px;
  }

  &__soldier-leg--right {
    right: 11px;
  }

  &__sword {
    position: absolute;
    z-index: 6;
    left: 0;
    top: 17px;
    width: 8px;
    height: 23px;
    --sword-rest-angle: -25deg;
    transform-origin: bottom center;
    transform: rotate(var(--sword-rest-angle));
  }

  &__sword-blade {
    position: absolute;
    left: 3px;
    top: 0;
    width: 3px;
    height: 16px;
    background: linear-gradient(90deg, #87939d, white, #87939d);
    clip-path: polygon(0 0, 100% 0, 100% 85%, 50% 100%, 0 85%);
  }

  &__sword-guard {
    position: absolute;
    top: 15px;
    left: 0;
    width: 9px;
    height: 3px;
    border-radius: 2px;
    background: #d9bd7e;
  }

  &__sword-handle {
    position: absolute;
    top: 18px;
    left: 3px;
    width: 3px;
    height: 6px;
    background: #60432c;
  }

  &__sword--swinging {
    animation: sword-swing .3s ease-out;
  }

  &__shield {
    position: absolute;
    z-index: 6;
    right: 0;
    top: 21px;
    width: 12px;
    height: 16px;
    background: #d5b77a;
    border: 1px solid #76603e;
    clip-path: polygon(0 0, 100% 0, 90% 70%, 50% 100%, 10% 70%);
  }

  &__shield-emblem {
    position: absolute;
    inset: 3px;
    background: var(--armor);
    clip-path: polygon(50% 0, 100% 30%, 50% 100%, 0 30%);
  }

  &__character--archer {
    --armor: var(--group-color, #{tokens.$color-group-1});
  }

  &__archer-hood {
    --w: 22px;
    --h: 19px;
    --d: 18px;
    --front: linear-gradient(
        135deg,
        color-mix(in srgb, var(--armor), white 18%),
        color-mix(in srgb, var(--armor), black 35%)
    );
    --back: color-mix(in srgb, var(--armor), black 45%);
    --side: color-mix(in srgb, var(--armor), black 25%);
    --top: color-mix(in srgb, var(--armor), white 25%);
    --bottom: #403326;

    left: 9px;
    top: 3px;
    z-index: 5;
  }

  &__archer-face {
    position: absolute;
    left: 4px;
    right: 4px;
    bottom: 2px;
    height: 11px;
    border-radius: 4px 4px 6px 6px;
    background: #c99c70;
  }

  &__archer-eye {
    position: absolute;
    top: 4px;
    width: 3px;
    height: 2px;
    background: #241d17;
  }

  &__archer-eye--left {
    left: 3px;
  }

  &__archer-eye--right {
    right: 3px;
  }

  &__hood-back {
    position: absolute;
    inset: 3px;
    border: 1px solid rgba(0, 0, 0, .2);
  }

  &__archer-body {
    --w: 22px;
    --h: 21px;
    --d: 15px;
    --front: linear-gradient(90deg, #60452b, #987044, #60452b);
    --back: #533c27;
    --side: #60452b;
    --top: #987044;
    --bottom: #493321;

    left: 9px;
    top: 21px;
    z-index: 3;
  }

  &__archer-belt {
    position: absolute;
    left: -1px;
    right: -1px;
    bottom: 5px;
    height: 3px;
    background: #493321;
  }

  &__archer-buckle {
    position: absolute;
    left: 50%;
    bottom: 4px;
    width: 4px;
    height: 4px;
    transform: translateX(-50%);
    background: #d9b66f;
    border: 1px solid #66502c;
  }

  &__archer-arm {
    --w: 7px;
    --h: 12px;
    --d: 7px;
    --front: #9b7549;
    --back: #59432d;
    --side: #755334;
    --top: #b18b5c;
    --bottom: #493321;

    top: 24px;
    z-index: 2;
  }

  &__archer-arm--left {
    left: 3px;
  }

  &__archer-arm--right {
    right: 3px;
  }

  &__archer-leg {
    --w: 8px;
    --h: 9px;
    --d: 10px;
    --front: #59432d;
    --back: #38291c;
    --side: #493321;
    --top: #79502e;
    --bottom: #30271f;

    top: 39px;
    z-index: 2;
  }

  &__archer-leg--left {
    left: 11px;
  }

  &__archer-leg--right {
    right: 11px;
  }

  &__quiver {
    position: absolute;
    z-index: 2;
    left: 27px;
    top: 14px;
    width: 8px;
    height: 19px;
    transform: rotate(15deg);
    border: 1px solid #38291c;
    border-radius: 3px;
    background: #79502e;
  }

  &__quiver-arrow {
    position: absolute;
    left: 1px;
    top: -5px;
    width: 2px;
    height: 10px;
    background: #d8d0b5;
    transform: rotate(-10deg);
  }

  &__quiver-arrow--second {
    left: 3px;
    transform: rotate(5deg);
  }

  &__quiver-arrow--third {
    left: 5px;
    transform: rotate(15deg);
  }

  &__bow {
    position: absolute;
    z-index: 6;
    left: 0;
    top: 17px;
    width: 13px;
    height: 25px;
    border: 3px solid #744322;
    border-left: none;
    border-radius: 0 100% 100% 0;
    transform: rotate(-5deg);
  }

  &__bow-string {
    position: absolute;
    right: 0;
    top: -2px;
    width: 1px;
    height: 23px;
    background: #e4d6b6;
    transform: rotate(-5deg);
  }

  &__arrow {
    position: absolute;
    z-index: 7;
    left: 8px;
    top: 25px;
    width: 19px;
    height: 2px;
    background: #ded1ad;
    transform: rotate(-35deg);
  }

  &__arrow-head {
    position: absolute;
    right: -4px;
    top: -2px;
    width: 0;
    height: 0;
    border-top: 3px solid transparent;
    border-bottom: 3px solid transparent;
    border-left: 5px solid #aaaeb4;
  }

  &__arrow--flying {
    animation: arrow-fly .4s ease-out forwards;
  }

  &__character--worker {
    --armor: var(--group-color, #{tokens.$color-group-1});
  }

  &__worker-hat {
    --w: 18px;
    --h: 8px;
    --d: 16px;
    --front: linear-gradient(135deg, #d8b25c, #8a6a2e);
    --back: #7a5d2a;
    --side: #a9833d;
    --top: #e6c777;
    --bottom: #6b5125;

    left: 11px;
    top: 5px;
    z-index: 5;
  }

  &__worker-eye {
    position: absolute;
    top: 4px;
    width: 3px;
    height: 2px;
    background: #241d17;
  }

  &__worker-eye--left {
    left: 4px;
  }

  &__worker-eye--right {
    right: 4px;
  }

  &__worker-body {
    --w: 22px;
    --h: 20px;
    --d: 15px;
    --front: linear-gradient(
        90deg,
        color-mix(in srgb, var(--armor), black 35%),
        color-mix(in srgb, var(--armor), white 10%),
        color-mix(in srgb, var(--armor), black 25%)
    );
    --back: color-mix(in srgb, var(--armor), black 48%);
    --side: color-mix(in srgb, var(--armor), black 38%);
    --top: color-mix(in srgb, var(--armor), white 18%);
    --bottom: #443c30;

    left: 9px;
    top: 19px;
    z-index: 3;
  }

  &__worker-belt {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 5px;
    height: 3px;
    background: #493321;
  }

  &__worker-buckle {
    position: absolute;
    left: 50%;
    bottom: 4px;
    width: 4px;
    height: 4px;
    transform: translateX(-50%);
    background: #d9b66f;
    border: 1px solid #66502c;
  }

  &__worker-arm {
    --w: 7px;
    --h: 12px;
    --d: 7px;
    --front: color-mix(in srgb, var(--armor), white 15%);
    --back: color-mix(in srgb, var(--armor), black 45%);
    --side: color-mix(in srgb, var(--armor), black 25%);
    --top: color-mix(in srgb, var(--armor), white 25%);
    --bottom: #493321;

    top: 23px;
    z-index: 2;
  }

  &__worker-arm--left {
    left: 3px;
  }

  &__worker-arm--right {
    right: 3px;
  }

  &__worker-leg {
    --w: 8px;
    --h: 9px;
    --d: 10px;
    --front: #59432d;
    --back: #38291c;
    --side: #493321;
    --top: #79502e;
    --bottom: #30271f;

    top: 39px;
    z-index: 2;
  }

  &__worker-leg--left {
    left: 11px;
  }

  &__worker-leg--right {
    right: 11px;
  }

  &__worker-tool {
    position: absolute;
    z-index: 6;
    left: 27px;
    top: 18px;
    width: 8px;
    height: 24px;
    transform-origin: bottom center;
    transform: rotate(18deg);
  }

  &__worker-tool--swinging {
    animation: worker-tool-swing .3s ease-out;
  }

  &__worker-tool-handle {
    position: absolute;
    left: 3px;
    top: 0;
    width: 3px;
    height: 20px;
    background: #7a5a35;
  }

  &__worker-tool-head {
    position: absolute;
    left: 0;
    top: 0;
    width: 10px;
    height: 4px;
    border-radius: 2px;
    background: #9aa0a6;
  }
}

@keyframes sword-swing {
  0% {
    transform: rotate(var(--sword-rest-angle));
  }
  45% {
    transform: rotate(calc(var(--sword-rest-angle) + 90deg));
  }
  100% {
    transform: rotate(var(--sword-rest-angle));
  }
}

@keyframes arrow-fly {
  0% {
    opacity: 1;
    transform: translate(0, 0) rotate(-35deg);
  }
  100% {
    opacity: 0;
    transform: translate(35px, -20px) rotate(-35deg);
  }
}

@keyframes worker-tool-swing {
  0% {
    transform: rotate(18deg);
  }
  45% {
    transform: rotate(-55deg);
  }
  100% {
    transform: rotate(18deg);
  }
}
</style>