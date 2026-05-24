<template>
    <div class="note">
      <div class="title">{{ t('notePanel.title') }}</div>
  
      <textarea v-model="note" :readonly="!props.editable"></textarea>
    </div>
  </template>
  
  <script setup lang="ts">
  import { computed } from 'vue'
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
  
  const note = computed({
    get: () => store.getSelectedTodo()?.note ?? store.getDayData().note,
    set: (val) => {
      if (!props.editable) return
      store.setNote(val)
    }
  })
  </script>
  
  <style scoped>
  .note {
    border: 1px solid #00ff9c;
    padding: 10px;
    box-shadow: 0 0 8px #00ff9c inset;
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }

  .title {
    flex: 0 0 auto;
    width: 100%;
  }
  
  textarea {
    flex: 1;
    width: 100%;
    height: auto;
    min-height: 0;
    max-width: 100%;
    resize: none;
    background: black;
    color: #00ff9c;
    border: 1px solid #00ff9c;
    padding: 8px 10px;
    outline: none;
    box-shadow: 0 0 6px rgba(0, 255, 156, 0.35) inset;
    box-sizing: border-box;
    display: block;
    margin: 8px auto 0;
  }

  textarea:read-only {
    opacity: 0.95;
  }
  </style>