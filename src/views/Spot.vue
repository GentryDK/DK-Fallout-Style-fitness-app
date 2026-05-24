<template>
  <!-- Spot 页面根容器：包含跑步控制面板、实时数据面板和历史记录入口 -->
  <div class="spot-page">
    <!-- viewMode 为 run 时显示跑步页；切到 history 时显示历史面板 -->
    <template v-if="viewMode === 'run'">
    <!-- 跑步模式面板：选择目标跑/自由跑、设置目标距离、切换跑步机模式 -->
    <div class="panel run-mode">
      <div class="panel-title">{{ t('spot.runMode') }}</div>
      <!-- 目标跑/自由跑切换：跑步进行中禁用，避免中途改变记录逻辑 -->
      <div class="mode-row">
        <button class="mode-btn" :class="{ active: mode === 'target' }" :disabled="sessionActive" @click="mode = 'target'">
          {{ t('spot.targetRun') }}
        </button>
        <button class="mode-btn" :class="{ active: mode === 'free' }" :disabled="sessionActive" @click="mode = 'free'">
          {{ t('spot.freeRun') }}
        </button>
      </div>
      <!-- 目标跑输入框：只有 target 模式显示，达到该距离后会自动完成打卡 -->
      <div v-if="mode === 'target'" class="target-row">
        <label class="target-label">{{ t('spot.targetKm') }}</label>
        <input v-model.number="targetKm" type="number" step="0.1" min="0.1" class="target-input" :disabled="sessionActive" />
      </div>
      <!-- 跑步机模式按钮：开启后不使用 GPS，而是使用手机步数传感器估算距离 -->
      <div>
        <button
            class="mode-btn treadmill-btn"
            :class="{ active: isTreadmill, disabled: !treadmillEnabled }"
            :disabled="!treadmillEnabled"
            @click="startTreadmill">
            {{ t('spot.runModel') }}
        </button>
      </div>
      <!-- 当前定位/计步器状态提示：用于告诉用户正在定位、权限失败或传感器运行中 -->
      <div class="status-text">{{ gpsStatus }}</div>
    </div>

    <!-- 实时数据面板：展示本次运动时间、距离、配速和目标进度 -->
    <div class="panel metrics">
      <div class="panel-title">{{ t('spot.liveData') }}</div>
      <div class="metric-grid">
        <!-- 已运动时间，由 startTimer 每秒更新 elapsedSec 后格式化显示 -->
        <div class="metric-item">
          <div class="metric-label">{{ t('spot.time') }}</div>
          <div class="metric-value">{{ formattedDuration }}</div>
        </div>
        <!-- 已运动距离：GPS 模式累加经纬度距离，跑步机模式用步数 * 步长估算 -->
        <div class="metric-item">
          <div class="metric-label">{{ t('spot.distance') }}</div>
          <div class="metric-value">{{ distanceKm.toFixed(2) }} {{ t('spot.kmUnit') }}</div>
        </div>
        <!-- 当前平均配速：用 elapsedSec / distanceKm 计算 min/km -->
        <div class="metric-item">
          <div class="metric-label">{{ t('spot.speed') }}</div>
          <div class="metric-value">{{ paceLabel }}</div>
        </div>
        <!-- 目标跑进度：自由跑不显示，目标跑显示当前距离/目标距离/百分比 -->
        <div v-if="mode === 'target'" class="metric-item">
          <div class="metric-label">{{ t('spot.targetProgress') }}</div>
          <div class="metric-value">{{ progressLabel }}</div>
        </div>
      </div>
      <!-- 开始/暂停/继续按钮：根据 sessionActive 和 running 状态切换 -->
      <div class="action-row">
        <button v-if="!sessionActive" class="pip-btn" @click="startRun">{{ t('spot.start') }}</button>
        <button v-else-if="running" class="pip-btn warn" @click="pauseRun">{{ t('spot.pause') }}</button>
        <button v-else class="pip-btn" @click="resumeRun">{{ t('spot.resume') }}</button>
      </div>
      <!-- 暂停后才显示长按完成：避免运动中误触结束记录 -->
      <div v-if="sessionActive && !running" class="finish-box">
        <button
          class="finish-btn"
          @mousedown="startHoldFinish"
          @mouseup="cancelHoldFinish"
          @mouseleave="cancelHoldFinish"
          @touchstart.prevent="startHoldFinish"
          @touchend="cancelHoldFinish"
          @touchcancel="cancelHoldFinish"
        >
          {{ t('spot.holdToFinish') }}
        </button>
        <div class="hold-tip">{{ t('spot.holdTip') }}</div>
      </div>
    </div>
    <!-- 历史记录入口：切换 viewMode 后渲染 SpotHistoryPanel -->
    <div class="history-entry">
      <button class="pip-btn" @click="viewMode = 'history'">{{ t('spot.viewHistory') }}</button>
    </div>
    </template>

    <!-- 历史记录面板：子组件点击返回时把 viewMode 改回 run -->
    <SpotHistoryPanel v-else @back="viewMode = 'run'" />
  </div>
