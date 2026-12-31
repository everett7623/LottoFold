<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ElDialog } from 'element-plus/es/components/dialog/index'
import { ElMessage } from 'element-plus/es/components/message/index'
import {
  LayoutGrid,
  Box,
  SlidersHorizontal,
  ShieldCheck,
  TrendingUp,
  ChartNoAxesColumn,
  UserRound,
  Menu,
  X,
  ChevronRight,
  Star,
  CircleHelp,
  ArrowRight,
  CircleCheck,
  PanelsTopLeft,
  Database,
  ClipboardList,
} from 'lucide-vue-next'
import { choose, generate, parseNumbers, type PickSet, type Strategy } from './engine'
import {
  asText,
  clone,
  format,
  original,
  pad,
  percent,
  judge,
  type Collection,
  type RecordEntry,
} from './model'
import { feedback, useLibrary } from './useLibrary'
import Matrix from './Matrix.vue'
import Presets from './Presets.vue'
import OtherGames from './OtherGames.vue'
import SelectionTools from './SelectionTools.vue'
import ResultList from './ResultList.vue'
import CheckDraw from './CheckDraw.vue'
import Records from './Records.vue'
import Balls from './Balls.vue'
import { games as registry } from './games/registry'
import { catalog } from './data/bundled'

const nav = [
  { id: 'overview', title: '总览', icon: LayoutGrid },
  { id: 'matrix', title: '组合试算', icon: Box },
  { id: 'conditions', title: '条件筛选', icon: SlidersHorizontal },
  { id: 'inspect', title: '号码形态', icon: ShieldCheck },
  { id: 'history', title: '我的核对', icon: TrendingUp },
  { id: 'stats', title: '开奖统计', icon: ChartNoAxesColumn },
  { id: 'account', title: '本机收藏', icon: UserRound },
] as const
type Page = (typeof nav)[number]['id']
const games = registry.map((item) => item.name)
const { collections, records, find, remove, save, record } = useLibrary()
const page = ref<Page>('overview')
const currentPage = computed(() => nav.find((n) => n.id === page.value)!)
const game = ref(games[0])
const mobileMenu = ref(false)
const primary = computed(() => page.value === 'matrix' && game.value === games[0])
const starred = computed(() =>
  collections.value.filter((c) => !c.pool && c.rows.length === 1).map((c) => asText(c.rows)),
)
const pool = ref(clone(original))
const full = computed(() => choose(pool.value.red.length, 6) * pool.value.blue.length)
const rows = ref<PickSet[]>(generate(pool.value, 15, 'balanced'))
const filteredRows = ref<PickSet[]>([])
const matrix = ref<InstanceType<typeof Matrix>>()
const resultArea = ref<HTMLElement>()
const listTitle = computed(() => (page.value === 'conditions' ? '条件生成清单' : '缩水清单'))
const activeRows = computed(() => (page.value === 'conditions' ? filteredRows.value : rows.value))
const today = new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })
const recent = computed(() => records.value[0])
const lastScore = computed(
  () => recent.value && judge(recent.value.rows, recent.value.draw, recent.value.lucky),
)

function locationPage() {
  const key = location.hash.substring(1)
  page.value = nav.find((n) => n.id === key)?.id ?? 'overview'
  mobileMenu.value = false
  modal.value = ''
  window.scrollTo(0, 0)
}
function go(id: Page) {
  mobileMenu.value = false
  if (id === 'matrix') game.value = games[0]
  if (location.hash === '#' + id) locationPage()
  else location.hash = id
}
watch(
  currentPage,
  (p) => {
    document.title = p.title + ' · 彩序 LottoFold'
  },
  { immediate: true },
)
watch(mobileMenu, (v) => {
  document.body.classList.toggle('menu-open', v)
})
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') mobileMenu.value = false
})

function update(p: PickSet) {
  pool.value = clone(p)
  rows.value = []
}
function apply(p: PickSet) {
  update(p)
  if (matrix.value && p.red.length === 6) matrix.value.size = 6
  if (!primary.value) go('matrix')
  feedback('已填入 ' + p.red.length + ' 个红球、' + p.blue.length + ' 个蓝球')
}
function reveal() {
  nextTick(() =>
    resultArea.value?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    }),
  )
}
function calculate(n: number, st: Strategy, size: 6 | 7) {
  try {
    rows.value = generate(pool.value, n, st, size)
    reveal()
  } catch (e) {
    rows.value = []
    ElMessage.error(e instanceof Error ? e.message : '生成失败，请检查选号')
  }
}

