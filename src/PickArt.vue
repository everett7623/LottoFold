<script setup lang="ts">
defineProps<{ random: boolean }>()
</script>
<template>
  <svg v-if="!random" aria-hidden="true" class="pick-art" viewBox="0 0 210 154" fill="none">
    <defs>
      <radialGradient id="peach" cx=".3" cy=".2" r=".85">
        <stop stop-color="#fffbeb" />
        <stop offset=".4" stop-color="#ffd8b9" />
        <stop offset=".8" stop-color="#efa27b" />
        <stop offset="1" stop-color="#f8ccb8" />
      </radialGradient>
      <radialGradient id="cherry" cx=".29" cy=".16" r=".9">
        <stop stop-color="#fff9f2" />
        <stop offset=".31" stop-color="#ffb3a2" />
        <stop offset=".72" stop-color="#f06769" />
        <stop offset=".93" stop-color="#e75160" />
        <stop offset="1" stop-color="#ff9491" />
      </radialGradient>
      <linearGradient id="ribbon" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#fff1e4" />
        <stop offset=".6" stop-color="#ff9b8c" />
        <stop offset="1" stop-color="#ffcdb7" />
      </linearGradient>
    </defs>
    <g opacity=".74">
      <path d="M20 164C63 94 185 135 227 7" stroke="#ffa99a" stroke-width="1.5" opacity=".65" />
      <path d="M40 145C113 130 135 150 211 56" stroke="#ffd2b6" stroke-width="18" opacity=".45" />
      <circle cx="184" cy="111" r="28" fill="url(#peach)" />
      <circle cx="61" cy="45" r="9" fill="url(#peach)" />
      <g transform="rotate(16 122 86)">
        <circle cx="122" cy="86" r="52" fill="url(#cherry)" />
        <ellipse cx="128" cy="80" rx="31" ry="32" fill="#fff3ed" />
        <path d="M114 64H142V70L127 99H117L132 72H114Z" fill="#ef7c76" />
        <path
          d="M83 69C91 48 108 42 118 42"
          stroke="white"
          stroke-width="4"
          stroke-linecap="round"
          opacity=".6"
        />
      </g>
      <path d="M51 94C-4 169 225 87 188 52" stroke="url(#ribbon)" stroke-width="6" stroke-linecap="round" />
      <path d="M49 94C-9 168 228 84 188 51" stroke="#fffaf2" stroke-width="1.8" />
      <path
        d="m85 8 3 10 10 3-10 3-3 10-3-10-10-3 10-3zM42 70l1.5 6.5L50 78l-6.5 2L42 86l-2-6-6-2 6-1.5z"
        fill="#ffb056"
      />
    </g>
  </svg>
  <svg v-else aria-hidden="true" class="pick-art" viewBox="0 0 210 154" fill="none">
    <defs>
      <linearGradient id="dieTop" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="white" />
        <stop offset="1" stop-color="#c3d7ff" />
      </linearGradient>
      <linearGradient id="dieLeft" x1="0" y1="0" x2=".8" y2="1">
        <stop stop-color="#c0d5ff" />
        <stop offset="1" stop-color="#769bee" />
      </linearGradient>
      <linearGradient id="dieRight" x1="0" y1="0" x2=".75" y2="1">
        <stop stop-color="#739aee" />
        <stop offset="1" stop-color="#4c74ce" />
      </linearGradient>
      <radialGradient id="sky" cx=".3" cy=".2" r=".85">
        <stop stop-color="#fff" />
        <stop offset=".45" stop-color="#bfd5ff" />
        <stop offset="1" stop-color="#7ba2ee" />
      </radialGradient>
    </defs>
    <g opacity=".72">
      <path d="M31 158C99 121 156 157 215 49" stroke="#bfd5ff" stroke-width="18" opacity=".5" />
      <path d="M42 130C112 119 165 127 220 23" stroke="#bfd5ff" stroke-width="2" />
      <circle cx="178" cy="112" r="22" fill="url(#sky)" />
      <circle cx="63" cy="37" r="9" fill="url(#sky)" />
      <g transform="rotate(15 117 77)">
        <path
          d="M118 27Q124 25 131 29L166 48Q172 51 172 60V99Q172 107 165 111L127 134Q121 137 114 133L77 112Q70 108 70 100V59Q70 51 77 47Z"
          fill="url(#dieLeft)"
        />
        <path
          d="M119 81L72 52Q74 48 80 45L118 27Q124 25 131 29L166 48Q170 50 171 54L126 81Q122 83 119 81Z"
          fill="url(#dieTop)"
        />
        <path
          d="M123 82L171 53Q172 55 172 62V99Q172 107 165 111L127 134Q124 136 121 135Z"
          fill="url(#dieRight)"
        />
        <path
          d="M73 53L122 81L170 54M122 81V134"
          stroke="white"
          stroke-width="2"
          stroke-linejoin="round"
          opacity=".68"
        />
        <g fill="#6b91e0">
          <ellipse cx="101" cy="52" rx="7.5" ry="4.5" />
          <ellipse cx="123" cy="41" rx="7.5" ry="4.5" />
          <ellipse cx="144" cy="53" rx="7.5" ry="4.5" />
          <ellipse cx="122" cy="64" rx="7.5" ry="4.5" />
        </g>
        <g fill="white">
          <ellipse cx="95" cy="93" rx="9" ry="11" transform="rotate(-27 95 93)" />
          <ellipse cx="159" cy="74" rx="5" ry="7" transform="rotate(27 159 74)" />
          <ellipse cx="147" cy="93" rx="5" ry="7" transform="rotate(27 147 93)" />
          <ellipse cx="135" cy="111" rx="5" ry="7" transform="rotate(27 135 111)" />
        </g>
      </g>
      <path d="m168 22 3 9 9 3-9 3-3 9-3-9-9-3 9-3zM50 72l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" fill="#8faaf6" />
    </g>
  </svg>
</template>
