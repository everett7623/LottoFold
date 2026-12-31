<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight, ChartColumn, ClipboardCheck, Copy, Star, Trash2 } from 'lucide-vue-next'
import Balls from './Balls.vue'
import { stats, type PickSet } from './engine'
import { asText, clone, costs, format, judge, pad, percent, type Collection, type RecordEntry } from './model'

const props = defineProps<{
  page: 'history' | 'stats' | 'account'
  collections: Collection[]
  records: RecordEntry[]
}>()
const emit = defineEmits<{
  copy: [text: string]
  apply: [pool: PickSet]
  open: [c: Collection]
  review: [r: RecordEntry]
  remove: [id: string, kind: 'record' | 'collection']
  start: []
}>()

const empty = {
  account: { icon: Star, title: '还没有收藏', hint: '收藏的号码池和试算清单会保存在当前浏览器中。' },
  history: {
    icon: ClipboardCheck,
    title: '还没有核对记录',
    hint: '生成清单并批量核对后，点击「保存核对」就能在这里查看记录。',
  },
  stats: {
    icon: ChartColumn,
    title: '暂无统计',
    hint: '开奖统计只汇总已收录快照。当前各玩法均未收录，这里不会用示例号码代替历史。',
  },
}

const history = computed(() =>
  props.records.map((record) => {
    const { hits, size, best } = judge(record.rows, record.draw, record.lucky)
    return { record, hits, size, best }
  }),
)
const total = computed(() =>
  history.value.reduce(
    (result, { hits, size }) => {
      result.hits += hits
      result.size += size
      return result
    },
    { hits: 0, size: 0 },
  ),
)

const frequency = computed(() => {
  const counts = Array<number>(33).fill(0)
  for (const { draw } of props.records) {
    for (const ball of draw.red) counts[ball - 1]++
  }
  return { counts, peak: Math.max(1, ...counts) }
})
const draws = computed(() =>
  props.records.map(({ id, date, draw }) => ({
    id,
    date,
    draw,
    ...stats(draw.red),
  })),
)
</script>

<template>
  <div class="rec-view">
    <section v-if="!(page === 'account' ? collections : records).length" class="panel rec-empty">
      <component :is="empty[page].icon" :size="34" :stroke-width="1.6" />
      <h2>{{ empty[page].title }}</h2>
      <p>{{ empty[page].hint }}</p>
      <button class="btn primary" @click="emit('start')">前往选号<ArrowRight :size="16" /></button>
    </section>

    <section v-else-if="page === 'account'" class="panel rec-section">
      <header class="rec-head">
        <h2>我的收藏</h2>
        <span>当前浏览器 · 共 {{ format(collections.length) }} 项</span>
      </header>
      <article v-for="c in collections" :key="c.id" class="rec-row rec-collection">
        <div class="rec-label">
          <h3>{{ c.name }}</h3>
          <span>{{ c.date }}</span>
        </div>
        <div v-if="c.pool" class="rec-pool">
          <span>{{ c.rows[0].red.length }} 红 + {{ c.rows[0].blue.length }} 蓝</span>
          <div>
            {{ c.rows[0].red.map(pad).join(' ') }} <b>+ {{ c.rows[0].blue.map(pad).join(' ') }}</b>
          </div>
        </div>
        <div v-else class="rec-pick">
          <span>{{ costs(c.rows) }}<template v-if="c.rows.length > 1"> · 预览第 1 组</template></span>
          <Balls :pick="c.rows[0]" small />
        </div>
        <div class="rec-actions">
          <button v-if="c.rows.length === 1" class="btn" @click="emit('apply', clone(c.rows[0]))">
            填入矩阵
          </button>
          <button v-if="!c.pool" class="btn" @click="emit('open', c)">查看清单</button>
          <button
            class="btn"
            :aria-label="'复制' + c.name"
            title="复制全部"
            @click="emit('copy', asText(c.rows))"
          >
            <Copy :size="15" />
          </button>
          <button
            class="btn"
            :aria-label="'移除收藏' + c.name"
            title="移除收藏"
            @click="emit('remove', c.id, 'collection')"
          >
            <Trash2 :size="15" />
          </button>
        </div>
      </article>
    </section>

    <template v-else-if="page === 'history'">
      <section class="panel rec-section">
        <dl class="rec-totals">
          <div>
            <dt>核对总注数</dt>
            <dd>{{ format(total.size) }}</dd>
          </div>
          <div>
            <dt>中奖注数</dt>
            <dd>{{ format(total.hits) }}</dd>
          </div>
          <div>
            <dt>核对命中比例</dt>
            <dd>{{ percent(total.hits, total.size) }}</dd>
          </div>
        </dl>
        <p>按手动核对记录统计，复式拆为单式后按注计算。重复核对会重复计入。</p>
      </section>
      <section class="panel rec-section">
        <header class="rec-head">
          <h2>核对记录</h2>
          <span>共 {{ format(records.length) }} 条</span>
        </header>
        <article v-for="{ record, hits, size, best } in history" :key="record.id" class="rec-row rec-result">
          <div class="rec-label">
            <h3>{{ record.name }}</h3>
            <span>{{ record.date }}</span>
          </div>
          <div class="rec-pick">
            <span>录入的开奖号码</span>
            <Balls :pick="record.draw" small />
          </div>
          <div class="rec-best">
            <strong :class="{ 'rec-won': hits > 0 }">{{ hits ? '最高' + best : best }}</strong>
            <span>{{ format(size) }} 注中 {{ format(hits) }} 注 · {{ percent(hits, size) }}</span>
          </div>
          <div class="rec-actions">
            <button class="btn" @click="emit('review', record)">查看详情</button>
            <button
              class="btn"
              :aria-label="'移除记录' + record.name"
              title="移除记录"
              @click="emit('remove', record.id, 'record')"
            >
              <Trash2 :size="15" />
            </button>
          </div>
        </article>
      </section>
    </template>

    <template v-else>
      <section class="panel rec-section">
        <header class="rec-head">
          <h2>红球出现频次</h2>
          <span>共录入 {{ format(records.length) }} 次</span>
        </header>
        <p>仅统计本机核对时录入的号码，与已收录开奖快照分开。同一组号码录入两次，计为两次。</p>
        <ol class="rec-chart" aria-label="各红球在录入记录中的出现次数">
          <li
            v-for="(count, i) in frequency.counts"
            :key="i"
            :aria-label="pad(i + 1) + ' 号出现 ' + count + ' 次'"
          >
            <strong>{{ count }}</strong>
            <div><i :style="{ height: (100 * count) / frequency.peak + '%' }"></i></div>
            <span>{{ pad(i + 1) }}</span>
          </li>
        </ol>
      </section>
      <section class="panel rec-section">
        <header class="rec-head">
          <h2>逐次核对</h2>
          <span>指标仅统计红球</span>
        </header>
        <article v-for="r in draws" :key="r.id" class="rec-row rec-draw">
          <span>{{ r.date }}</span>
          <Balls :pick="r.draw" small />
          <dl>
            <div>
              <dt>和值</dt>
              <dd>{{ r.sum }}</dd>
            </div>
            <div>
              <dt>跨度</dt>
              <dd>{{ r.span }}</dd>
            </div>
            <div>
              <dt>奇偶</dt>
              <dd>{{ r.odd }}∶{{ 6 - r.odd }}</dd>
            </div>
            <div>
              <dt>三区</dt>
              <dd>{{ r.zones.join('∶') }}</dd>
            </div>
          </dl>
        </article>
      </section>
    </template>
  </div>
</template>
