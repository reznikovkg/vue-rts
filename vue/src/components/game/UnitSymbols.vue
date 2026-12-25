<template>
  <defs>

    <g id="unit-worker">
      <path fill="#604337" d="M-9-13H6L9-1H1L-2-8L-4-1H-12Z" />
      <path fill="currentColor" d="M-11-9L-10-20Q-9-26-2-26Q6-26 8-20L9-10Z" />
      <path fill="#9d5931" d="M-6-23H-3V-17H3V-23H5L7-8H-7Z" />
      <path fill="#edb980" d="M-8-30H6L7-25L3-21H-4Z" />
      <path fill="#e2aa4c" d="M-14-28L-9-31L-6-37H3L7-31L12-28Z" />
      <path fill="#ffe38b" stroke="none" d="M-6-36H2L-3-32H-8Z" />
      <path stroke="#473121" stroke-width="2.8" d="M4-5L15-28" />
      <path fill="#bdd5e0" d="M9-28L12-33L21-29L19-21Z" />
      <path stroke="#fff9db" d="M20-28L18-23" />
      <path fill="currentColor" d="M-9-21Q-16-16-9-12L8-13L9-18L-4-17" />
      <circle cx="9" cy="-16" r="3" fill="#edb980" />
      <path d="M3-26V-25" stroke-width="2.3" />
    </g>

    <g id="unit-archer">
      <path fill="#54392e" d="M-10-15L-17-28L-11-31L-4-16Z" />
      <path stroke="#f8dfa1" d="M-15-28L-18-32M-12-30L-14-34" />
      <path fill="#443846" d="M-8-13H3L8-1H1L-3-7L-7-1H-14Z" />
      <path fill="currentColor" d="M-17-7L-10-21L-4-28L3-24L5-10L-6-9Z" />
      <path fill="#131b2b" stroke="none" opacity=".42" d="M-14-10L-6-20L-5-11Z" />
      <path fill="currentColor" d="M-14-23Q-12-35-16-39Q0-40 6-29L3-23Z" />
      <path fill="#282333" d="M-7-23Q-7-33 1-32L5-28L3-23Z" />
      <path stroke="#ffe59e" d="M-3-28L-2-27M2-27V-28" />
      <path fill="none" stroke="#f7e9c4" stroke-width="1" d="M10-34L-4-20L10-5" />
      <path fill="none" stroke-width="4" d="M10-34Q24-20 10-5" />
      <path fill="none" stroke="#fbc663" stroke-width="2" d="M10-34Q24-20 10-5" />
      <path fill="currentColor" d="M-6-22H14V-17H-3L-8-19Z" />
      <path stroke="white" d="M-6-21H20" />
      <path fill="#ffefc0" stroke-width="1" d="M18-24L24-21L18-18Z" />
    </g>

    <g id="unit-slow">
      <path fill="#3c465d" d="M-9-11Q-19-9-22-25L-16-21L-17-25L-7-17Z" />
      <path fill="#31394c" d="M-11-14L-5-13L-4-2H-9ZM1-14H8L15-3H9Z" />
      <path fill="#677388" d="M-16-1L-13-8Q-19-18-7-21L4-24L12-17L8-10L6-4L9-1H2L0-10H-6L-10-6L-9-1Z" />
      <path fill="currentColor" d="M-14-19L3-24L9-17L3-9L-6-11L-11-9L-10-15Z" />
      <path fill="#131d32" stroke="none" opacity=".35" d="M-5-13L-2-22L3-12Z" />
      <path fill="#505c74" d="M0-15L3-24L0-32L8-28L13-33L14-24L21-19L18-14L11-14L6-10L7-16Z" />
      <path fill="#b7c8ce" stroke="none" d="M10-21L17-17L19-18L17-15L11-15L8-13Z" />
      <path fill="#18202c" d="M17-20L22-20L20-17Z" />
      <path stroke="#ffda60" stroke-width="2.3" d="M9-24L12-23" />
      <path fill="#f3cf77" d="M-4-19L-1-16L-4-13L-7-16Z" />
    </g>

    <g id="unit-fast">
      <path fill="#282039" d="M-3-22L-18-33L-16-23L-22-10Q-15-15-14-7L-4-10L10-7Q13-15 19-11L14-25L14-32Z" />
      <path fill="currentColor" d="M-7-21L3-24L14-2L3-5L0-1L-5-5L-17-2Z" />
      <path fill="#241b35" d="M-3-19L1-20L6-5L1-2L-6-5Z" />
      <path fill="currentColor" d="M-6-19L-14-36L-2-29L12-36L8-20L-1-17Z" />
      <path fill="#e9e3f2" d="M-8-32L-6-38L5-37L8-31L6-25L1-22L-5-25Z" />
      <path fill="#20182f" d="M-8-27L-11-37L-2-41L8-38L9-32L5-34L1-30L-3-34Z" />
      <path stroke="#a62550" stroke-width="2" d="M-2-29L0-28M5-28L6-29" />
      <path fill="#ffe498" d="M-4-19L0-22L4-19L0-15Z" />
      <path fill="#fff" opacity=".28" stroke="none" d="M-7-17L-6-11L-14-4Z" />
    </g>

    <g id="unit-swimmer">
      <path fill="none" stroke="#a5ddeb" stroke-width="2" d="M-18-1Q-11 3-5 0T8 0T19-1" />
      <path fill="#955f38" d="M-15-8L-20-19L-13-24L-7-17L-7-10Z" />
      <path stroke="#edd699" d="M-18-17L-12-21M-16-13L-9-17M-16-21L-10-14" />
      <path fill="currentColor" d="M-12-6Q-10-22-6-22L2-22L9-6Z" />
      <path fill="#ebb184" d="M-9-27L3-29L5-23L1-19L-5-20Z" />
      <path fill="currentColor" d="M-12-24Q-12-34-4-35Q4-36 6-27L-7-26L-8-22Z" />
      <path fill="#5a3931" d="M-6-23L0-21L5-22L2-17L-5-19Z" />
      <path stroke="#ffd679" stroke-width="2" d="M6-4L15-33" />
      <path fill="none" stroke="#d4f1fb" stroke-width="2.2" d="M11-34Q8-24 19-31M14-29L16-36" />
      <path fill="currentColor" d="M-5-17L10-16L9-11L-7-12Z" />
      <path fill="#6a4330" d="M-17-10Q-4-6 17-11L10-2H-10Z" />
      <path stroke="currentColor" stroke-width="2.5" d="M-12-7H12" />
    </g>

    <g id="unit-boat">
      <path fill="currentColor" d="M-20 0Q-4-18 20 0Q-4 18-20 0Z" />
      <path fill="#623a27" d="M-13 0Q0-8 13 0Q0 8-13 0Z" />
      <path stroke="#f9d793" stroke-width="2.6" d="M-7-11L7 11M-7 11L7-11" />
      <path stroke="#7e4c2b" stroke-width="4" d="M5-9L8-13M5 9L8 13" />
    </g>
    <g id="unit-ship">
      <path fill="currentColor" d="M-18-8L-5-11Q11-11 20 0Q11 11-5 11L-18 8Z" />
      <path fill="#ad6941" d="M-14-5Q3-10 15 0Q3 10-14 5Z" />
      <path stroke="#70412a" d="M-9-5V5M-4-6V6M5-5V5" />
      <path fill="#ffdd92" d="M13 0L16-3L20 0L16 3Z" />
    </g>
    <g id="unit-largeShip">
      <path fill="currentColor" d="M-17-10H12L18-6V6L12 10H-17Z" />
      <path fill="#835237" d="M-15-7H12L15-4V4L12 7H-15Z" />
      <path fill="#d79650" stroke-width="1" d="M-4-6H3V6H-4ZM4-6H11V6H4Z" />
      <path fill="none" stroke="#794527" stroke-width="1" d="M-4-6L3 6M3-6L-4 6M4-6L11 6M11-6L4 6" />
      <path fill="currentColor" stroke-width="1" d="M-15-6H-6V6H-15Z" />
      <path stroke="#ffdda2" d="M-12-5V5" />
      <path stroke="#28222c" stroke-width="3" d="M-13-10H-9M-13 10H-9M6-10H10M6 10H10" />
    </g>

    <g id="rig-ship">
      <path stroke="#553928" stroke-width="2.5" d="M0 0V-30" />
      <path fill="currentColor" d="M-1-26Q-11-18-14-5L0-4Z" />
      <path fill="currentColor" d="M1-24Q13-18 14-7L1-5Z" />
      <path fill="#fff5ce" stroke="none" d="M2-20L10-10L2-9ZM-3-18L-5-8L-9-8Z" />
      <path fill="currentColor" stroke-width="1" d="M0-31L10-28L0-25Z" />
    </g>
    <g id="rig-largeShip">
      <path stroke="#322a28" stroke-width="1.5" d="M0 0V-18" />
      <path fill="currentColor" stroke-width="1" d="M0-19H11L8-15L11-11H0Z" />
      <path stroke="#fff1cd" stroke-width="1" d="M3-17V-13" />
    </g>
  </defs>
</template>
