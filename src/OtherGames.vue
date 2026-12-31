<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ClipboardList, Copy, Eraser, Grid2x2, Shuffle } from 'lucide-vue-next'
import { combinations, randomZones, type Zone } from './gameMath.ts'
import { format, pad } from './model.ts'
import './assets/styles/other-games.css'

const props = defineProps<{ game: string }>()
const emit = defineEmits<{ copy: [text: string] }>()
const matchCount = ref(3)
const kenoCount = ref(10)
const amount = ref(15)
const selected = ref<string[][]>([])
const rows = ref<string[]>([])
const isFootball = computed(() => props.game === '竞彩足球' || props.game === '竞彩足球/篮球')
const isBasketball = computed(() => props.game === '竞彩篮球')
const basketballPick = ref(false)
const basketball = computed(() => isBasketball.value || (props.game === '竞彩足球/篮球' && basketballPick.value))
const isMixed = computed(() => isFootball.value || isBasketball.value || props.game.startsWith('竞彩'))
const isSport = computed(() => isMixed.value || props.game === '传统足彩14场')
const isDigits = computed(() => ['福彩3D', '排列3', '排列5'].includes(props.game))
const numbers = (n: number) => Array.from({ length: n }, (_, i) => pad(i + 1))

const zones = computed<Zone[]>(() => {
  if (props.game === '大乐透')
    return [
      { label: '前区', options: numbers(35), need: 5 },
      { label: '后区', options: numbers(12), need: 2 },
    ]
  if (props.game === '快乐8') return [{ label: '号码区', options: numbers(80), need: kenoCount.value }]
  if (isDigits.value) {
    const labels = ['万位', '千位', '百位', '十位', '个位'].slice(props.game === '排列5' ? 0 : 2)
    return labels.map((label) => ({ label, options: [...'0123456789'], need: 1 }))
  }
  const options = isMixed.value && basketball.value ? ['主胜', '主负'] : ['胜', '平', '负']
  return Array.from({ length: isMixed.value ? matchCount.value : 14 }, (_, i) => ({
    label: '第 ' + (i + 1) + ' 场',
    options,
    need: 1,
  }))
})
const rule = computed(() => {
  if (isSport.value) return '按主队视角手动录入每场结果，按全串计算组合数。仅做本地试算。'
  if (isDigits.value) return '每位至少选 1 个数字，按位生成直选组合。不同位置可重复。'
  if (props.game === '大乐透') return '每注从前区选 5 个号码、后区选 2 个号码，区内不重复。'
  return '从 01 至 80 中选号，每注取 ' + kenoCount.value + ' 个不同的号码。'
})

function clear() {
  selected.value = zones.value.map(() => [])
}
function randomize() {
  selected.value = randomZones(zones.value)
}
function toggle(i: number, option: string) {
  const pool = selected.value[i]
  selected.value[i] = pool.includes(option) ? pool.filter((v) => v !== option) : [...pool, option]
}
watch(
  [() => props.game, basketball],
  () => {
    if (isSport.value) clear()
    else randomize()
  },
  { immediate: true },
)
watch(matchCount, () => {
  selected.value = zones.value.map((_, i) => selected.value[i] ?? [])
})
watch(
  [selected, amount, kenoCount],
  () => {
    rows.value = []
  },
  { deep: true },
)
const plan = computed(() => combinations(zones.value, selected.value))
const size = computed(() => Math.min(amount.value, plan.value.total))
const shortage = computed(() => {
  const i = zones.value.findIndex((zone, j) => selected.value[j].length < zone.need)
  if (i < 0) return ''
  if (isSport.value) return '还有 ' + selected.value.filter((v) => !v.length).length + ' 场待选'
  return zones.value[i].label + '还需选 ' + (zones.value[i].need - selected.value[i].length) + ' 个号码'
})
</script>

<template>
  <section class="panel other-game">
    <header class="og-head">
      <div>
        <h2>
          <Grid2x2 :size="19" />{{ game
          }}{{ isSport ? ' · 组合试算' : isDigits ? ' · 直选选号' : ' · 自选号码' }}
        </h2>
        <p>{{ rule }}</p>
      </div>
      <div class="og-actions">
        <label v-if="game === '快乐8'"
          >玩法
          <select v-model="kenoCount">
            <option v-for="n in 10" :key="n" :value="n">选 {{ n }}</option>
          </select>
        </label>
        <template v-if="isMixed">
          <select v-if="game === '竞彩足球/篮球'" v-model="basketballPick" aria-label="比赛项目">
            <option :value="false">竞彩足球</option>
            <option :value="true">竞彩篮球</option>
          </select>
          <select v-model="matchCount" aria-label="场次数量">
            <option v-for="n in 7" :key="n" :value="n + 1">{{ n + 1 }} 场</option>
          </select>
        </template>
        <button v-if="!isSport" class="btn" @click="randomize"><Shuffle :size="15" />随机选号</button>
        <button class="btn" :disabled="!selected.some((pool) => pool.length)" @click="clear">
          <Eraser :size="15" />清空
        </button>
      </div>
    </header>
    <div class="og-zones" :class="{ 'og-sport': isSport, 'og-digits': isDigits }">
      <div
        v-for="(zone, i) in zones"
        :key="zone.label"
        class="og-zone"
        :class="{ 'og-blue': zone.label === '后区' }"
      >
        <div class="og-label">
          <strong>{{ zone.label }}</strong>
          <span v-if="!isSport && !isDigits"
            >已选 <b>{{ selected[i].length }}</b> 个，至少选 {{ zone.need }} 个</span
          >
        </div>
        <div class="og-options">
          <button
            v-for="value in zone.options"
            :key="value"
            :aria-label="zone.label + ' ' + value"
            :aria-pressed="selected[i].includes(value)"
            @click="toggle(i, value)"
          >
            {{ value }}
          </button>
        </div>
      </div>
    </div>
    <footer class="og-footer">
      <div class="og-summary" aria-live="polite">
        <div>
          全部组合 <strong>{{ format(plan.total) }}</strong> {{ isSport ? '组' : '注' }}
        </div>
        <p v-if="shortage">{{ shortage }}</p>
        <p v-else-if="!isSport">每注按 2 元试算，生成 {{ size }} 注共 {{ size * 2 }} 元</p>
      </div>
      <div v-if="!isSport" class="og-actions">
        <label
          >最多生成
          <select v-model="amount">
            <option v-for="n in [1, 5, 10, 15, 30, 50, 100]" :key="n" :value="n">{{ n }} 注</option>
          </select>
        </label>
        <button class="btn primary" :disabled="!plan.total" @click="rows = plan.generate(amount)">
          生成清单
        </button>
      </div>
    </footer>
  </section>
  <section v-if="rows.length" class="panel other-game og-result">
    <header class="og-head">
      <h2>
        <ClipboardList :size="19" />组合清单 <small>共 {{ rows.length }} 注</small>
      </h2>
      <button class="btn" @click="emit('copy', rows.join('\n'))"><Copy :size="15" />复制全部</button>
    </header>
    <div v-for="(row, i) in rows" :key="row" class="og-ticket">
      <span>{{ pad(i + 1) }}</span>
      <strong
        >{{ row.split(' + ')[0] }}<b v-if="game === '大乐透'"> + {{ row.split(' + ')[1] }}</b></strong
      >
      <button class="link" :aria-label="'复制第 ' + (i + 1) + ' 注'" @click="emit('copy', row)">
        <Copy :size="15" />复制
      </button>
    </div>
  </section>
</template>
