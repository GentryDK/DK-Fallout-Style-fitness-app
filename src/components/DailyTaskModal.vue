<template>
  <div v-if="props.open" class="modal-mask" @click.self="emit('close')">
    <div class="modal-card">
      <div class="modal-title">{{ t('dailyTask.title') }}</div>

      <label class="field-label">{{ t('dailyTask.todo') }}</label>
      <input v-model="todo" class="field-input" :placeholder="t('dailyTask.todoPlaceholder')" />

      <label class="field-label">{{ t('dailyTask.note') }}</label>
      <textarea v-model="note" class="field-textarea" :placeholder="t('dailyTask.notePlaceholder')"></textarea>

      <label class="field-label">{{ t('dailyTask.scheduleRule') }}</label>
      <div class="schedule-row">
        <button class="schedule-btn" :class="{ active: mode === 'daily' }" @click="mode = 'daily'">
          {{ t('dailyTask.daily') }}
        </button>
        <button class="schedule-btn" :class="{ active: mode === 'weekly' }" @click="mode = 'weekly'">
          {{ t('dailyTask.weekly') }}
        </button>
      </div>

      <div v-if="mode === 'weekly'" class="weekday-grid">
        <button
          v-for="d in weekOptions"
          :key="d.value"
          class="weekday-chip"
          :class="{ active: selectedDays.includes(d.value) }"
          @click="toggleDay(d.value)"
        >
          {{ d.label }}
        </button>
      </div>

      <div class="modal-actions">
        <button class="pip-btn ghost" @click="emit('close')">{{ t('common.cancel') }}</button>
        <button class="pip-btn" :disabled="!canSave" @click="onSave">{{ t('common.save') }}</button>
      </div>

      <div class="rule-list">
        <div class="field-label">{{ t('dailyTask.configuredTasks') }}</div>
        <div v-if="props.rules.length === 0" class="empty-tip">{{ t('dailyTask.emptyRule') }}</div>
        <div v-for="rule in props.rules" :key="rule.id" class="rule-item">
          <div class="rule-main">
            <div class="rule-todo">{{ rule.todo || t('dailyTask.emptyTodo') }}</div>
            <div class="rule-meta">{{ formatSchedule(rule.schedule) }}</div>
          </div>
          <button class="del-btn" @click="emit('delete-rule', rule.id)">{{ t('common.delete') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  open: boolean
  rules: Array<{
    id: string
    todo: string
    note: string
    schedule: { type: 'daily' } | { type: 'weekly'; days: number[] }
  }>
}>()

const emit = defineEmits<{
  close: []
  save: [payload: { todo: string; note: string; schedule: { type: 'daily' } | { type: 'weekly'; days: number[] } }]
  'delete-rule': [ruleId: string]
}>()

const todo = ref('')
const note = ref('')
const mode = ref<'daily' | 'weekly'>('daily')
const selectedDays = ref<number[]>([1, 2, 3, 4, 5])
const { t, tm } = useI18n()

const weekOptions = computed(() => [
  { label: t('calendar.week.0'), value: 0 },
  { label: t('calendar.week.1'), value: 1 },
  { label: t('calendar.week.2'), value: 2 },
  { label: t('calendar.week.3'), value: 3 },
  { label: t('calendar.week.4'), value: 4 },
  { label: t('calendar.week.5'), value: 5 },
  { label: t('calendar.week.6'), value: 6 }
])

const canSave = computed(() => {
  const hasContent = todo.value.trim() || note.value.trim()
  if (!hasContent) return false
  if (mode.value === 'daily') return true
  return selectedDays.value.length > 0
})

const toggleDay = (day: number) => {
  if (selectedDays.value.includes(day)) {
    selectedDays.value = selectedDays.value.filter((d) => d !== day)
  } else {
    selectedDays.value = [...selectedDays.value, day].sort((a, b) => a - b)
  }
}

const resetForm = () => {
  todo.value = ''
  note.value = ''
  mode.value = 'daily'
  selectedDays.value = [1, 2, 3, 4, 5]
}

const onSave = () => {
  if (!canSave.value) return
  emit('save', {
    todo: todo.value,
    note: note.value,
    schedule:
      mode.value === 'daily'
        ? { type: 'daily' }
        : { type: 'weekly', days: [...selectedDays.value] }
  })
  resetForm()
  emit('close')
}

const formatSchedule = (schedule: { type: 'daily' } | { type: 'weekly'; days: number[] }) => {
  if (schedule.type === 'daily') return t('dailyTask.daily')
  const labels = tm('dailyTask.weekDays') as string[]
  return `${t('dailyTask.everyWeek')} ${schedule.days.map((d) => labels[d]).join(' / ')}`
}

watch(
  () => props.open,
  (open) => {
    if (open) resetForm()
  }
)
</script>

<style scoped>
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.65);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.modal-card {
  width: min(92vw, 460px);
  border: 1px solid #00ff9c;
  background: #030705;
  box-shadow: 0 0 12px rgba(0, 255, 156, 0.25), 0 0 12px rgba(0, 255, 156, 0.2) inset;
  padding: 12px;
}

.modal-title {
  letter-spacing: 1px;
  margin-bottom: 10px;
  text-shadow: 0 0 6px #00ff9c;
}

.field-label {
  display: block;
  margin: 8px 0 6px;
}

.field-input,
.field-textarea {
  width: 100%;
  box-sizing: border-box;
  background: black;
  border: 1px solid #00ff9c;
  color: #00ff9c;
  padding: 8px 10px;
  outline: none;
  box-shadow: 0 0 6px rgba(0, 255, 156, 0.35) inset;
}

.field-textarea {
  min-height: 92px;
  resize: vertical;
}

.schedule-row {
  display: flex;
  gap: 8px;
}

.schedule-btn,
.weekday-chip {
  border: 1px solid #00ff9c;
  background: transparent;
  color: #00ff9c;
  padding: 8px;
  cursor: pointer;
}

.schedule-btn {
  flex: 1;
}

.schedule-btn.active,
.weekday-chip.active {
  background: rgba(0, 255, 156, 0.14);
  box-shadow: 0 0 6px rgba(0, 255, 156, 0.32) inset;
}

.weekday-grid {
  margin-top: 8px;
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;
}

.modal-actions {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.rule-list {
  margin-top: 14px;
  border-top: 1px solid rgba(0, 255, 156, 0.35);
  padding-top: 10px;
}

.empty-tip {
  opacity: 0.75;
  font-size: 13px;
}

.rule-item {
  margin-top: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border: 1px solid rgba(0, 255, 156, 0.4);
  padding: 6px 8px;
}

.rule-main {
  min-width: 0;
}

.rule-todo {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rule-meta {
  margin-top: 2px;
  font-size: 12px;
  opacity: 0.85;
}

.del-btn {
  border: 1px solid #00ff9c;
  background: rgba(0, 255, 156, 0.14);
  color: #00ff9c;
  padding: 6px 10px;
  cursor: pointer;
  white-space: nowrap;
}

.pip-btn {
  border: 1px solid #00ff9c;
  background: transparent;
  color: #00ff9c;
  padding: 8px 16px;
  letter-spacing: 1px;
  cursor: pointer;
  box-shadow: 0 0 6px rgba(0, 255, 156, 0.35) inset;
}

.pip-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pip-btn.ghost {
  opacity: 0.8;
}

@media (max-width: 640px) {
  .modal-mask {
    align-items: flex-end;
  }

  .modal-card {
    width: 100%;
    border-left: none;
    border-right: none;
    border-bottom: none;
    border-radius: 10px 10px 0 0;
    padding-bottom: 20px;
  }
}
</style>
