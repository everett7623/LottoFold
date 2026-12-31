import { onUnmounted, shallowRef } from 'vue'
import { ElMessage } from 'element-plus/es/components/message/index'
import { asText, clone, isCollection, isRecord, type Collection, type RecordEntry } from './model'
import type { PickSet } from './engine'

export function feedback(message: string) {
  ElMessage.closeAll('success')
  ElMessage({ type: 'success', message, duration: 1500 })
}

function localList<T>(key: string, valid: (v: T) => boolean) {
  const items = shallowRef<T[]>([])
  let sessionOnly = false
  // 存储不可用或格式异常时保留原始数据，不使用空列表覆盖。
  function refresh() {
    if (sessionOnly) return
    try {
      const data: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
      if (!Array.isArray(data) || !data.every(valid)) throw new Error('记录格式异常')
      items.value = data
    } catch {
      sessionOnly = true
      ElMessage.warning('本地记录无法读取，已保留原数据。新变更仅在当前页面有效')
    }
  }
  function update(change: (data: T[]) => T[], message: string) {
    refresh()
    items.value = change(items.value)
    if (!sessionOnly) {
      try {
        localStorage.setItem(key, JSON.stringify(items.value))
        feedback(message)
        return
      } catch {
        sessionOnly = true
      }
    }
    ElMessage.warning('未能写入浏览器存储，本次变更仅在当前页面有效')
  }
  function sync(e: StorageEvent) {
    if (e.key === key || e.key === null) refresh()
  }
  refresh()
  window.addEventListener('storage', sync)
  onUnmounted(() => window.removeEventListener('storage', sync))
  return { items, update, refresh }
}
function tag() {
  const now = new Date()
  return {
    date: now.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }),
    id: now.getTime().toString(36) + '-' + Math.random().toString(36).slice(2, 9),
  }
}

export function useLibrary() {
  const favorites = localList<Collection>('lottofold.saved.v1', isCollection)
  const history = localList<RecordEntry>('lottofold.records.v1', isRecord)
  const collections = favorites.items,
    records = history.items

  function find(rows: PickSet[], pool = false) {
    const key = asText(rows)
    return collections.value.find((c) => !!c.pool === pool && asText(c.rows) === key)
  }
  function remove(id: string, kind: 'record' | 'collection') {
    if (kind === 'record') {
      history.update((data) => data.filter((r) => r.id !== id), '已移除核对记录')
    } else {
      favorites.update((data) => data.filter((r) => r.id !== id), '已取消收藏')
    }
  }
  function save(name: string, rows: PickSet[], pool = false) {
    favorites.refresh()
    const old = find(rows, pool)
    if (old) {
      remove(old.id, 'collection')
      return
    }
    favorites.update((data) => [{ ...tag(), name, rows: rows.map(clone), pool }, ...data], '已存入我的收藏')
  }
  function record(name: string, rows: PickSet[], draw: PickSet, lucky: boolean) {
    const entry = { ...tag(), name, rows: rows.map(clone), draw: clone(draw), lucky }
    history.update((data) => [entry, ...data], '已保存到战绩与复盘')
    return entry
  }
  return { collections, records, find, remove, save, record }
}
