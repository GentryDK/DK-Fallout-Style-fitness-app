import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

// 跑步模式类型：
// target = 目标跑，用户设置目标公里数，达到后可自动完成。
// free = 自由跑，不限制目标距离，由用户手动结束。
type RunMode = 'target' | 'free'

// 单次运动记录的数据结构。
// Spot.vue 在 completeRun() 时会创建这类记录，并交给 store 持久化。
export type SportRecord = {
  // 本地生成的唯一 id，用于列表渲染或后续删除/编辑记录时定位。
  id: string
  // 运动归属日期，格式为 YYYY-MM-DD，用来按天分组和日历打卡。
  date: string
  // 本次运动模式：目标跑或自由跑。
  mode: RunMode
  // 本次运动距离，单位 km。
  distanceKm: number
  // 本次运动持续时间，单位秒。
  durationSec: number
  // 平均配速，单位 min/km。
  avgPaceMinPerKm: number
  // 目标跑的目标公里数；自由跑没有这个字段。
  targetKm?: number
  // 实际完成时间，ISO 字符串，用来记录精确完成时刻。
  finishedAt: string
}

// 获取今天的日期 key。统一使用 YYYY-MM-DD，方便和 recordsByDate、日历格子匹配。
function getTodayDate() {
  return new Date().toISOString().slice(0, 10)
}

// 把任意 Date 转成 YYYY-MM-DD。日历生成时会大量用到。
function toDateKey(d: Date) {
  return d.toISOString().slice(0, 10)
}

// Pinia setup store：集中管理 Spot 页面运动历史、选中日期和日历数据。
export const useSpotStore = defineStore('spot', () => {
  // localStorage 的存储 key。当前项目没有后端，所以运动记录保存在 WebView 本地。
  const STORAGE_KEY = 'pipboy_spot_v1'
  // 所有运动记录。新增记录会 unshift 到数组开头，让最新记录排在最前。
  const records = ref<SportRecord[]>([])
  // 历史面板当前选中的日期，默认选今天。
  const selectedDate = ref(getTodayDate())

  // 从 localStorage 恢复运动记录。
  // App 重启或 WebView 刷新后，Pinia 内存状态会丢失，所以初始化 store 时需要读取本地缓存。
  const loadFromStorage = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      // 只在结构符合预期时写入，避免脏数据导致页面崩溃。
      if (Array.isArray(parsed?.records)) {
        records.value = parsed.records
      }
      if (typeof parsed?.selectedDate === 'string') {
        selectedDate.value = parsed.selectedDate
      }
    } catch {
      // 本地缓存可能被手动修改或损坏；失败时忽略，让 App 使用空数据继续运行。
    }
  }

  // 把当前 store 状态写回 localStorage。
  // 每次新增记录或切换选中日期后调用，保证下次打开还能恢复。
  const saveToStorage = () => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          records: records.value,
          selectedDate: selectedDate.value
        })
      )
    } catch {
      // localStorage 可能因为容量、隐私模式等原因写入失败；这里不阻断主流程。
    }
  }

  // 设置历史面板选中的日期，并立即持久化。
  // 这样用户切换到某一天后，下次进入仍可恢复该日期。
  const setSelectedDate = (date: string) => {
    selectedDate.value = date
    saveToStorage()
  }

  // 新增一次运动记录。
  // Spot.vue 只传运动业务数据，store 在这里补齐 id 和 finishedAt。
  const addRecord = (payload: Omit<SportRecord, 'id' | 'finishedAt'>) => {
    const record: SportRecord = {
      ...payload,
      // 简单本地 id：时间戳 + 随机后缀，足够用于本地记录列表。
      id: `${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
      finishedAt: new Date().toISOString()
    }
    records.value.unshift(record)
    saveToStorage()
    return record
  }

  // 按日期分组后的运动记录。
  // 结构示例：{ "2026-05-24": [record1, record2] }
  // Step.vue 的 workout 面板和历史面板都可以通过这个结构快速拿到某天数据。
  const recordsByDate = computed(() => {
    return records.value.reduce<Record<string, SportRecord[]>>((acc, record) => {
      if (!acc[record.date]) acc[record.date] = []
      acc[record.date].push(record)
      return acc
    }, {})
  })

  // 当前选中日期的记录列表。
  // 如果当天没有记录，返回空数组，方便模板直接 v-for。
  const selectedDateRecords = computed(() => recordsByDate.value[selectedDate.value] ?? [])

  // 已经完成过运动打卡的日期集合。
  // 日历组件可以用这个 Set 判断某一天是否需要高亮。
  const checkedInDates = computed(() => {
    const set = new Set<string>()
    records.value.forEach((r) => set.add(r.date))
    return set
  })

  // 生成当前月份日历格子。
  // 返回固定 42 个格子，包含上个月补位、本月日期和下个月补位，适合渲染 6 行日历。
  const monthDays = computed(() => {
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth()
    // 当前月第一天和最后一天，用来计算本月天数和前置补位。
    const first = new Date(year, month, 1)
    const last = new Date(year, month + 1, 0)
    const result: Array<{ date: string; day: number; inMonth: boolean }> = []

    // leading 表示本月 1 号前面需要补几个上个月的日期。
    const leading = first.getDay()
    for (let i = leading; i > 0; i -= 1) {
      const d = new Date(year, month, 1 - i)
      result.push({ date: toDateKey(d), day: d.getDate(), inMonth: false })
    }
    // 写入本月所有日期。
    for (let d = 1; d <= last.getDate(); d += 1) {
      const current = new Date(year, month, d)
      result.push({ date: toDateKey(current), day: d, inMonth: true })
    }
    // trailing 用下个月日期补齐剩余格子，让日历布局稳定。
    const trailing = 42 - result.length
    for (let i = 1; i <= trailing; i += 1) {
      const d = new Date(year, month + 1, i)
      result.push({ date: toDateKey(d), day: d.getDate(), inMonth: false })
    }

    // month 使用 JS 的 0-11 月索引，展示时如果需要自然月份要 +1。
    return {
      year,
      month,
      days: result
    }
  })

  // store 创建时立即从 localStorage 恢复历史记录。
  loadFromStorage()

  // 暴露给组件使用的状态、派生数据和操作方法。
  return {
    records,
    selectedDate,
    recordsByDate,
    selectedDateRecords,
    checkedInDates,
    monthDays,
    setSelectedDate,
    addRecord
  }
})
