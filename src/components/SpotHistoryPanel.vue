<template>
  <div class="history-page">
    <button class="pip-btn back-btn" @click="emit('back')">{{ t('spotHistory.backToTraining') }}</button>

    <div class="panel calendar">
      <div class="panel-title">{{ t('spotHistory.calendarTitle') }}</div>
      <div class="month-title">{{ monthTitle }}</div>
      <div class="week-header">
        <span v-for="w in weekLabels" :key="w">{{ w }}</span>
      </div>
      <div class="days-grid">
        <button
          v-for="day in monthData.days"
          :key="day.date"
          class="day-cell"
          :class="{
            muted: !day.inMonth,
            checked: checkedInDates.has(day.date),
            selected: day.date === selectedDate
          }"
          @click="setSelectedDate(day.date)"
        >
          {{ day.day }}
        </button>
      </div>
      <div class="checked-count">{{ t('spotHistory.checkedCount') }}: {{ checkedInDates.size }}</div>
    </div>

    <div class="panel history">
      <div class="panel-title">{{ t('spotHistory.historyTitle') }} {{ selectedDate }}</div>
      <div v-if="selectedRecords.length === 0" class="empty-tip">{{ t('spotHistory.noRecord') }}</div>
      <div v-for="item in selectedRecords" :key="item.id" class="history-item">
        <div class="history-main">
          <div>{{ item.mode === 'target' ? t('spot.targetRun') : t('spot.freeRun') }}</div>
          <div class="history-sub">
            {{ item.distanceKm.toFixed(2) }} km / {{ formatDuration(item.durationSec) }} /
            {{ formatPace(item.avgPaceMinPerKm) }}
          </div>
        </div>
        <div v-if="item.mode === 'target' && item.targetKm" class="history-target">
          {{ t('spotHistory.targetLabel') }} {{ item.targetKm.toFixed(1) }} {{ t('spot.kmUnit') }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSpotStore } from '../stores/spot'

const emit = defineEmits<{
  back: []
}>()

const store = useSpotStore()
const { t } = useI18n()
const weekLabels = computed(() => [
  t('calendar.week.0'),
  t('calendar.week.1'),
  t('calendar.week.2'),
  t('calendar.week.3'),
  t('calendar.week.4'),
  t('calendar.week.5'),
  t('calendar.week.6')
])

const checkedInDates = computed(() => store.checkedInDates)
const selectedRecords = computed(() => store.selectedDateRecords)
const monthData = computed(() => store.monthDays)
const selectedDate = computed(() => store.selectedDate)
const monthTitle = computed(() => `${monthData.value.year} / ${monthData.value.month + 1}`)

function setSelectedDate(date: string) {
  store.setSelectedDate(date)
}

function formatDuration(sec: number) {
  const s = Math.max(0, Math.floor(sec))
  const hh = String(Math.floor(s / 3600)).padStart(2, '0')
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

function formatPace(minPerKm: number) {
  if (!Number.isFinite(minPerKm) || minPerKm <= 0) return '--'
  const whole = Math.floor(minPerKm)
  const sec = Math.round((minPerKm - whole) * 60)
  return `${whole}:${String(sec).padStart(2, '0')} /km`
}
</script>

<style scoped>
.history-page {
  display: grid;
  gap: 10px;
}

.panel {
  border: 1px solid #00ff9c;
  box-shadow: 0 0 8px rgba(0, 255, 156, 0.35) inset;
  background: rgba(0, 255, 156, 0.03);
  padding: 10px;
}

.panel-title {
  margin-bottom: 8px;
  letter-spacing: 1px;
}

.pip-btn,
.day-cell {
  border: 1px solid #00ff9c;
  background: transparent;
  color: #00ff9c;
  cursor: pointer;
}

.pip-btn {
  padding: 8px 14px;
}

.back-btn {
  justify-self: start;
}

.month-title {
  margin-bottom: 8px;
}

.week-header,
.days-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;
}

.week-header {
  margin-bottom: 6px;
  opacity: 0.8;
  font-size: 12px;
}

.day-cell {
  min-height: 34px;
}

.day-cell.muted {
  opacity: 0.4;
}

.day-cell.checked {
  box-shadow: 0 0 6px rgba(0, 255, 156, 0.45) inset;
  background: rgba(0, 255, 156, 0.12);
}

.day-cell.selected {
  outline: 1px solid #00ff9c;
}

.checked-count {
  margin-top: 8px;
}

.empty-tip {
  opacity: 0.75;
}

.history-item {
  margin-top: 8px;
  border: 1px solid rgba(0, 255, 156, 0.4);
  padding: 8px;
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.history-sub {
  margin-top: 2px;
  font-size: 12px;
  opacity: 0.85;
}

.history-target {
  font-size: 12px;
  opacity: 0.9;
  white-space: nowrap;
}
</style>