</template>

<script setup lang="ts">
import type { PluginListenerHandle } from '@capacitor/core'
import type { Position } from '@capacitor/geolocation'
import { computed, onBeforeUnmount, ref } from 'vue'
import { Geolocation } from '@capacitor/geolocation'
import { CapacitorPedometer } from '@capgo/capacitor-pedometer'
import { useI18n } from 'vue-i18n'
import { useSpotStore } from '../stores/spot'
import SpotHistoryPanel from '../components/SpotHistoryPanel.vue'
import { useLocalStorageNumber } from '../composables/useLocalStorageNumber'

type RunMode = 'target' | 'free'

// GPS 坐标类型：只保留计算距离需要的纬度和经度。
type Coord = {
  lat: number
  lng: number
}

// 长按完成的持续时间，防止误触直接结束运动。
const HOLD_MS = 1200
// 目标距离本地缓存 key，让用户下次打开仍保留上次设置的目标公里数。
const TARGET_KM_STORAGE_KEY = 'pipboy_spot_target_km_v1'
// Pinia store：负责保存跑步完成后的历史记录。
const store = useSpotStore()
// 页面模式：run 显示运动面板，history 显示历史记录。
const viewMode = ref<'run' | 'history'>('run')
const { t } = useI18n()

// 运动模式：target 会检查目标距离并自动完成，free 只手动结束。
const mode = ref<RunMode>('target')
// useLocalStorageNumber 是本项目封装的本地数字缓存 composable。
const targetKm = useLocalStorageNumber({
  key: TARGET_KM_STORAGE_KEY,
  defaultValue: 3,
  min: 0.1,
  precision: 1
})

// type system 状态系统
// sessionActive 表示是否存在一场未结束的运动；running 表示这场运动当前是否正在计时/采集数据。
const sessionActive = ref(false)
const running = ref(false)
// 本次运动距离和已用时间，是 metrics 面板的核心数据源。
const distanceKm = ref(0)
const elapsedSec = ref(0)
// 状态文案：GPS 模式显示定位/精度，跑步机模式显示传感器状态。
const gpsStatus = ref(t('spot.standby'))
// isTreadmill 为 true 时使用步数传感器；false 时使用 GPS。
const isTreadmill = ref(false)
const treadmillEnabled = ref(true)

// 跑步机模式
// pedometerListener 是 Capacitor 原生计步插件的事件监听句柄，用于停止时 remove。
let pedometerListener: PluginListenerHandle | null = null
// 插件返回的是从本次 startMeasurementUpdates 开始的步数；baseStepCount 用来计算本次运动相对步数。
let baseStepCount: number | null = null
// 暂停后再恢复时，之前已跑的距离要保留，这里作为恢复监听时的距离基准。
let treadmillBaseDistanceKm = 0
// 每步估算距离：0.0007km 约等于 0.7m，用步数 * 步长得到跑步机距离。
const STEP_LENGTH_KM = 0.0007 // ≈ 0.7m

