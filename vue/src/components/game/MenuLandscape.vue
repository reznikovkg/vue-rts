<template>
  <svg
    class="landscape"
    viewBox="0 0 1600 900"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stop-color="#08182b" />
        <stop offset=".37" stop-color="#254864" />
        <stop offset=".65" stop-color="#a1b7b7" />
        <stop offset="1" stop-color="#2f5465" />
      </linearGradient>
      <radialGradient id="moonlight">
        <stop stop-color="#ffedc5" stop-opacity=".85" />
        <stop offset=".32" stop-color="#c5e7ee" stop-opacity=".44" />
        <stop offset="1" stop-color="#8ec0dc" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="river" x2=".15" y2="1">
        <stop stop-color="#c3d6c9" />
        <stop offset=".3" stop-color="#648392" />
        <stop offset="1" stop-color="#1b364c" />
      </linearGradient>
      <linearGradient id="cliff" x2=".9" y2=".21">
        <stop stop-color="#314b60" />
        <stop offset=".48" stop-color="#172b40" />
        <stop offset="1" stop-color="#091727" />
      </linearGradient>
      <linearGradient id="shade">
        <stop stop-color="#050f1b" stop-opacity=".98" />
        <stop offset=".31" stop-color="#071322" stop-opacity=".88" />
        <stop offset=".6" stop-color="#051827" stop-opacity="0" />
      </linearGradient>
      <linearGradient id="valley" x2="0" y2="1">
        <stop stop-color="#17354d" />
        <stop offset="1" stop-color="#547485" />
      </linearGradient>
      <linearGradient id="banner" x2="0" y2="1">
        <stop stop-color="#fa9a63" />
        <stop offset=".18" stop-color="#d95540" />
        <stop offset="1" stop-color="#7c2431" />
      </linearGradient>
      <path id="pine" d="M0 0l-4 -1 1 -21 -16 3 8 -7 -17 2 15 -14 -9 2 13 -15 -10 3
        12 -18 -8 3 10 -16 -6 2 8 -17 -4 1 7 -27 6 25 -3 -1 9 20 -6 -3
        10 18 -8 -4 12 19 -11 -4 15 18 -10 -4 14 16 -14 -4 7 8 -17 -5 1 22Z" />
      <g id="flag">
        <path d="M0 4V-60" stroke="#1b2634" stroke-width="2.5" />
        <circle cy="-60" r="3" fill="#ffd28a" />
        <path d="M1 -55C28 -64 34 -43 73 -53L51 -37 70 -29C32 -18 23 -43 1 -31Z" fill="url(#banner)" />
        <path d="M1 -54Q13 -59 31 -52L16 -53 20 -34 13 -40 8 -34 9 -52Z" fill="#ffb05f" opacity=".7" />
      </g>
      <g id="tower">
        <path d="M-25 0V-97H25V0Z" fill="#17283c" />
        <path d="M-25 0V-97H-4V0Z" fill="#435971" />
        <path d="M-25 0V-97H-20V0Z" fill="#8496a0" />
        <path d="M-29 -104H29L25 -90H-25Z" fill="#0f1f30" />
        <path d="M-34 -103L-20 -122 0 -190 20 -122 34 -103Z" fill="#102037" />
        <path d="M-34 -103L-20 -122 0 -190 -9 -118 -5 -103Z" fill="#324762" />
        <path d="M-34 -103L-20 -122 0 -190 -17 -120Z" fill="#bcaf99" />
        <path d="M-17 -72V-80L-15 -84 -13 -80V-72Z M5 -67V-77L8 -81 11 -77V-67Z M14 -67V-76L16 -79 18 -76V-67Z
          M-17 -35V-44L-15 -48 -13 -44V-35Z" fill="#ffcb7d" />
        <path d="M-25 -60H25M-25 -57H25" stroke="#101e30" stroke-width="2" />
      </g>
      <g id="wall">
        <path d="M0 0V-75h10v8h10v-8h10v8h10v-8h10v8h10v-8h10v8h10v-8h10v8h10v-8h10V0Z" fill="#182739" />
        <path d="M0 -63H110V-60H0Z" fill="#42516a" />
        <path d="M17 -35v-12h4v12z M40 -35v-12h4v12z M85 -35v-12h4v12z" fill="#e99752" />
        <path d="M53 -56H74V-15L63 -24 53 -15Z" fill="#a53833" />
        <path d="M56 -52H71L64 -42Z" fill="#e2aa60" />
      </g>
    </defs>

    <path d="M0 0H1600V900H0Z" fill="url(#sky)" />
    <circle v-for="star in stars" :key="star.cx" v-bind="star" fill="#f3f5e1" />
    <circle cx="1020" cy="275" r="392" fill="url(#moonlight)" />
    <circle cx="1020" cy="275" r="98" fill="#fcf1d2" />
    <g fill="#e6d9bb" opacity=".35">
      <path d="M940 240l45 -14 18 -37 27 -3 -16 27 9 21 -34 9 -16 17 -16 -3Z" />
      <path d="M1065 214l24 35 -7 33 -34 5 -11 -26 22 -21Z" />
      <circle cx="1033" cy="315" r="16" />
      <circle cx="998" cy="302" r="7" />
    </g>
    <g fill="#cee2df" opacity=".28">
      <path d="M630 357L889 331 929 336 992 321 1110 323 1284 339 974 341Z" />
      <path d="M830 297L1017 282 981 292 1148 296 1250 286 1362 300 1235 309Z" />
      <path d="M1037 212L1292 188 1421 208 1328 211 1280 203 1167 220Z" />
    </g>
    <path d="M0 513L607 269 679 352 711 326 817 450 863 403 913 455 965 387 997 406
      1061 347 1176 422 1340 419 1490 307 1600 394V670H0Z" fill="#536f81" />
    <path d="M679 352L711 326 817 450 720 358 724 379 710 354Z M913 455L965 387 997 406 965 404
      966 426 951 412Z M997 406L1061 347 1123 387 1061 365 1069 389 1044 376Z" fill="#a9bfc2" />
    <path d="M0 367L543 242 766 465 835 449 904 499 966 510 1046 440 1140 489 1382 372
      1600 241V636H0Z" fill="url(#valley)" />
    <g fill="#233e52">
      <use v-for="tree in ridge" :key="tree" href="#pine" :transform="tree" />
      <path d="M0 465L680 454 925 583 1087 537 1600 392V670H0Z" />
    </g>
    <path d="M0 658L804 600 1119 599 1590 652 1600 900H0Z" fill="url(#river)" />
    <path d="M839 616L986 613 1010 617 1102 619 915 621 976 625 876 629 953 632
      830 636 1018 641 948 646 998 650 810 658 961 662 877 668 1051 669 901 676
      843 689 720 691 868 681 800 673 744 670 846 664 722 662 840 644 774 639Z" fill="#d2dccb" opacity=".47" />
    <path d="M535 761L924 738 687 764 921 760 723 777 849 776 1043 751 902 778 1139 762
      943 792 801 796 907 786 687 793Z" fill="#8faeb8" opacity=".32" />
    <path d="M0 384L508 403 611 483 688 542 783 576 892 599 788 611 610 631 789 651
      554 678 423 700 795 695 971 711 711 727 427 790 0 900Z" fill="#122d42" />

    <g>
      <use href="#tower" transform="translate(1110 461) scale(.8)" />
      <use href="#tower" transform="translate(1270 434) scale(.94)" />
      <path d="M1130 454V317H1260V454Z" fill="#233449" />
      <path d="M1120 318L1150 259H1230L1269 318Z" fill="#101f33" />
      <use href="#tower" transform="translate(1191 372) scale(1.16)" />
      <use href="#flag" transform="translate(1191 154)" />
      <use href="#tower" transform="translate(1141 433) scale(.91)" />
      <use href="#tower" transform="translate(1243 439) scale(1.04)" />
      <use href="#flag" transform="translate(1243 243) scale(.72)" />
      <use href="#wall" transform="translate(1141 450) scale(1.12)" />
      <use href="#wall" transform="translate(1240 471) scale(.95)" />
      <use href="#wall" transform="translate(1043 492) scale(1.2)" />
      <use href="#tower" transform="translate(1063 490) scale(.72)" />
      <use href="#tower" transform="translate(1317 470) scale(.85)" />
      <use href="#tower" transform="translate(1163 465) scale(.67)" />
      <use href="#tower" transform="translate(1220 465) scale(.67)" />
      <path d="M1176 457V434Q1191 396 1206 434V457Z" fill="#ffba65" />
      <path d="M1180 458V435Q1191 406 1202 435V458Z" fill="#703133" />
      <path d="M1187 458V438L1191 425 1195 438V458Z" fill="#ffe1a3" />
    </g>
    <path fill="url(#cliff)" d="M899 602L958 562 971 520 1035 472 1090 467 1156 445 1208 448
      1258 419 1380 452 1600 324V786L1287 724 1135 683 893 657 1100 637 1068 614Z" />
    <path fill="#486077" d="M899 602L958 562 971 520 1035 472 1090 467 1034 486 999 538 974 545 978 569Z
      M1080 470L1156 445 1137 460 1100 466 1080 512 1084 492 1062 500 1054 557 1026 586 1035 509Z" />
    <path fill="#102034" d="M926 604L1033 575 1019 592 1083 579 1104 521 1134 489 1119 544
      1144 530 1213 473 1188 545 1256 456 1250 588 1376 566 1500 686 1233 670 953 656 1096 633 1066 614Z" />
    <path fill="#ad9a79" d="M1176 446L1206 446 1129 479 1176 491 1145 503 1162 492 1106 483Z" />
    <g fill="#0b1c2b">
      <use v-for="tree in bank" :key="tree" href="#pine" :transform="tree" />
      <path d="M1600 381L1391 493 1305 588 1160 659 1057 683 1347 709 1200 749 1600 773Z" />
    </g>
    <g fill="#061220">
      <use v-for="tree in foreground" :key="tree" href="#pine" :transform="tree" />
      <path d="M0 599L443 641 701 802 913 882 1087 831 1287 774 1600 581V900H0Z" />
    </g>
    <path d="M0 0H1600V900H0Z" fill="url(#shade)" />
    <path d="M831 237q9 -5 19 3 5 -13 21 -15 -13 5 -20 23 -9 -10 -20 -11
      M876 259q10 -4 17 2 7 -10 18 -9 -10 2 -17 15 -8 -7 -18 -8
      M796 274q6 -3 13 0 5 -8 12 -7 -6 2 -11 12 -8 -5 -14 -5" fill="#192d3d" />
  </svg>
</template>

<script setup>
const noise = i => Math.abs(Math.sin(i * 42.137) * 517.73) % 1;
const stars = Array.from({ length: 112 }, (_, i) => ({
  cx: 500 + i * 10,
  cy: noise(i) * 379,
  r: 0.4 + noise(i + 4) * 1.1,
  opacity: 0.22 + noise(i + 3) * 0.64
}));
const forest = (count, start, step, height, size) => Array.from({ length: count }, (_, i) => {
  const x = start + step * (i + noise(i) * .75);
  const scale = size * (.35 + noise(i + 7) * .75);
  return `translate(${x} ${height(x)}) scale(${scale})`;
});

const ridge = forest(85, 595, 6, x => 592 - Math.abs(925 - x) * (x < 925 ? .52 : .28), .35);
const bank = forest(49, 1126, 10, x => 725 - (x - 1126) * .55, .91);
const foreground = [
  ...forest(27, 375, 18, x => 635 + (x - 375) * .63, 1.3),
  ...forest(33, 995, 21, x => 940 - (x - 995) * .52, 2.4),
  'translate(1517 685) scale(4.5)',
  'translate(1590 709) scale(5.5)'
];
</script>

<style scoped>
.landscape {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
