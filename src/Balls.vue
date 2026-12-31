<script setup lang="ts">
import type { PickSet } from './engine'
import { pad } from './model'
defineProps<{ pick: PickSet; small?: boolean; draw?: PickSet }>()
</script>
<template>
  <span class="balls" :class="{ small }">
    <span v-for="n in pick.red" :key="n" class="ball" :class="{ miss: draw && !draw.red.includes(n) }">{{
      pad(n)
    }}</span>
    <span class="ball-plus">+</span>
    <span
      v-for="n in pick.blue"
      :key="'b' + n"
      class="ball blue"
      :class="{ miss: draw && !draw.blue.includes(n) }"
      >{{ pad(n) }}</span
    >
  </span>
</template>