// time system 时间系统
// timerId 控制 JS 计时器；watchId 是 Geolocation.watchPosition 返回的原生定位监听 id。
let timerId: number | null = null
let watchId: string | null = null
// holdTimerId 用于长按完成；startedAtMs/elapsedBeforePauseSec 用于暂停恢复后继续累计时间。
let holdTimerId: number | null = null
let startedAtMs = 0
let elapsedBeforePauseSec = 0
// GPS 模式下上一次位置点，用来和下一次位置点计算增量距离。
let lastCoord: Coord | null = null

// 将秒数转换为 HH:mm:ss，供实时数据面板展示。
const formattedDuration = computed(() => formatDuration(elapsedSec.value))
// 平均配速：总分钟数 / 公里数，距离为 0 时显示 --。
const paceLabel = computed(() => {
  if (distanceKm.value <= 0) return '--'
  const pace = (elapsedSec.value / 60) / distanceKm.value
  return formatPace(pace)
})
// 目标进度文案：目标跑中展示当前距离、目标距离和百分比。
const progressLabel = computed(() => {
  const target = Math.max(targetKm.value || 0, 0.1)
  const pct = Math.min((distanceKm.value / target) * 100, 100)
  return `${distanceKm.value.toFixed(2)} / ${target.toFixed(1)} km (${pct.toFixed(0)}%)`
})

function startTreadmill() {
  // 这里只切换“使用哪种数据源”，真正启动传感器是在 startRun() 中。
  if (!treadmillEnabled.value) return
  isTreadmill.value = !isTreadmill.value
  // 切换模式时重置状态（可选）
  if (isTreadmill.value) {
    gpsStatus.value = 'Treadmill mode'
  } else {
    gpsStatus.value = t('spot.standby')
  }
}

// 启动跑步机计步传感器。
// 实现思路：
// 1. 使用 @capgo/capacitor-pedometer 调用 Android 原生 SensorManager。
// 2. 检查设备是否支持 TYPE_STEP_COUNTER。
// 3. 请求 ACTIVITY_RECOGNITION 权限。
// 4. 监听 measurement 事件，把 numberOfSteps 转成距离。
async function startTreadmillSensor() {
  try {
    // isAvailable(): 原生插件检查当前设备是否有系统步数传感器。
    const availability = await CapacitorPedometer.isAvailable()
    if (!availability.stepCounting) {
      gpsStatus.value = 'Step counter not supported'
      return false
    }

    // checkPermissions()/requestPermissions(): 对应 AndroidManifest 中的 ACTIVITY_RECOGNITION 权限。
    let permission = await CapacitorPedometer.checkPermissions()
    if (permission.activityRecognition !== 'granted') {
      permission = await CapacitorPedometer.requestPermissions()
    }
    if (permission.activityRecognition !== 'granted') {
      gpsStatus.value = 'Activity permission denied'
      return false
    }

    // 重置本次监听基准。恢复跑步时 treadmillBaseDistanceKm 会保留暂停前距离。
    baseStepCount = null
    treadmillBaseDistanceKm = distanceKm.value
    gpsStatus.value = 'Treadmill running...'
    // addListener('measurement'): 注册 JS 回调，原生端每次收到步数传感器变化都会推送事件。
    pedometerListener = await CapacitorPedometer.addListener('measurement', (event) => {
      const currentSteps = event.numberOfSteps ?? 0
      if (baseStepCount == null) {
        baseStepCount = currentSteps
      }
      const sessionSteps = Math.max(currentSteps - baseStepCount, 0)
      distanceKm.value = treadmillBaseDistanceKm + sessionSteps * STEP_LENGTH_KM

      // 目标跑模式下，如果步数估算距离达到目标，就自动结束并保存记录。
      if (mode.value === 'target' && distanceKm.value >= Math.max(targetKm.value || 0, 0.1)) {
        autoCompleteTarget()
      }
    })
    // startMeasurementUpdates(): 让原生插件开始注册 SensorManager 监听。
    await CapacitorPedometer.startMeasurementUpdates()
    return true
  } catch (error) {
    console.error('Failed to start pedometer', error)
    gpsStatus.value = 'Pedometer failed'
    return false
  }
}

