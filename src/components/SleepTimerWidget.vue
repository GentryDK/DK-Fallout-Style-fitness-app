<template>
  <div>
    <div v-if="showSleepModal" class="modal-mask" @click.self="showSleepModal = false">
      <div class="modal-card">
        <div class="modal-title">{{ t('sleep.timerTitle') }}</div>
        <div class="field-row">
          <label>{{ t('sleep.durationHours') }}</label>
          <input v-model.number="sleepHours" type="number" min="1" class="field-input" />
        </div>
        <div class="modal-actions">
          <button class="pip-btn ghost" @click="showSleepModal = false">{{ t('common.cancel') }}</button>
          <button class="pip-btn" @click="startSleepTimer">{{ t('sleep.startCountdown') }}</button>
        </div>
      </div>
    </div>

    <div v-if="sleepActive" class="sleep-floating">
      <span>{{ t('sleep.floatingLabel') }} {{ formatCountdown(sleepRemainSec) }}</span>
      <button class="pip-btn ghost tiny" @click="cancelSleepTimer">{{ t('sleep.stop') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocalStorageNumber } from '../composables/useLocalStorageNumber'

const emit = defineEmits<{
  'panel-change': [payload: { value: string; desc: string }]
}>()

const sleepHours = useLocalStorageNumber({
  key: 'pipboy_sleep_hours_v1',
  defaultValue: 7,
  min: 1,
  max: 24,
  precision: 0
})
const { t } = useI18n()

const showSleepModal = ref(false)
const sleepActive = ref(false)
const sleepRemainSec = ref(0)
let sleepTimerId: number | null = null

const panelValue = computed(() => (sleepActive.value ? formatCountdown(sleepRemainSec.value) : `${sleepHours.value}h`))
const panelDesc = computed(() =>
  sleepActive.value ? t('step.sleepRunningDesc') : t('step.sleepDesc')
)

function open() {
  showSleepModal.value = true
}

const startSleepTimer = () => {
  if (!sleepHours.value || sleepHours.value <= 0) return
  showSleepModal.value = false
  sleepActive.value = true
  sleepRemainSec.value = sleepHours.value * 3600
  if (sleepTimerId != null) window.clearInterval(sleepTimerId)
  sleepTimerId = window.setInterval(() => {
    sleepRemainSec.value -= 1
    if (sleepRemainSec.value <= 0) {
      cancelSleepTimer()
      ringAlarm(t('sleep.finished'))
    }
  }, 1000)
}

const cancelSleepTimer = () => {
  sleepActive.value = false
  sleepRemainSec.value = 0
  if (sleepTimerId != null) {
    window.clearInterval(sleepTimerId)
    sleepTimerId = null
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
  cancelSleepTimer()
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

.sleep-floating {
  position: fixed;
  top: 12px;
  right: 12px;
  z-index: 10000;
  border: 1px solid #00ff9c;
  background: rgba(0, 10, 5, 0.92);
  padding: 8px 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 0 8px rgba(0, 255, 156, 0.25) inset;
}

.pip-btn.tiny {
  padding: 4px 8px;
  font-size: 12px;
}
</style>
