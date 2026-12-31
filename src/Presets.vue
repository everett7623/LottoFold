<script setup lang="ts">
import { ref } from 'vue'
import { ArrowDownToLine, Copy, Dices, RefreshCw, Sparkles, Star } from 'lucide-vue-next'
import { type PickSet, randomPool, stats } from './engine'
import { line } from './model'
import Balls from './Balls.vue'
import PickArt from './PickArt.vue'
defineProps<{ starred: string[] }>()
defineEmits<{ apply: [p: PickSet]; copy: [text: string]; save: [name: string, rows: PickSet[]] }>()
const presets = ref<PickSet[]>([{ red: [3, 7, 12, 16, 21, 26, 32], blue: [9] }, randomPool(7, 1)])
const names = ['均衡精选', '随机组合']
</script>
<template>
  <section class="presets" aria-label="双色球示例组合">
    <article v-for="(p, i) in presets" :key="i" class="preset" :class="{ cool: i === 1 }">
      <PickArt :random="i === 1" />
      <div class="preset-top">
        <component :is="i === 0 ? Sparkles : Dices" :size="19" class="preset-icon" />
        <h2>{{ names[i] }}</h2>
        <span class="kind">7+1 复式</span>
        <button v-if="i === 1" class="icon-text next-pick" @click="presets[1] = randomPool(7, 1)">
          <RefreshCw />换一注
        </button>
      </div>
      <Balls :pick="p" />
      <div class="preset-end">
        <b>7 注 · 14 元</b><i />和值 {{ stats(p.red).sum }}<i />奇偶 {{ stats(p.red).odd }}:{{
          7 - stats(p.red).odd
        }}
        <div class="preset-actions">
          <button
            class="icon-btn"
            :aria-label="'收藏' + names[i]"
            title="收藏"
            :class="{ marked: starred.includes(line(p)) }"
            @click="$emit('save', names[i], [p])"
          >
            <Star />
          </button>
          <button
            class="icon-btn"
            :aria-label="'复制' + names[i]"
            title="复制"
            @click="$emit('copy', line(p))"
          >
            <Copy />
          </button>
          <button class="use-pick" @click="$emit('apply', p)"><ArrowDownToLine />填入</button>
        </div>
      </div>
    </article>
  </section>
</template>
