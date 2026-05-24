<template>
    <div class="settings-page">
        <h3>{{ t('settings.title') }}</h3>
        <div class="card">
          <div class="label">{{ t('settings.languageTitle') }}</div>
          <div class="desc">{{ t('settings.languageDesc') }}</div>
          <div class="actions">
            <button class="pip-btn" :class="{ active: locale === 'zh' }" @click="changeLocale('zh')">
              {{ t('settings.chinese') }}
            </button>
            <button class="pip-btn" :class="{ active: locale === 'en' }" @click="changeLocale('en')">
              {{ t('settings.english') }}
            </button>
          </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { setLocale, type AppLocale } from '../i18n'

const { locale, t } = useI18n()
const localeValue = computed(() => locale.value as AppLocale)

const changeLocale = (next: AppLocale) => {
  if (localeValue.value === next) return
  setLocale(next)
}
</script>

<style scoped>
.settings-page {
  padding: 10px;
  color: #00ff9c;
}

.card {
  margin-top: 10px;
  border: 1px solid #00ff9c;
  box-shadow: 0 0 8px rgba(0, 255, 156, 0.35) inset;
  padding: 12px;
}

.label {
  font-size: 18px;
}

.desc {
  margin-top: 4px;
  opacity: 0.8;
}

.actions {
  margin-top: 10px;
  display: flex;
  gap: 8px;
}

.pip-btn {
  border: 1px solid #00ff9c;
  background: transparent;
  color: #00ff9c;
  padding: 8px 12px;
  cursor: pointer;
}

.pip-btn.active {
  background: rgba(0, 255, 156, 0.14);
  box-shadow: 0 0 6px rgba(0, 255, 156, 0.35) inset;
}
</style>