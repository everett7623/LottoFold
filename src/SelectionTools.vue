<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowRight, CircleAlert, ListFilter, RotateCcw, ScanLine, Shuffle } from 'lucide-vue-next'
import Balls from './Balls.vue'
import { filtered, parseNumbers, randomPool, stats, type Filters, type PickSet } from './engine.ts'
import { pad } from './model.ts'
import './assets/styles/tools.css'

const props = defineProps<{ page: 'conditions' | 'inspect'; pool: PickSet }>()
const emit = defineEmits<{ results: [rows: PickSet[]]; apply: [pool: PickSet] }>()

const defaults = {
  minSum: 75,
  maxSum: 130,
  odd: null as number | null,
  maxRun: 6,
  include: '',
  exclude: '',
  count: 5,
}
const form = ref({ ...defaults })
const actual = ref<number | null>(null)
const message = ref('')
const errorText = (e: unknown) => (e instanceof Error ? e.message : '请检查号码和筛选条件。')
const format = (values: number[]) => values.map(pad).join(' ')

const validation = computed(() => {
  try {
    const { minSum, maxSum, odd, maxRun, count } = form.value
    if (![minSum, maxSum].every((n) => Number.isInteger(n) && n >= 21 && n <= 183)) {
      throw new Error('红球和值范围为 21 至 183，请填写整数。')
    }
    if (minSum > maxSum) throw new Error('和值下限不能大于上限。')
    if (!Number.isInteger(count) || count < 1 || count > 100)
      throw new Error('请填写 1 至 100 之间的整数注数。')
    const include = parseNumbers(form.value.include, 33)
    const exclude = parseNumbers(form.value.exclude, 33)
    if (include.length > 6) throw new Error('每注只有 6 个红球，必含号码最多填 6 个。')
    const overlap = include.filter((n) => exclude.includes(n))
    if (overlap.length) throw new Error('必含与排除号码重叠，请检查 ' + format(overlap) + '。')
    if (exclude.length > 27) throw new Error('排除后需保留至少 6 个可选红球。')
    const fixed = stats(include)
    if (odd !== null && (fixed.odd > odd || include.length - fixed.odd > 6 - odd)) {
      throw new Error('必含号码与奇数个数冲突，请调整条件。')
    }
    if (fixed.run > maxRun) throw new Error('必含号码超过了连号限制。')
    const free = Array.from({ length: 33 }, (_, i) => i + 1).filter(
      (n) => !include.includes(n) && !exclude.includes(n),
    )
    const slots = 6 - include.length
    const min = fixed.sum + stats(free.slice(0, slots)).sum
    const max = fixed.sum + stats(free.slice(free.length - slots)).sum
    if (max < minSum || min > maxSum)
      throw new Error('当前必含和排除条件下，和值范围为 ' + min + ' 至 ' + max + '。')
    const filters: Filters = { minSum, maxSum, odd, maxRun, include, exclude }
    return { filters, error: '' }
  } catch (error) {
    return { filters: null, error: errorText(error) }
  }
})

watch(
  form,
  () => {
    actual.value = null
    message.value = ''
    emit('results', [])
  },
  { deep: true },
)

function reset() {
  form.value = { ...defaults }
}
function generate() {
  const { filters } = validation.value
  if (!filters) return
  try {
    const rows = filtered(filters, form.value.count)
    actual.value = rows.length
    message.value = rows.length === form.value.count ? '' : '仅找到 ' + rows.length + ' 注，请放宽筛选条件。'
    emit('results', rows)
  } catch (error) {
    actual.value = null
    message.value = errorText(error)
    emit('results', [])
  }
}

const redText = ref('')
const blueText = ref('')
const hasPool = computed(() => props.pool.red.length >= 6 && props.pool.blue.length > 0)
function fill(pick: PickSet) {
  redText.value = format(pick.red.slice(0, 6))
  blueText.value = format(pick.blue.slice(0, 1))
}
watch(
  [() => props.page, () => props.pool],
  () => {
    if (props.page === 'inspect') fill(hasPool.value ? props.pool : randomPool(6, 1))
  },
  { immediate: true, deep: true },
)

const inspection = computed(() => {
  try {
    const red = parseNumbers(redText.value, 33).sort((a, b) => a - b)
    const blue = parseNumbers(blueText.value, 16)
    if (red.length !== 6 || blue.length !== 1) throw new Error('请填写 6 个不同的红球和 1 个蓝球。')
    const info = stats(red)
    const tails = [...new Set(red.map((n) => n % 10))].map((tail) => red.filter((n) => n % 10 === tail))
    const matches = tails.filter((group) => group.length > 1)
    const birthday = red.filter((n) => n <= 31).length
    const items = [
      { title: '同尾号', value: matches.map(format).join('、') || '无', hint: '个位数字相同的红球' },
      {
        title: '连号',
        value: info.run > 1 ? '最长 ' + info.run + ' 连' : '无',
        hint: '连续整数构成的最长一组',
      },
      { title: '生日号', value: birthday + ' 个', hint: '落在 01 至 31 之间的红球' },
      { title: '三区分布', value: info.zones.join(' ∶ '), hint: '按 01–11、12–22、23–33 分区' },
    ]
    return { pick: { red, blue }, info, items, error: '' }
  } catch (error) {
    return { pick: null, info: null, items: [], error: errorText(error) }
  }
})
</script>

