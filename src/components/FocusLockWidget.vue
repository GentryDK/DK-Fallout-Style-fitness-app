<template>
  <div>
    <div v-if="showFocusModal" class="modal-mask" @click.self="showFocusModal = false">
      <div class="modal-card">
        <div class="modal-title">{{ t('focus.lockTitle') }}</div>
        <div class="field-row">
          <label>{{ t('focus.lockMinutes') }}</label>
          <input v-model.number="focusMinutes" type="number" min="1" class="field-input" />
        </div>
        <div class="modal-actions">
          <button class="pip-btn ghost" @click="showFocusModal = false">{{ t('common.cancel') }}</button>
          <button class="pip-btn" @click="confirmFocusLock">{{ t('focus.confirmLock') }}</button>
        </div>
      </div>
    </div>

    <div v-if="focusLockActive" class="focus-lock">
      <div class="focus-title">{{ t('focus.runningTitle') }}</div>
      <div class="focus-time">{{ formatCountdown(focusRemainSec) }}</div>
      <div class="focus-tip">{{ t('focus.runningTip') }}</div>
      <button class="pip-btn ghost" @click="exitFocusLock">{{ t('focus.exitLock') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { CapacitorPedometer } from '@capgo/capacitor-pedometer'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocalStorageNumber } from '../composables/useLocalStorageNumber'

const emit = defineEmits<{
  'panel-change': [payload: { value: string; desc: string }]
}>()

const focusMinutes = useLocalStorageNumber({
  key: 'pipboy_focus_minutes_v1',
  defaultValue: 45,
  min: 1,
  max: 360,
  precision: 0
})
const { t } = useI18n()

const showFocusModal = ref(false)
const focusLockActive = ref(false)
const focusRemainSec = ref(0)
let focusTimerId: number | null = null

const panelValue = computed(() => (focusLockActive.value ? formatCountdown(focusRemainSec.value) : `${focusMinutes.value}m`))
const panelDesc = computed(() =>
  focusLockActive.value ? t('step.focusRunningDesc') : t('step.focusDesc')
)

function open() {
  showFocusModal.value = true
}

const confirmFocusLock = async () => {
  if (!focusMinutes.value || focusMinutes.value <= 0) return
  showFocusModal.value = false
  focusLockActive.value = true
  focusRemainSec.value = focusMinutes.value * 60

  try {
    await CapacitorPedometer.getMeasurement()
  } catch {
    // permission failure should not block focus lock
  }

  if (focusTimerId != null) window.clearInterval(focusTimerId)
  focusTimerId = window.setInterval(() => {
    focusRemainSec.value -= 1
    if (focusRemainSec.value <= 0) {
      exitFocusLock()
      ringAlarm(t('focus.finished'))
    }
  }, 1000)
}

const exitFocusLock = () => {
  focusLockActive.value = false
  focusRemainSec.value = 0
  if (focusTimerId != null) {
    window.clearInterval(focusTimerId)
    focusTimerId = null
  }
}

function formatCountdown(sec: number) {
  const safe = Math.max(0, Math.floor(sec))
  const h = String(Math.floor(safe / 3600)).padStart(2, '0')
  const m = String(Math.floor((safe % 3600) / 60)).padStart(2, '0')
  const s = String(safe % 60).padStart(2, '0')
  return `${h}:${m}:${s}`
}

function ringAlarm(message: string) {
  try {
    const audio = new AudioContext()
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'square'
    osc.frequency.value = 880
    osc.connect(gain)
    gain.connect(audio.destination)
    gain.gain.setValueAtTime(0.001, audio.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.2, audio.currentTime + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.8)
    osc.start()
    osc.stop(audio.currentTime + 0.85)
  } catch {
    // ignore audio context failures
  }
  window.alert(message)
}

watch([panelValue, panelDesc], () => {
  emit('panel-change', { value: panelValue.value, desc: panelDesc.value })
}, { immediate: true })

defineExpose({ open })

onBeforeUnmount(() => {
  exitFocusLock()
})
</script>

<style scoped>
.modal-mask {
  position: fixed;
  inset: 0;
  z-index: 10000;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-card {
  width: min(92vw, 420px);
  border: 1px solid #00ff9c;
  background: #030705;
  box-shadow: 0 0 10px rgba(0, 255, 156, 0.35), inset 0 0 8px rgba(0, 255, 156, 0.2);
  padding: 12px;
}

.modal-title {
  font-size: 18px;
  margin-bottom: 10px;
  text-shadow: 0 0 6px #00ff9c;
}

.field-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-input {
  border: 1px solid #00ff9c;
  background: #000;
  color: #00ff9c;
  padding: 8px 10px;
  font-size: 18px;
}

.modal-actions {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.pip-btn {
  border: 1px solid #00ff9c;
  background: transparent;
  color: #00ff9c;
  padding: 8px 14px;
  font-size: 16px;
}

.pip-btn.ghost {
  opacity: 0.8;
}

.focus-lock {
  position: fixed;
  inset: 0;
  z-index: 10001;
  background: rgba(0, 10, 5, 0.95);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 10px;
  text-shadow: 0 0 8px #00ff9c;
}

.focus-title {
  font-size: 30px;
  letter-spacing: 2px;
}

.focus-time {
  font-size: 44px;
}

.focus-tip {
  opacity: 0.85;
}
</style>
