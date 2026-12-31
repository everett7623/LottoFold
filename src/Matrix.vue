<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Calculator,
  ChevronDown,
  ClipboardPaste,
  Minus,
  Plus,
  Shuffle,
  SlidersHorizontal,
  Star,
  Trash2,
  RotateCcw,
  Check,
  Grid2X2,
} from 'lucide-vue-next'
import { choose, randomPool, type PickSet, type Strategy } from './engine'
import { clone, format, original, pad } from './model'

const props = defineProps<{ pool: PickSet; saved: boolean }>()
const emit = defineEmits<{
  update: [pool: PickSet]
  edit: []
  favorite: []
  calculate: [n: number, strategy: Strategy, size: 6 | 7]
  invalidate: []
}>()
const size = ref<6 | 7>(6)
const strategy = ref<Strategy>('balanced')
const count = ref(15)
const previous = ref(clone(original))
const strategies = {
  balanced: '均衡轮转',
  spread: '区间分散',
  random: '随机去重',
}
const maxRows = computed(() => choose(props.pool.red.length, size.value) * props.pool.blue.length)
const current = computed(() => Math.min(maxRows.value, count.value))
const valid = computed(() => Number.isInteger(count.value) && count.value >= 1 && count.value <= 100)
const bets = computed(() => (valid.value ? current.value * (size.value === 7 ? 7 : 1) : 0))
const allowed = computed(() => props.pool.red.length >= 6 && !!props.pool.blue.length)
const hint = computed(() => {
  if (!valid.value) return '请填写 1 至 100 之间的整数'
  if (props.pool.red.length < size.value)
    return '还需选择 ' + (size.value - props.pool.red.length) + ' 个红球'
  if (!props.pool.blue.length) return '至少选择 1 个蓝球'
  if (bets.value > choose(props.pool.red.length, 6) * props.pool.blue.length)
    return '小复式有重复注，费用高于全包，可减少组数'
  if (count.value > maxRows.value) return '最多可生成 ' + current.value + ' 组，已按上限计算'
  return ''
})
watch([strategy, size, count], () => emit('invalidate'))

function toggle(zone: keyof PickSet, n: number) {
  const p = clone(props.pool)
  p[zone] = p[zone].includes(n) ? p[zone].filter((v) => v !== n) : [...p[zone], n].sort((a, b) => a - b)
  emit('update', p)
}
function randomize() {
  const { red, blue } = props.pool
  emit('update', randomPool(red.length >= size.value ? red.length : 20, blue.length || 5))
}
function reset() {
  count.value = 15
  size.value = 6
  strategy.value = 'balanced'
}
function clearPool() {
  previous.value = clone(props.pool)
  emit('update', { red: [], blue: [] })
}
function change(diff: number) {
  count.value = Math.max(1, Math.min(100, Math.trunc(Number(count.value) || 0) + diff))
}
function calculate() {
  if (bets.value) emit('calculate', current.value, strategy.value, size.value)
}
defineExpose({ size })
</script>
<template>
  <div class="desk-grid">
    <section class="panel pool-panel">
      <div class="section-head">
        <h2><Grid2X2 />自选号码</h2>
        <div class="quick">
          <button class="icon-text" @click="emit('edit')"><ClipboardPaste />粘贴号码</button>
          <button class="icon-text" @click="randomize" title="按当前数量随机选号，空白时使用 20 红 5 蓝">
            <Shuffle />随机选号
          </button>
          <button v-if="pool.red.length || pool.blue.length" class="icon-text" @click="clearPool">
            <Trash2 />清空
          </button>
          <button v-else class="icon-text" @click="emit('update', previous)"><RotateCcw />恢复</button>
        </div>
      </div>
      <div
        v-for="zone in ['red', 'blue'] as const"
        :key="zone"
        class="zone"
        :class="zone"
        role="group"
        :aria-label="zone === 'red' ? '红球区' : '蓝球区'"
      >
        <div class="zone-title">
          <span class="zone-dot" /><strong>{{ zone === 'red' ? '红球区' : '蓝球区' }}</strong>
          <span class="zone-count"
            >已选 <b>{{ pool[zone].length }}</b> 个</span
          >
          <div class="zone-more">
            <button
              @click="
                emit('update', {
                  ...pool,
                  [zone]:
                    pool[zone].length === (zone === 'red' ? 33 : 16)
                      ? []
                      : Array.from({ length: zone === 'red' ? 33 : 16 }, (_, i) => i + 1),
                })
              "
            >
              {{ pool[zone].length === (zone === 'red' ? 33 : 16) ? '取消全选' : '全选' }}
            </button>
            <button :disabled="!pool[zone].length" @click="emit('update', { ...pool, [zone]: [] })">
              清除
            </button>
          </div>
        </div>
        <div class="num-grid">
          <button
            v-for="n in zone === 'red' ? 33 : 16"
            :key="n"
            :aria-label="(zone === 'red' ? '红球 ' : '蓝球 ') + pad(n)"
            :aria-pressed="pool[zone].includes(n)"
            @click="toggle(zone, n)"
          >
            {{ pad(n) }}
          </button>
        </div>
      </div>
    </section>
    <section class="panel settings">
      <div class="section-head">
        <h2><SlidersHorizontal />缩水设置</h2>
        <button class="icon-text" @click="reset"><RotateCcw />重置</button>
      </div>
      <div class="setting-fields">
        <div class="field">
          <div class="field-label">输出票型</div>
          <div class="type-buttons">
            <button v-for="n in [6, 7] as const" :key="n" :aria-pressed="size === n" @click="size = n">
              {{ n === 6 ? '单式' : '小复式' }} <span>{{ n }}+1</span><i v-if="size === n"><Check /></i>
            </button>
          </div>
        </div>
        <label class="field">
          <span class="field-label">缩水策略</span>
          <span class="select-wrap">
            <select v-model="strategy">
              <option v-for="(label, key) in strategies" :key="key" :value="key">{{ label }}</option>
            </select>
            <ChevronDown />
          </span>
        </label>
        <div class="field">
          <div class="field-label">
            <label for="num-groups">生成组数</label><small>每组 {{ size === 6 ? 1 : 7 }} 注</small>
          </div>
          <div class="stepper">
            <button aria-label="减少一组" :disabled="count <= 1" @click="change(-1)"><Minus /></button>
            <input
              id="num-groups"
              v-model.number="count"
              type="number"
              min="1"
              max="100"
              step="1"
              @keyup.enter="calculate"
            />
            <button aria-label="增加一组" :disabled="count >= 100" @click="change(1)"><Plus /></button>
          </div>
        </div>
      </div>
      <div v-if="hint" class="setting-hint" role="status">{{ hint }}</div>
      <div class="estimated" aria-live="polite">
        <span
          >预计 <b>{{ bets }}</b> 注</span
        ><strong><small>¥</small>{{ format(bets * 2) }}</strong>
      </div>
      <div class="calculate">
        <button class="btn primary" :disabled="!bets" @click="calculate"><Calculator />计算缩水清单</button>
        <button
          class="btn save-pool"
          :class="{ marked: saved }"
          :disabled="!allowed"
          :title="saved ? '取消收藏号码池' : '收藏号码池'"
          aria-label="收藏号码池"
          :aria-pressed="saved"
          @click="emit('favorite')"
        >
          <Star />
        </button>
      </div>
    </section>
  </div>
</template>
