<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Copy, ListChecks, Star, ScanLine, ChevronDown } from 'lucide-vue-next'
import { expand, stats, type PickSet } from './engine'
import { asText, costs, format, line, pad, percent, total } from './model'
import Balls from './Balls.vue'

const props = defineProps<{
  rows: PickSet[]
  full?: number
  name: string
  saved?: boolean
  compact?: boolean
}>()
defineEmits<{ copy: [text: string]; save: []; check: [] }>()
const visible = ref(10)
watch(
  () => props.rows,
  () => (visible.value = 10),
)
const unique = computed(() => expand(props.rows).length)
const paid = computed(() => total(props.rows))
const difference = computed(() => (props.full ?? 0) - paid.value)
const shown = computed(() => props.rows.slice(0, visible.value).map((p) => ({ p, ...stats(p.red) })))
</script>
<template>
  <section v-if="rows.length" class="result-list" :class="{ panel: !compact, compact: compact }">
    <div class="section-head">
      <h2>
        <ListChecks />{{ name }}<small>{{ costs(rows) }}</small>
      </h2>
      <div class="quick">
        <button class="icon-text" @click="$emit('copy', asText(rows))"><Copy />复制全部</button>
        <button v-if="!compact" class="icon-text" :class="{ marked: saved }" @click="$emit('save')">
          <Star />{{ saved ? '已收藏' : '收藏清单' }}
        </button>
        <button class="btn check-btn" @click="$emit('check')"><ScanLine />批量核对</button>
      </div>
    </div>
    <div v-if="full" class="comparison">
      <div>
        <span>全包复式</span><strong>{{ format(full) }} 注 <em>·</em> {{ format(full * 2) }} 元</strong>
      </div>
      <div>
        <span>精简后</span><strong>{{ format(paid) }} 注 <em>·</em> {{ format(paid * 2) }} 元</strong>
      </div>
      <div :class="{ saving: difference > 0 }">
        <span>{{ difference >= 0 ? '费用减少' : '费用增加' }}</span
        ><strong
          >{{ format(Math.abs(difference) * 2) }} 元
          <small>{{ percent(Math.abs(difference), full) }}</small></strong
        >
      </div>
      <div>
        <span>保留组合占比</span><strong>{{ percent(unique, full) }}</strong>
      </div>
    </div>
    <p v-if="unique !== paid" class="warning">
      按单式展开后有 {{ paid - unique }} 注重复，去重后覆盖 {{ unique }} 种组合。费用按实际注数计算。
    </p>
    <div v-for="(item, i) in shown" :key="i" class="result-row">
      <span class="index">{{ pad(i + 1) }}</span>
      <Balls small :pick="item.p" />
      <span class="row-data"
        >和值 <b>{{ item.sum }}</b>　奇偶 <b>{{ item.odd }}:{{ item.p.red.length - item.odd }}</b></span
      >
      <button
        class="icon-text row-copy"
        :aria-label="'复制第 ' + (i + 1) + ' 组'"
        @click="$emit('copy', line(item.p))"
      >
        <Copy /><span>复制</span>
      </button>
    </div>
    <button v-if="visible < rows.length" class="more-rows" @click="visible += 20">
      显示更多（剩余 {{ rows.length - visible }} 组）<ChevronDown />
    </button>
  </section>
</template>