// 停止跑步机计步。
// stopMeasurementUpdates(): 让原生端取消传感器监听。
// pedometerListener.remove(): 移除 JS 事件订阅，防止下次开始时重复触发。
async function stopTreadmillSensor() {
  try {
    await CapacitorPedometer.stopMeasurementUpdates()
    await pedometerListener?.remove()
  } catch (error) {
    console.error('Failed to stop pedometer', error)
  } finally {
    pedometerListener = null
    baseStepCount = null
    treadmillBaseDistanceKm = distanceKm.value
  }
}

// 把秒数格式化为 HH:mm:ss。
function formatDuration(sec: number) {
  const s = Math.max(0, Math.floor(sec))
  const hh = String(Math.floor(s / 3600)).padStart(2, '0')
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

// 把“分钟/公里”的数值格式化为 m:ss /km。
function formatPace(minPerKm: number) {
  if (!Number.isFinite(minPerKm) || minPerKm <= 0) return '--'
  const whole = Math.floor(minPerKm)
  const sec = Math.round((minPerKm - whole) * 60)
  return `${whole}:${String(sec).padStart(2, '0')} /km`
}

// 启动本次运动计时。暂停恢复时会把之前累计 elapsedBeforePauseSec 加回来。
function startTimer() {
  timerId = window.setInterval(() => {
    elapsedSec.value = elapsedBeforePauseSec + Math.floor((Date.now() - startedAtMs) / 1000)
  }, 1000)
}

// 停止计时器，但不清空 elapsedSec；暂停时需要保留当前时长。
function stopTimer() {
  if (timerId != null) {
    window.clearInterval(timerId)
    timerId = null
  }
}

// calculate user run distance 计算两点之间球面距离。
// Haversine 公式：用经纬度计算地球表面两点间距离，返回单位 km。
function haversineKm(a: Coord, b: Coord) {
  const rad = (deg: number) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const aa = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  const c = 2 * Math.atan2(Math.sqrt(aa), Math.sqrt(1 - aa))
  return R * c
}

// 持续监听 GPS → 计算移动增量 → 累加成跑步距离。
// 实现思路：
// 1. 使用 @capacitor/geolocation 调用 Android 原生定位能力。
// 2. checkPermissions/requestPermissions 申请定位权限。
// 3. watchPosition 注册连续定位监听。
// 4. 每次位置变化都交给 handlePosition 计算距离。
async function startGeoWatch() {
  try {
    gpsStatus.value = t('spot.locating')

    // Geolocation.checkPermissions(): 查询定位权限状态。
    let permission = await Geolocation.checkPermissions()
    if (permission.location !== 'granted') {
      // Geolocation.requestPermissions(): 触发 Android 系统定位权限弹窗。
      permission = await Geolocation.requestPermissions({ permissions: ['location'] })
    }
    if (permission.location !== 'granted') {
      gpsStatus.value = t('spot.locationFailed')
      return false
    }

    // Geolocation.watchPosition(): 持续获取位置。返回的 watchId 用于 clearWatch 停止监听。
    watchId = await Geolocation.watchPosition(
      {
        enableHighAccuracy: true,
        maximumAge: 1000,
        timeout: 10000,
        minimumUpdateInterval: 1000,
        interval: 1000
      },
      (position, error) => {
        if (error || !position) {
          gpsStatus.value = t('spot.locationFailed')
          return
        }
        handlePosition(position)
      }
    )
    return true
  } catch (error) {
    console.error('Failed to start geolocation', error)
    gpsStatus.value = t('spot.locationFailed')
    return false
  }
}

// 处理 GPS 回调中的单次位置。
// 第一次只记录 lastCoord；之后每次用当前位置和上一次位置计算 delta，再累加到 distanceKm。
function handlePosition(position: Position) {
  const next: Coord = {
    lat: position.coords.latitude,
    lng: position.coords.longitude
  }
  gpsStatus.value = `${t('spot.gps')}: ${Math.round(position.coords.accuracy)}m`
  if (!lastCoord) {
    lastCoord = next
    return
  }
  const delta = haversineKm(lastCoord, next)
  // 过滤 GPS 抖动，>= 5m 才计入距离
  if (delta >= 0.005) {
    distanceKm.value += delta
  }
  lastCoord = next
  if (mode.value === 'target' && distanceKm.value >= Math.max(targetKm.value || 0, 0.1)) {
    autoCompleteTarget()
  }
}

// 停止 GPS 监听，释放原生定位资源，避免继续耗电。
async function stopGeoWatch() {
  if (watchId != null) {
    await Geolocation.clearWatch({ id: watchId })
    watchId = null
  }
}

// 重置一次运动中的临时数据；开始新运动和结束后都会调用。
function resetSessionData() {
  distanceKm.value = 0
  elapsedSec.value = 0
  elapsedBeforePauseSec = 0
  startedAtMs = 0
  lastCoord = null
  treadmillBaseDistanceKm = 0
}

// start run 开始跑步。
// 先校验目标距离，再根据 isTreadmill 选择数据源：
// - 跑步机模式：startTreadmillSensor()
// - 户外模式：startGeoWatch()
// 数据源启动成功后才开始计时，避免权限失败时 UI 进入“运动中”。
async function startRun() {
    if (mode.value === 'target' && (!targetKm.value || targetKm.value <= 0)) {
    gpsStatus.value = t('spot.invalidTarget')
    return
  }

  resetSessionData()
  const started = isTreadmill.value ? await startTreadmillSensor() : await startGeoWatch()
  if (!started) return

  sessionActive.value = true
  running.value = true
  startedAtMs = Date.now()
  startTimer()
}

// 暂停运动：停止计时，并停止当前数据源。
// 暂停不会写入历史记录，只把 elapsedSec 保存到 elapsedBeforePauseSec，供恢复后继续累计。
async function pauseRun() {
    if (!sessionActive.value || !running.value) return
  running.value = false
  elapsedBeforePauseSec = elapsedSec.value
  stopTimer()

  if (isTreadmill.value) {
    await stopTreadmillSensor()
  } else {
    await stopGeoWatch()
  }
}

// 继续运动：重新启动当前数据源，然后继续计时。
// 注意这里仍根据 isTreadmill 判断数据源，避免跑步机模式恢复后错误启动 GPS。
async function resumeRun() {
  if (!sessionActive.value || running.value) return
  const started = isTreadmill.value ? await startTreadmillSensor() : await startGeoWatch()
  if (!started) return

  running.value = true
  startedAtMs = Date.now()
  startTimer()
}

// 完成运动：停止计时和数据源，把本次运动记录写入 Pinia store。
// store.addRecord 会生成 id/finishedAt 并持久化到 localStorage。
async function completeRun() {
  if (!sessionActive.value) return
  stopTimer()
  if (isTreadmill.value) {
    await stopTreadmillSensor()
  } else {
    await stopGeoWatch()
  }
  const duration = Math.max(elapsedSec.value, 1)
  const distance = Math.max(distanceKm.value, 0)
  const pace = distance > 0 ? (duration / 60) / distance : 0
  store.addRecord({
    date: new Date().toISOString().slice(0, 10),
    mode: mode.value,
    distanceKm: distance,
    durationSec: duration,
    avgPaceMinPerKm: pace,
    targetKm: mode.value === 'target' ? Math.max(targetKm.value || 0, 0.1) : undefined
  })
  store.setSelectedDate(new Date().toISOString().slice(0, 10))
  sessionActive.value = false
  running.value = false
  gpsStatus.value = t('spot.finishedCheckedIn')
  resetSessionData()
}

// 目标跑自动完成：达到目标距离时直接完成并保存记录。
async function autoCompleteTarget() {
  await completeRun()
}

// 长按完成开始：按下按钮后启动一个定时器，超过 HOLD_MS 才真正完成。
function startHoldFinish() {
  if (!sessionActive.value || running.value) return
  holdTimerId = window.setTimeout(() => {
    completeRun()
  }, HOLD_MS)
}

// 取消长按完成：松手、移出按钮、触摸取消都会清理定时器，防止误结束。
function cancelHoldFinish() {
  if (holdTimerId != null) {
    window.clearTimeout(holdTimerId)
    holdTimerId = null
  }
}

// 页面卸载时清理计时器和 GPS 监听。
// 注意：如果当前处于跑步机模式，也应停止 pedometer 监听，避免残留原生传感器订阅。
onBeforeUnmount(() => {
  stopTimer()
  stopGeoWatch()
  stopTreadmillSensor()
  cancelHoldFinish()
})
</script>

<style scoped>
.spot-page {
  padding: 10px;
  color: #00ff9c;
  font-size: 18px;
  display: grid;
  gap: 10px;
  grid-template-columns: 1fr 1fr;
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
  font-size: 20px;
}

.run-mode,
.metrics {
  grid-column: span 2;
}

.history-entry {
  grid-column: span 2;
  display: flex;
  justify-content: center;
}

.mode-row {
  display: flex;
  gap: 8px;
}

.mode-btn,
.pip-btn,
.finish-btn,
.day-cell {
  border: 1px solid #00ff9c;
  background: transparent;
  color: #00ff9c;
  cursor: pointer;
}

.mode-btn {
  flex: 1;
  padding: 8px 12px;
  font-size: 18px;
}

.treadmill-btn {
  margin-top: 10px;
  width: auto;          /* 不限制宽度 */
  white-space: nowrap;  /* 不换行 */
}

.treadmill-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.mode-btn.active {
  background: rgba(0, 255, 156, 0.14);
  box-shadow: 0 0 6px rgba(0, 255, 156, 0.3) inset;
}

.target-row {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.target-label {
  min-width: 64px;
}

.target-input {
  width: 120px;
  background: #000;
  border: 1px solid #00ff9c;
  color: #00ff9c;
  padding: 6px 8px;
  font-size: 18px;
}

.status-text {
  margin-top: 8px;
  opacity: 0.85;
  font-size: 15px;
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 8px;
}

.metric-item {
  border: 1px solid rgba(0, 255, 156, 0.45);
  padding: 8px;
}

.metric-label {
  opacity: 0.8;
  font-size: 14px;
}

.metric-value {
  margin-top: 4px;
  font-size: 20px;
}

.action-row {
  margin-top: 10px;
}

.pip-btn {
  padding: 8px 14px;
  font-size: 18px;
}

.pip-btn.warn {
  background: rgba(255, 185, 0, 0.12);
}

.finish-box {
  margin-top: 10px;
  border-top: 1px dashed rgba(0, 255, 156, 0.5);
  padding-top: 10px;
}

.finish-btn {
  padding: 8px 14px;
  font-size: 18px;
}

.hold-tip {
  margin-top: 6px;
  font-size: 14px;
  opacity: 0.8;
}

@media (max-width: 780px) {
  .spot-page {
    grid-template-columns: 1fr;
  }

  .run-mode,
  .metrics,
  .history-entry {
    grid-column: span 1;
  }
}
</style>