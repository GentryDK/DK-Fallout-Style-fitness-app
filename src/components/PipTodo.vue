<template>
    <div class="todo">
      <div class="title">{{ t('todo.title') }}</div>
  
      <div class="todo-list">
        <div
          v-for="(todoItem, i) in dayData.todos"
          :key="i"
          class="todo-row"
          :class="{ done: todoItem.done, selected: store.selectedTodoIndex === Number(i) }"
          @click="selectTodo(i)"
        >
          <button class="state-btn" @click.stop="toggle(i)" :disabled="!props.editable">
            {{ todoItem.done ? '[✔]' : '[ ]' }}
          </button>
          <span class="todo-text">{{ todoItem.text }}</span>
          <button
            v-if="props.editable && store.selectedTodoIndex === Number(i)"
            class="del-btn"
            @click.stop="remove(i)"
          >
            {{ t('common.delete') }}
          </button>
        </div>
      </div>
  
      <div v-if="props.editable" class="composer">
        <input v-model="text" @keyup.enter="add" :placeholder="t('todo.addPlaceholder')" />
        <button class="pip-btn" @click="add" :disabled="!text.trim()">{{ t('common.add') }}</button>
      </div>
    </div>
  </template>
  
  <script setup lang="ts">
  import { ref, computed } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useNoteStore } from '../stores/note'

  const props = withDefaults(
    defineProps<{
      editable?: boolean
    }>(),
    {
      editable: true
    }
  )
  
  const store = useNoteStore()
  const { t } = useI18n()
  const text = ref('')
  
  const dayData = computed(() => store.getDayData())

  const selectTodo = (i: number | string) => {
    store.setSelectedTodoIndex(Number(i))
  }
  
  const add = () => {
    if (!props.editable) return
    const v = text.value.trim()
    if (!v) return
    store.addTodo(v)
    text.value = ''
  }
  
  const toggle = (i: number | string) => {
    if (!props.editable) return
    store.toggleTodo(Number(i))
  }

  const remove = (i: number | string) => {
    if (!props.editable) return
    const idx = Number(i)
    store.removeTodo(idx)
  }
  </script>
  
  <style scoped>
  .todo {
    border: 1px solid #00ff9c;
    padding: 10px;
    box-shadow: 0 0 8px #00ff9c inset;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }
  
  .title {
    flex: 0 0 auto;
    margin-bottom: 6px;
  }
  
  .done {
    text-decoration: line-through;
    opacity: 0.6;
  }

  .todo-list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    padding-right: 4px;
  }

  .todo-row {
    display: flex;
    align-items: center;
    gap: 8px;
    border: 1px solid transparent;
    padding: 4px 6px;
    margin-bottom: 4px;
    cursor: pointer;
    min-width: 0;
  }

  .todo-row.selected {
    border-color: rgba(0, 255, 156, 0.55);
    box-shadow: 0 0 6px rgba(0, 255, 156, 0.28) inset;
    background: rgba(0, 255, 156, 0.08);
  }

  .state-btn {
    flex: 0 0 auto;
    border: 1px solid #00ff9c;
    background: transparent;
    color: #00ff9c;
    padding: 2px 6px;
    cursor: pointer;
  }

  .todo-text {
    flex: 1 1 0;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .del-btn {
    flex: 0 0 auto;
    border: 1px solid #00ff9c;
    background: rgba(0, 255, 156, 0.12);
    color: #00ff9c;
    padding: 2px 8px;
    cursor: pointer;
  }
  
  .composer {
    flex: 0 0 auto;
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 8px;
    min-width: 0;
  }

  input {
    flex: 1 1 0;
    min-width: 0;
    background: black;
    color: #00ff9c;
    border: 1px solid #00ff9c;
    padding: 8px 10px;
    outline: none;
    box-shadow: 0 0 6px rgba(0, 255, 156, 0.35) inset;
  }

  .pip-btn {
    flex: 0 0 auto;
    border: 1px solid #00ff9c;
    background: transparent;
    color: #00ff9c;
    padding: 8px 14px;
    letter-spacing: 1px;
    cursor: pointer;
    box-shadow: 0 0 6px rgba(0, 255, 156, 0.35) inset;
  }

  .pip-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .pip-btn:not(:disabled):hover {
    background: rgba(0, 255, 156, 0.12);
  }
  </style>