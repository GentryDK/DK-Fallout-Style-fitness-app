<template>
    <div class="note-page">
  
      <!-- 日历 -->
      <PipCalendar />
  
      <!-- 下半部分 -->
      <div class="bottom">
        <PipTodo :editable="isEditMode" />
        <PipNote :editable="isEditMode" />
      </div>

      <div class="daily-setting">
        <button class="pip-btn" @click="showSettingModal = true">{{ t('note.openRule') }}</button>
        <button class="pip-btn" @click="toggleEditMode">
          {{ isEditMode ? t('common.done') : t('note.editDailyTask') }}
        </button>
      </div>
      
      <!--
            <div class="bottom-media pipboy-shader">
        <img :src="pipboyMa" alt="pipboy media" class="pipboy-shader__media" />
      </div>
      -->

      <DailyTaskModal
        :open="showSettingModal"
        :rules="store.recurringRules"
        @close="closeModal"
        @save="saveTemplate"
        @delete-rule="removeTemplate"
      />
  
    </div>
  </template>
  
  <script setup lang="ts">
  import { ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import PipCalendar from '../components/PipCalendar.vue'
  import PipTodo from '../components/PipTodo.vue'
  import PipNote from '../components/PipNote.vue'
  import DailyTaskModal from '../components/DailyTaskModal.vue'
  import { useNoteStore } from '../stores/note'

  const store = useNoteStore()
  const { t } = useI18n()
  const showSettingModal = ref(false)
  const isEditMode = ref(false)

  const closeModal = () => {
    showSettingModal.value = false
  }

  const saveTemplate = (payload: {
    todo: string
    note: string
    schedule: { type: 'daily' } | { type: 'weekly'; days: number[] }
  }) => {
    store.addRecurringRule(payload)
  }

  const removeTemplate = (ruleId: string) => {
    store.removeRecurringRule(ruleId)
  }

  const toggleEditMode = () => {
    isEditMode.value = !isEditMode.value
  }
  </script>
  
  <style scoped>
  .note-page {
    padding: 10px;
    color: #00ff9c;
    font-family: "Courier New", monospace;
  }
  
  /* 下半部分 */
  .bottom {
    margin-top: 10px;
    display: flex;
    gap: 10px;
    align-items: stretch;
    height: 180px;
    min-width: 0;
  }

  .bottom > :deep(*) {
    flex: 0 0 calc((100% - 10px) / 2);
    width: calc((100% - 10px) / 2);
    min-width: 0;
    max-width: calc((100% - 10px) / 2);
  }

  .daily-setting {
    margin-top: 12px;
    display: flex;
    justify-content: center;
  }

  .pip-btn {
    margin: 0 10px;
    border: 1px solid #00ff9c;
    background: transparent;
    color: #00ff9c;
    padding: 8px 16px;
    letter-spacing: 1px;
    cursor: pointer;
    box-shadow: 0 0 6px rgba(0, 255, 156, 0.35) inset;
  }

  .pip-btn:hover {
    background: rgba(0, 255, 156, 0.12);
  }

  .pip-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .pip-btn.ghost {
    opacity: 0.8;
  }

  .bottom-media {
    display: block;
    margin: 12px auto 0;
    width: 50%;
  }
  </style>