<template>
  <form v-if="page === 'conditions'" class="panel st-panel" novalidate @submit.prevent="generate">
    <div class="st-head">
      <h2><ListFilter :size="19" />双色球选号条件</h2>
      <button type="button" class="btn" @click="reset"><RotateCcw :size="15" />重置</button>
    </div>
    <p class="st-note">从 01–33 中筛选 6 个红球，每注搭配 1 个随机蓝球。所有条件需同时满足。</p>
    <div class="st-grid">
      <div class="st-field" role="group" aria-label="红球和值">
        <span>红球和值 <small>21–183</small></span>
        <div class="st-range">
          <input v-model.number="form.minSum" type="number" min="21" max="183" aria-label="和值下限" />
          <span>至</span>
          <input v-model.number="form.maxSum" type="number" min="21" max="183" aria-label="和值上限" />
        </div>
      </div>
      <label class="st-field">
        <span>奇数个数</span>
        <select v-model="form.odd">
          <option :value="null">不限</option>
          <option v-for="n in 7" :key="n" :value="n - 1">{{ n - 1 }} 奇 · {{ 7 - n }} 偶</option>
        </select>
      </label>
      <label class="st-field">
        <span>连号限制</span>
        <select v-model="form.maxRun">
          <option :value="6">不限</option>
          <option :value="1">不含连号</option>
          <option v-for="n in [2, 3, 4, 5]" :key="n" :value="n">最多 {{ n }} 连</option>
        </select>
      </label>
      <label class="st-field">
        <span>必含红球 <small>选填</small></span>
        <input v-model="form.include" placeholder="例如 03 12" autocomplete="off" />
      </label>
      <label class="st-field">
        <span>排除红球 <small>选填</small></span>
        <input v-model="form.exclude" placeholder="例如 06 19 28" autocomplete="off" />
      </label>
      <label class="st-field">
        <span>生成注数 <small>1–100</small></span>
        <input v-model.number="form.count" type="number" min="1" max="100" />
      </label>
    </div>
    <p v-if="validation.error || message" class="st-error" role="alert">
      <CircleAlert :size="16" />{{ validation.error || message }}
    </p>
    <div class="st-foot">
      <span
        >{{ actual === null ? '预计金额' : '清单金额' }}
        <strong>{{ validation.error ? '—' : (actual ?? form.count) * 2 + ' 元' }}</strong></span
      >
      <button type="submit" class="btn primary" :disabled="!validation.filters">
        <Shuffle :size="16" />按条件生成
      </button>
    </div>
  </form>

  <div v-else class="st-inspect">
    <section class="panel st-panel">
      <div class="st-head">
        <h2><ScanLine :size="19" />双色球单注</h2>
        <div class="st-actions">
          <button v-if="hasPool" class="btn" @click="fill(pool)">读取选号池</button>
          <button class="btn" @click="fill(randomPool(6, 1))"><Shuffle :size="15" />换一注</button>
        </div>
      </div>
      <p class="st-note">
        {{ hasPool ? '读取选号池时，取前 6 个红球和第 1 个蓝球。' : '默认随机生成一注，可直接编辑号码。' }}
      </p>
      <div class="st-preview" aria-live="polite">
        <Balls v-if="inspection.pick" :pick="inspection.pick" />
        <p v-else class="st-error"><CircleAlert :size="16" />{{ inspection.error }}</p>
      </div>
      <div class="st-entry">
        <label class="st-field">
          <span>红球 <small>01–33</small></span>
          <input v-model="redText" placeholder="6 个红球，用空格分隔" autocomplete="off" />
        </label>
        <label class="st-field">
          <span>蓝球 <small>01–16</small></span>
          <input v-model="blueText" placeholder="1 个蓝球" autocomplete="off" />
        </label>
      </div>
      <div class="st-foot">
        <span v-if="inspection.info"
          >和值 {{ inspection.info.sum }} · 奇偶 {{ inspection.info.odd }}∶{{ 6 - inspection.info.odd }} ·
          跨度 {{ inspection.info.span }}</span
        >
        <button
          class="btn primary"
          :disabled="!inspection.pick"
          @click="inspection.pick && emit('apply', inspection.pick)"
        >
          填入矩阵<ArrowRight :size="16" />
        </button>
      </div>
    </section>
    <section class="panel st-panel">
      <h2>红球形态分析</h2>
      <dl v-if="inspection.pick" class="st-diagnosis">
        <div v-for="item in inspection.items" :key="item.title">
          <dt>
            {{ item.title }}<small>{{ item.hint }}</small>
          </dt>
          <dd>{{ item.value }}</dd>
        </div>
      </dl>
      <p v-else class="st-note">填好一注号码后，这里会显示分析结果。</p>
      <p class="st-note">仅描述号码排列特征，无法据此判断真实购买热度或预测中奖结果。</p>
    </section>
  </div>
</template>
