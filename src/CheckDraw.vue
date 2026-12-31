<script setup lang="ts">
import { computed, ref } from 'vue'
import { CheckCheck, Save } from 'lucide-vue-next'
import { parseNumbers, type PickSet } from './engine'
import { awards, judge, pad, total, type RecordEntry } from './model'
import Balls from './Balls.vue'

const props = defineProps<{ rows: PickSet[]; record?: RecordEntry }>()
const emit = defineEmits<{ record: [draw: PickSet, lucky: boolean] }>()
const red = ref(''),
  blue = ref('')
const lucky = ref(props.record?.lucky ?? false)
const error = ref('')
const draw = ref<PickSet | undefined>(props.record?.draw)
const saved = ref(!!props.record)
const limit = ref(20)
const hitsOnly = ref(false)
const verdict = computed(() => (draw.value ? judge(props.rows, draw.value, lucky.value) : null))
const details = computed(
  () =>
    verdict.value?.details.map((d, i) => ({ ...d, i })).filter((d) => !hitsOnly.value || d.level < 7) ?? [],
)
function check() {
  try {
    const r = parseNumbers(red.value, 33).sort((a, b) => a - b)
    const b = parseNumbers(blue.value, 16)
    if (r.length !== 6 || b.length !== 1) throw new Error('请输入 6 个不同的红球和 1 个蓝球')
    draw.value = { red: r, blue: b }
    saved.value = false
    error.value = ''
  } catch (e) {
    error.value = e instanceof Error ? e.message : '请检查开奖号码'
  }
}
function editDraw() {
  draw.value = undefined
  hitsOnly.value = false
  limit.value = 20
}
function save() {
  if (!draw.value || saved.value) return
  emit('record', draw.value, lucky.value)
  saved.value = true
}
</script>
<template>
  <form v-if="!draw" @submit.prevent="check" class="form-stack">
    <p>手动输入当期双色球开奖号码，按 {{ total(rows) }} 注单式逐注核对。</p>
    <label
      >红球（6 个）<input
        v-model="red"
        maxlength="100"
        placeholder="例 01 08 14 22 29 33"
        @input="error = ''"
    /></label>
    <label>蓝球（1 个）<input v-model="blue" maxlength="4" placeholder="例 05" @input="error = ''" /></label>
    <label class="checkbox"
      ><input type="checkbox" v-model="lucky" />当期执行福运奖特别规定（3 红 0 蓝）</label
    >
    <p class="caption">请按当期开奖公告选择。只核对常规奖级和勾选的福运奖，不含临时派奖。</p>
    <p v-if="error" class="warning" role="alert">{{ error }}</p>
    <button class="btn primary"><CheckCheck />开始核对</button>
  </form>
  <div v-else-if="verdict" class="verdict">
    <div class="check-top">
      <Balls :pick="draw" small />
      <div class="caption">{{ lucky ? '含福运奖' : '常规奖级' }} · 命中号码以彩色标记</div>
    </div>
    <h3>共 {{ verdict.size }} 注，中奖 {{ verdict.hits }} 注</h3>
    <div class="levels">
      <template v-for="(n, i) in verdict.counts" :key="i"
        ><span v-if="n">{{ awards[i] }} {{ n }} 注</span></template
      >
    </div>
    <div class="check-actions">
      <label class="checkbox"><input v-model="hitsOnly" type="checkbox" />只看中奖</label>
      <button v-if="!record" class="btn" @click="editDraw">重新输入</button>
      <button v-if="!record" class="btn primary" :disabled="saved" @click="save">
        <Save />{{ saved ? '已保存' : '保存核对' }}
      </button>
    </div>
    <div v-for="d in details.slice(0, limit)" :key="d.i" class="judged">
      <span>{{ pad(d.i + 1) }}</span>
      <Balls :pick="d.pick" :draw="draw" small />
      <span>{{ d.red }}+{{ +d.blue }}</span>
      <b :class="{ hit: d.level < 7 }">{{ awards[d.level] }}</b>
    </div>
    <p v-if="!details.length" class="caption">本次没有中奖注。</p>
    <button v-if="details.length > limit" class="more-rows" @click="limit += 30">显示更多</button>
  </div>
</template>
