import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

function getToday() {
  const d = new Date()
  return d.toISOString().slice(0, 10)
}

type TodoItem = {
  text: string
  done: boolean
  note?: string
  sourceRuleId?: string
}

type DayData = {
  todos: TodoItem[]
  note: string
  noteSourceRuleId?: string
  appliedRuleIds?: string[]
}

type RuleSchedule =
  | { type: 'daily' }
  | { type: 'weekly'; days: number[] }

type RecurringRule = {
  id: string
  todo: string
  note: string
  schedule: RuleSchedule
  createdAt: string
}

export const useNoteStore = defineStore('note', () => {
  const STORAGE_KEY = 'pipboy_notes_v1'

  const currentDate = ref(getToday())
  const selectedTodoIndex = ref<number | null>(null)

  const data = ref<Record<string, DayData>>({})
  const recurringRules = ref<RecurringRule[]>([])

  const getWeekDay = (date: string) => {
    const d = new Date(`${date}T00:00:00`)
    return d.getDay()
  }

  const normalizeSchedule = (schedule: unknown): RuleSchedule => {
    if (schedule === 'daily') return { type: 'daily' }
    if (schedule === 'weekdays') return { type: 'weekly', days: [1, 2, 3, 4, 5] }
    if (
      schedule &&
      typeof schedule === 'object' &&
      (schedule as { type?: string }).type === 'weekly' &&
      Array.isArray((schedule as { days?: unknown[] }).days)
    ) {
      const days = (schedule as { days: unknown[] }).days
        .map((d) => Number(d))
        .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
      return { type: 'weekly', days: Array.from(new Set(days)).sort((a, b) => a - b) }
    }
    return { type: 'daily' }
  }

  const ensureDayData = (date: string) => {
    if (!data.value[date]) {
      data.value[date] = {
        todos: [],
        note: '',
        noteSourceRuleId: undefined,
        appliedRuleIds: []
      }
    }
    if (!Array.isArray(data.value[date].appliedRuleIds)) {
      data.value[date].appliedRuleIds = []
    }
    data.value[date].todos.forEach((todo) => {
      if (typeof todo.note !== 'string') {
        todo.note = ''
      }
    })
    return data.value[date]
  }

  const ruleMatchesDate = (rule: RecurringRule, date: string) => {
    if (rule.schedule.type === 'daily') return true
    if (rule.schedule.type === 'weekly') {
      return rule.schedule.days.includes(getWeekDay(date))
    }
    return false
  }

  const applyRulesForDate = (date: string) => {
    const dayData = ensureDayData(date)
    recurringRules.value.forEach((rule) => {
      if (!ruleMatchesDate(rule, date)) return
      if (dayData.appliedRuleIds?.includes(rule.id)) return

      if (rule.todo.trim()) {
        dayData.todos.push({
          text: rule.todo.trim(),
          done: false,
          note: rule.note.trim(),
          sourceRuleId: rule.id
        })
      }
      if (rule.note.trim() && !dayData.note.trim()) {
        dayData.note = rule.note.trim()
        dayData.noteSourceRuleId = rule.id
      }
      dayData.appliedRuleIds?.push(rule.id)
    })
  }

  const loadFromStorage = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.currentDate === 'string') {
          currentDate.value = parsed.currentDate
        }
        if (parsed.data && typeof parsed.data === 'object') {
          data.value = parsed.data
        }
        if (Array.isArray(parsed.recurringRules)) {
          recurringRules.value = parsed.recurringRules.map((r: any) => ({
            ...r,
            schedule: normalizeSchedule(r.schedule)
          }))
        }
      }
    } catch {
      // ignore corrupted storage
    }
  }

  const saveToStorage = () => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          currentDate: currentDate.value,
          data: data.value,
          recurringRules: recurringRules.value
        })
      )
    } catch {
      // ignore quota / private mode / etc.
    }
  }

  const setDate = (date: string) => {
    currentDate.value = date
    applyRulesForDate(date)
    selectedTodoIndex.value = null
  }

  const getDayData = () => {
    applyRulesForDate(currentDate.value)
    return ensureDayData(currentDate.value)
  }

  const addTodo = (text: string) => {
    const todos = getDayData().todos
    todos.push({ text, done: false, note: '' })
    selectedTodoIndex.value = todos.length - 1
  }

  const setSelectedTodoIndex = (index: number | null) => {
    const todos = getDayData().todos
    if (index == null || index < 0 || index >= todos.length) {
      selectedTodoIndex.value = null
      return
    }
    selectedTodoIndex.value = index
  }

  const getSelectedTodo = () => {
    const todos = getDayData().todos
    if (!todos.length) {
      selectedTodoIndex.value = null
      return null
    }
    if (selectedTodoIndex.value == null || selectedTodoIndex.value < 0 || selectedTodoIndex.value >= todos.length) {
      selectedTodoIndex.value = 0
    }
    return todos[selectedTodoIndex.value]
  }

  const toggleTodo = (index: number) => {
    const todo = getDayData().todos[index]
    if (!todo) return
    todo.done = !todo.done
  }

  const removeTodo = (index: number) => {
    const todos = getDayData().todos
    if (index < 0 || index >= todos.length) return
    todos.splice(index, 1)
    if (!todos.length) {
      selectedTodoIndex.value = null
    } else if (selectedTodoIndex.value != null && selectedTodoIndex.value >= todos.length) {
      selectedTodoIndex.value = todos.length - 1
    }
  }

  const setNote = (text: string) => {
    const dayData = getDayData()
    const selectedTodo = getSelectedTodo()
    if (selectedTodo) {
      selectedTodo.note = text
      return
    }
    dayData.note = text
    // 用户手动编辑后，清除规则来源，避免误删
    dayData.noteSourceRuleId = undefined
  }

  const addRecurringRule = (payload: {
    todo: string
    note: string
    schedule: RuleSchedule
  }) => {
    const todo = payload.todo.trim()
    const note = payload.note.trim()
    if (!todo && !note) return
    recurringRules.value.push({
      id: `${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
      todo,
      note,
      schedule: normalizeSchedule(payload.schedule),
      createdAt: new Date().toISOString()
    })
    applyRulesForDate(currentDate.value)
  }

  const removeRecurringRule = (ruleId: string) => {
    recurringRules.value = recurringRules.value.filter((r) => r.id !== ruleId)
    Object.values(data.value).forEach((day) => {
      day.todos = day.todos.filter((t) => t.sourceRuleId !== ruleId)
      if (day.noteSourceRuleId === ruleId) {
        day.note = ''
        day.noteSourceRuleId = undefined
      }
      day.appliedRuleIds = (day.appliedRuleIds ?? []).filter((id) => id !== ruleId)
    })
  }

  const getTodosByDate = (date: string) => {
    applyRulesForDate(date)
    return ensureDayData(date).todos
  }

  const getTodayTodos = () => getTodosByDate(getToday())

  loadFromStorage()
  applyRulesForDate(currentDate.value)
  watch([data, currentDate, recurringRules], saveToStorage, { deep: true })

  return {
    currentDate,
    selectedTodoIndex,
    data,
    recurringRules,
    setDate,
    getDayData,
    addTodo,
    setSelectedTodoIndex,
    getSelectedTodo,
    toggleTodo,
    removeTodo,
    setNote,
    addRecurringRule,
    removeRecurringRule,
    getTodosByDate,
    getTodayTodos
  }
})