const dialogTitles = {
  edit: '编辑号码池',
  help: '使用说明',
  check: '批量核对',
  review: '核对详情',
  open: '收藏详情',
  remove: '确认移除',
  copy: '手动复制',
}
type Modal = keyof typeof dialogTitles
const modal = ref<Modal | ''>('')
const showing = computed({
  get: () => modal.value !== '',
  set: (v: boolean) => {
    if (!v) modal.value = ''
  },
})
const raw = ref('')
const draftRed = ref('')
const draftBlue = ref('')
const inputError = ref('')
const pending = ref<{ id: string; kind: 'record' | 'collection' }>()
const opened = ref<Collection>()
const reviewing = ref<RecordEntry>()
const checkRows = ref<PickSet[]>([])
const source = ref('')
function edit() {
  draftRed.value = pool.value.red.map(pad).join(' ')
  draftBlue.value = pool.value.blue.map(pad).join(' ')
  inputError.value = ''
  modal.value = 'edit'
}
function importNumbers() {
  try {
    const parts = draftRed.value.split(/[+＋]/)
    if (parts.length > 2) throw new Error('红球和蓝球之间只需一个加号')
    const red = parseNumbers(parts[0], 33).sort((a, b) => a - b)
    const blue = parseNumbers(parts[1] ?? draftBlue.value, 16)
    if (red.length < 6 || !blue.length) throw new Error('至少需要 6 个红球和 1 个蓝球')
    modal.value = ''
    apply({ red, blue })
  } catch (e) {
    inputError.value = e instanceof Error ? e.message : '请检查号码格式'
  }
}
async function copy(t: string) {
  try {
    await navigator.clipboard.writeText(t)
    feedback('已复制到剪贴板')
  } catch {
    const textarea = document.createElement('textarea')
    try {
      textarea.value = t
      textarea.style.cssText = 'position:fixed;left:-9999px;top:0'
      document.body.appendChild(textarea)
      textarea.select()
      if (!document.execCommand('copy')) throw new Error()
      feedback('已复制到剪贴板')
    } catch {
      raw.value = t
      modal.value = 'copy'
    } finally {
      textarea.remove()
    }
  }
}
function confirmRemove(id: string, kind: 'record' | 'collection') {
  pending.value = { id, kind }
  modal.value = 'remove'
}
function removePending() {
  if (!pending.value) return
  remove(pending.value.id, pending.value.kind)
  modal.value = ''
}
function showFiltered(list: PickSet[]) {
  filteredRows.value = list
  if (list.length) reveal()
}
function check(list: PickSet[], name: string) {
  checkRows.value = list
  source.value = name
  reviewing.value = undefined
  modal.value = 'check'
}
function review(r: RecordEntry) {
  reviewing.value = r
  checkRows.value = r.rows
  modal.value = 'review'
}
function open(c: Collection) {
  opened.value = c
  modal.value = 'open'
}
locationPage()
window.addEventListener('hashchange', locationPage)
</script>

