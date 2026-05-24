<template>
    <div class="calendar">
      <div class="header">
        <div class="month-title">{{ title }}</div>
        <div class="months">
          <button
            v-for="m in 12"
            :key="m"
            class="month-chip"
            :class="{ active: m - 1 === month }"
            @click="setMonth(m - 1)"
          >
            {{ String(m).padStart(2, '0') }}
          </button>
        </div>
      </div>

      <!-- 星期 -->
      <div class="week">
        <span v-for="d in weekList" :key="d">{{ d }}</span>
      </div>
  
      <!-- 日期 -->
      <div class="days">
        <div
          v-for="(day, i) in days"
          :key="i"
          class="day"
          :class="{ active: isActive(day), marked: hasTodo(day) }"
          @click="selectDay(day)"
        >
          {{ day || '' }}
        </div>
      </div>

      <div class="nav">
        <button class="pip-btn" @click="prevMonth">◀</button>
        <button class="pip-btn" @click="nextMonth">▶</button>
      </div>
    </div>
  </template>
  
  <script setup lang="ts">
  import { computed, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useNoteStore } from '../stores/note'
  
  const store = useNoteStore()
  
  const parseYMD = (ymd: string) => {
    const [y, m] = ymd.split('-').map((x) => Number(x))
    if (!y || !m) return null
    return { y, m: m - 1 }
  }

  const init = parseYMD(store.currentDate)
  const year = ref(init?.y ?? new Date().getFullYear())
  const month = ref(init?.m ?? new Date().getMonth())
  const { t } = useI18n()
  
  const weekList = computed(() => [
    t('calendar.week.0'),
    t('calendar.week.1'),
    t('calendar.week.2'),
    t('calendar.week.3'),
    t('calendar.week.4'),
    t('calendar.week.5'),
    t('calendar.week.6')
  ])
  
  const title = computed(() => {
    const m = String(month.value + 1).padStart(2, '0')
    return `${year.value}-${m}`
  })

  const days = computed(() => {
    const daysInMonth = new Date(year.value, month.value + 1, 0).getDate()
    const firstDay = (new Date(year.value, month.value, 1).getDay()) % 7
    const out: any[] = []
    for (let i = 0; i < firstDay; i++) out.push(null)
    for (let d = 1; d <= daysInMonth; d++) out.push(d)
    return out
  })
  
  const formatDate = (day:number) => {
    const m = String(month.value + 1).padStart(2, '0')
    const d = String(day).padStart(2, '0')
    return `${year.value}-${m}-${d}`
  }
  
  const selectDay = (day:number) => {
    if (!day) return
    store.setDate(formatDate(day))
  }
  
  const clampSelectedDay = () => {
    const parts = store.currentDate.split('-')
    const d = Number(parts[2] || 1) || 1
    const last = new Date(year.value, month.value + 1, 0).getDate()
    const safe = Math.min(Math.max(1, d), last)
    store.setDate(formatDate(safe))
  }

  const setMonth = (m: number) => {
    month.value = m
    clampSelectedDay()
  }

  const prevMonth = () => {
    if (month.value === 0) {
      month.value = 11
      year.value -= 1
    } else {
      month.value -= 1
    }
    clampSelectedDay()
  }

  const nextMonth = () => {
    if (month.value === 11) {
      month.value = 0
      year.value += 1
    } else {
      month.value += 1
    }
    clampSelectedDay()
  }
  
  const isActive = (day:number) => {
    if (!day) return false
    return store.currentDate === formatDate(day)
  }

  const hasTodo = (day: number) => {
    if (!day) return false
    const dayData = store.data[formatDate(day)]
    return Array.isArray(dayData?.todos) && dayData.todos.length > 0
  }

  watch(
    () => store.currentDate,
    (v) => {
      const p = parseYMD(v)
      if (!p) return
      if (p.y !== year.value) year.value = p.y
      if (p.m !== month.value) month.value = p.m
    }
  )
  </script>
  
  <style scoped>
  .calendar {
    border: 1px solid #00ff9c;
    padding: 10px;
    box-shadow: 0 0 8px #00ff9c inset;
  }
  
  .header {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 6px;
  }

  .month-title {
    letter-spacing: 1px;
    text-shadow: 0 0 6px #00ff9c;
  }

  .months {
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    gap: 4px;
  }

  .month-chip {
    border: 1px solid #00ff9c;
    background: transparent;
    color: #00ff9c;
    padding: 4px 0;
    cursor: pointer;
    box-shadow: 0 0 6px rgba(0, 255, 156, 0.25) inset;
    font-size: 12px;
  }

  .month-chip.active {
    background: rgba(0,255,156,0.18);
    box-shadow: 0 0 8px rgba(0, 255, 156, 0.55);
  }

  .week {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
    margin: 5px 0 0 0;
  }

  .week span {
    text-align: center;
    padding: 6px 0;
    border-bottom: 1px solid rgba(0, 255, 156, 0.35);
  }
  
  .days {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
  }
  
  .day {
    text-align: center;
    padding: 6px;
    cursor: pointer;
    min-height: 32px;
    box-sizing: border-box;
    border: 1px solid transparent;
  }
  
  .day.active {
    background: rgba(0,255,156,0.2);
    box-shadow: 0 0 6px #00ff9c;
    border-color: rgba(0, 255, 156, 0.7);
  }

  .day.marked {
    background: rgba(0, 255, 156, 0.08);
    box-shadow: 0 0 7px rgba(0, 255, 156, 0.35) inset;
    border-color: rgba(0, 255, 156, 0.35);
  }

  .nav {
    margin-top: 10px;
    display: flex;
    justify-content: space-between;
    gap: 8px;
  }

  .pip-btn {
    flex: 1;
    border: 1px solid #00ff9c;
    background: transparent;
    color: #00ff9c;
    padding: 8px 14px;
    letter-spacing: 1px;
    cursor: pointer;
    box-shadow: 0 0 6px rgba(0, 255, 156, 0.35) inset;
  }

  .pip-btn:hover {
    background: rgba(0, 255, 156, 0.12);
  }
  </style>