<template>
  <div class="layout">
    <div v-if="mobileMenu" class="veil" @click="mobileMenu = false"></div>
    <aside :class="{ shown: mobileMenu }">
      <div class="brand">
        <svg class="logo" width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
          <path d="M5 12Q5 7 10 7H35L27 16H15V25L5 36Z" fill="#fff0bd" />
          <path d="M39 9V32Q39 37 34 37H9L17 28H29V19Z" fill="#ffc668" />
          <circle cx="22" cy="22" r="4.4" fill="white" />
        </svg>
        <div><b>彩序</b><span>LottoFold</span></div>
        <button class="icon-btn mobile-only" aria-label="关闭菜单" @click="mobileMenu = false"><X /></button>
      </div>
      <nav aria-label="主导航">
        <template v-for="(item, i) in nav" :key="item.id">
          <div v-if="i === 0 || i === 4 || i === 6" class="nav-group">
            {{ i === 0 ? '选号工具' : i === 4 ? '数据分析' : '我的' }}
          </div>
          <a
            :href="'#' + item.id"
            :aria-current="page === item.id ? 'page' : undefined"
            @click.prevent="go(item.id)"
          >
            <component :is="item.icon" />{{ item.title }}
          </a>
        </template>
      </nav>
      <div class="side-bottom">
        <svg viewBox="0 0 240 188" class="side-orbit" fill="none" aria-hidden="true">
          <g stroke="#fec28c" stroke-width=".8">
            <ellipse
              v-for="i in 11"
              :key="i"
              cx="67"
              :cy="144 + i * 5"
              :rx="224 - i * 4"
              :ry="65 + i * 2"
              :transform="'rotate(' + (-31 + i * 1.5) + ' 67 148)'"
            />
          </g>
        </svg>
        <button class="profile" @click="go('account')">
          <span class="avatar"><UserRound :size="20" /></span>
          <span
            ><b>本机记录</b><small>仅保存在当前浏览器</small></span
          >
          <ChevronRight :size="17" />
        </button>
      </div>
    </aside>
    <main>
      <div class="main-inner">
        <header class="page-head">
          <button class="icon-btn mobile-only" aria-label="展开菜单" @click="mobileMenu = true">
            <Menu />
          </button>
          <h1>{{ currentPage.title }}</h1>
          <div class="page-actions">
            <button class="icon-text" aria-label="使用说明" @click="modal = 'help'">
              <CircleHelp /><span>使用说明</span>
            </button>
            <i />
            <button class="icon-text" aria-label="我的收藏" @click="go('account')">
              <Star /><span>我的收藏</span><b v-if="collections.length">{{ collections.length }}</b>
            </button>
          </div>
        </header>
        <div v-if="page === 'matrix'" class="game-nav" role="group" aria-label="玩法">
          <button v-for="g in games" :key="g" :aria-pressed="game === g" @click="game = g">
            {{ g }}
          </button>
        </div>
        <template v-if="page === 'overview'">
          <p class="purpose">在本地查阅各玩法已收录的开奖或赛果，并试算、核对自己的组合。</p>
          <section class="panel game-status" aria-label="各玩法收录状态">
            <header class="rec-head">
              <h2>收录状态</h2>
              <span>没有快照的玩法显示未收录</span>
            </header>
            <ul>
              <li v-for="item in catalog" :key="item.id" :data-game="item.id">
                <span>{{ item.name }}</span>
                <strong>{{ item.label }}</strong>
              </li>
            </ul>
          </section>
          <div class="overview-title">
            <span>{{ today }}</span
            >双色球 · 本地试算
          </div>
          <div class="overview-grid">
            <button class="panel" @click="go('matrix')">
              <span><PanelsTopLeft />当前号码池</span
              ><strong>{{ pool.red.length }} 红 + {{ pool.blue.length }} 蓝</strong
              ><small>全包 {{ format(full) }} 注</small>
            </button>
            <button class="panel" @click="go('account')">
              <span><Star />我的收藏</span><strong>{{ collections.length }} 份</strong
              ><small>查看本机收藏</small>
            </button>
            <button class="panel" @click="go('history')">
              <span><ClipboardList />核对记录</span><strong>{{ records.length }} 次</strong
              ><small>查看核对记录</small>
            </button>
            <button class="panel" @click="go('stats')">
              <span><Database />最近核对</span
              ><strong>{{ lastScore ? percent(lastScore.hits, lastScore.size) : '—' }}</strong
              ><small>{{ lastScore ? '最近一次本机核对' : '尚无核对记录' }}</small>
            </button>
          </div>
          <div class="overview-title">
            <button class="link" @click="go('matrix')">进入试算<ArrowRight /></button>试算示例
          </div>
        </template>
        <Presets
          v-show="primary || page === 'overview'"
          :starred="starred"
          @copy="copy"
          @save="save"
          @apply="apply"
        />
        <Matrix
          ref="matrix"
          v-show="primary"
          :pool="pool"
          :saved="!!find([pool], true)"
          @update="update"
          @edit="edit"
          @favorite="save('自选号码池', [pool], true)"
          @calculate="calculate"
          @invalidate="rows = []"
        />
        <OtherGames v-if="page === 'matrix' && !primary" :game="game" @copy="copy" />
        <SelectionTools
          v-show="page === 'conditions' || page === 'inspect'"
          :page="page === 'inspect' ? 'inspect' : 'conditions'"
          :pool="pool"
          @apply="apply"
          @results="showFiltered"
        />
        <div v-if="primary || page === 'conditions'" ref="resultArea" class="result-area">
          <ResultList
            :rows="activeRows"
            :name="listTitle"
            :full="primary ? full : undefined"
            :saved="!!find(activeRows)"
            @save="save(listTitle, activeRows)"
            @copy="copy"
            @check="check(activeRows, listTitle)"
          />
        </div>
        <section v-if="page === 'stats'" class="panel game-status" aria-label="开奖统计收录状态">
          <header class="rec-head">
            <h2>已收录快照</h2>
            <span>开奖统计只汇总已收录结果</span>
          </header>
          <ul>
            <li v-for="item in catalog" :key="item.id" :data-game="item.id">
              <span>{{ item.name }}</span>
              <strong>{{ item.label }}</strong>
            </li>
          </ul>
        </section>
        <Records
          v-if="page === 'account' || page === 'stats' || page === 'history'"
          :page="page"
          :collections="collections"
          :records="records"
          @copy="copy"
          @apply="apply"
          @start="go('matrix')"
          @remove="confirmRemove"
          @review="review"
          @open="open"
        />
        <div v-if="page === 'overview'" class="panel overview-draw">
          <h2>最近核对</h2>
          <template v-if="recent">
            <Balls :pick="recent.draw" small /><span>{{ recent.date }}</span>
            <button class="link" @click="review(recent)">查看详情<ChevronRight /></button>
          </template>
          <template v-else
            ><span>生成清单后，输入开奖号码即可逐注核对。</span
            ><button class="link" @click="go('matrix')">去选号<ArrowRight /></button
          ></template>
        </div>
        <footer class="footnote">仅供查阅与组合试算，不构成购彩建议；开奖和赛果以官方公告为准。</footer>
      </div>
    </main>
  </div>
  <ElDialog
    v-model="showing"
    append-to-body
    destroy-on-close
    :title="modal ? dialogTitles[modal] : ''"
    :width="modal === 'open' ? '690px' : '520px'"
    align-center
  >
    <form v-if="modal === 'edit'" class="form-stack" @submit.prevent="importNumbers">
      <p>使用空格、逗号或换行分隔号码，也可以在红球栏粘贴「红球 + 蓝球」整行。</p>
      <label
        >红球（01–33）<textarea
          v-model="draftRed"
          maxlength="300"
          rows="3"
          @input="inputError = ''"
          @focus="($event.target as HTMLTextAreaElement).select()"
        />
      </label>
      <label
        >蓝球（01–16）<input
          v-model="draftBlue"
          :disabled="/[+＋]/.test(draftRed)"
          maxlength="100"
          @input="inputError = ''"
          @focus="($event.target as HTMLInputElement).select()"
      /></label>
      <div v-if="inputError" class="warning" role="alert">{{ inputError }}</div>
      <button class="btn primary">确认填入</button>
    </form>
    <div v-else-if="modal === 'help'" class="help">
      <h3>1. 选择双色球号码</h3>
      <p>
        任选至少 6 个红球和 1
        个蓝球。可以手动选择、粘贴号码，或将试算示例填入。随机选号会尽量保留当前所选数量。
      </p>
      <h3>2. 设置票型和组数</h3>
      <p>单式每组 1 注，小复式每组 7 注，每注按 2 元试算。组数可填 1–100，组合不足时按实际数量生成。</p>
      <p>
        均衡轮转尽量平衡各号码出现次数，区间分散优先兼顾三个红球区间，随机去重从号码池中抽取不重复的组合。
      </p>
      <h3>3. 比较结果，核对记录</h3>
      <p>
        保留组合占比为去重后的单式数除以全包注数。小复式之间可能重叠，重复部分仍计费。修改选号或设置后需要重新计算。
      </p>
      <p>
        清单可收藏和手动核对，奖级以<a
          href="https://www.sxfc.gov.cn/upload/resources/file/2026/01/16/526598.pdf"
          target="_blank"
          rel="noopener noreferrer"
          >双色球游戏规则</a
        >和当期开奖公告为准。
      </p>
      <div class="notice">
        <CircleCheck />试算示例只用于组合试算，不是开奖记录。收藏和核对仅保存在本机当前浏览器内。
      </div>
    </div>
    <CheckDraw
      v-else-if="modal === 'check' || modal === 'review'"
      :key="modal"
      :rows="checkRows"
      :record="reviewing"
      @record="(draw, lucky) => record(source, checkRows, draw, lucky)"
    />
    <ResultList
      v-else-if="modal === 'open' && opened"
      compact
      :name="opened.name"
      :rows="opened.rows"
      @copy="copy"
      @check="check(opened!.rows, opened!.name)"
    />
    <div v-else-if="modal === 'remove' && pending" class="form-stack">
      <p>确认移除这份{{ pending.kind === 'record' ? '核对记录' : '收藏' }}吗？移除后无法恢复。</p>
      <div class="check-actions">
        <button class="btn" @click="modal = ''">取消</button>
        <button class="btn primary" @click="removePending">确认移除</button>
      </div>
    </div>
    <div v-else-if="modal === 'copy'" class="form-stack">
      <p>自动复制未获授权，请选中下方内容手动复制。</p>
      <textarea readonly :value="raw" rows="7" @focus="($event.target as HTMLTextAreaElement).select()" />
    </div>
  </ElDialog>
</template>
