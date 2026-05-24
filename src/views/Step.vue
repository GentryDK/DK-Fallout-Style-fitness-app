<template>
  <!-- Step 页面根容器：占满 Home.vue 的 content 区域，内部承载背景图、标题、底部 HUD 面板 -->
  <div class="step-page">

    <!-- 背景 GIF：只作为视觉背景，实际内容通过 z-index 覆盖在它上面 -->
    <img :src="pipboy" class="bg-gif" />

    <!-- 页面标题区域：放在正常文档流中，用于显示当前页面标题 -->
    <div class="content-area">
      <div class="page-title">{{ t('step.title') }}</div>
    </div>

    <!-- 底部 HUD 容器：固定在屏幕底部，承载待办列表和四个功能面板 -->
    <div class="overlay">

<!-- 待办卡片：展示今天的 note 待办数据，没有数据时显示空状态 -->
<div class="todo-box">
  <div class="todo-title">{{ t('step.todoTitle') }}</div>
  <div v-if="todayTodos.length === 0" class="todo-empty">{{ t('step.todoEmpty') }}</div>
  <div v-else class="todo-list">
    <div v-for="(t, i) in todayTodos" :key="i" class="todo-item">
      {{ t.text }}
    </div>
  </div>
</div>

<!-- 功能面板行：steps/focus/sleep/workout 四个面板由 panels 计算属性统一生成 -->
<div class="panel-row">
  <PipPanel
    v-for="item in panels"
    :key="item.title"
    :title="item.title"
    :value="item.value"
    :desc="item.desc"
    @click="onPanelClick(item)"
  />
</div>
</div>
    <!-- 专注弹窗组件：通过 ref 调用 open()，用户选择后用 panel-change 回写面板展示值 -->
    <FocusLockWidget ref="focusWidgetRef" @panel-change="onFocusPanelChange" />
    <!-- 睡眠倒计时组件：通过 ref 调用 open()，用户选择后用 panel-change 回写面板展示值 -->
    <SleepTimerWidget ref="sleepWidgetRef" @panel-change="onSleepPanelChange" />
  </div>
</template>

<script setup lang="ts">
import type { PluginListenerHandle } from '@capacitor/core'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { CapacitorPedometer } from '@capgo/capacitor-pedometer'
import { useI18n } from 'vue-i18n'
import PipPanel from '../components/PipPanel.vue'
import pipboy from '../assets/pipBoy.gif'
import { useNoteStore } from '../stores/note'
import { useSpotStore } from '../stores/spot'
import FocusLockWidget from '../components/FocusLockWidget.vue'
import SleepTimerWidget from '../components/SleepTimerWidget.vue'

// 今日步数本地缓存 key：用于页面切换/刷新后恢复当天已累计的步数展示。
const STEP_STORAGE_KEY = 'pipboy_today_steps_v1'

// 当前显示的今日步数。ref 会让模板中的第一个 PipPanel 自动更新。
const steps = ref<number>(0)
// noteStore 提供今日待办；spotStore 提供今日跑步记录距离。
const noteStore = useNoteStore()
const spotStore = useSpotStore()
// vue-i18n 翻译函数，模板和脚本里都通过 t(key) 读取文案。
const { t } = useI18n()
// 今日待办列表：从 noteStore 中派生出来，数据变化时 UI 自动刷新。
const todayTodos = computed(() => noteStore.getTodayTodos())
// 这两个 ref 指向子组件实例，用来在点击面板时主动打开弹窗。
const focusWidgetRef = ref<InstanceType<typeof FocusLockWidget> | null>(null)
const sleepWidgetRef = ref<InstanceType<typeof SleepTimerWidget> | null>(null)
// 专注和睡眠面板的展示值/描述，由对应弹窗组件回传更新。
const focusPanelValue = ref('45m')
const focusPanelDesc = ref('点击开启深度工作')
const sleepPanelValue = ref('7h')
const sleepPanelDesc = ref('点击设置倒计时')
// Capacitor 插件监听句柄：用于卸载页面时 remove()，避免重复监听和内存泄漏。
let stepListener: PluginListenerHandle | null = null
// savedStepOffset 是今天已经保存过的步数；插件事件返回的是本次监听会话步数，所以要加上这个偏移。
let savedStepOffset = 0
// 防止 startStepTracking 被多次调用后重复注册 measurement 监听。
let isTrackingSteps = false

// 统计今天完成的跑步距离，用于 workout 面板展示。
const todayDistanceKm = computed(() => {
  const today = new Date().toISOString().slice(0, 10)
  const list = spotStore.recordsByDate[today] ?? []
  if (!list.length) return 0
  return list.reduce((sum, item) => sum + item.distanceKm, 0)
})

const panels = computed(() => [
  {
    // 第一个面板：今日步数。点击时会触发 getSteps() 主动读取一次计步器。
    key: 'steps',
    title: t('step.steps'),
    value: steps.value,
    desc: t('step.stepDesc')
  },
  {
    // 第二个面板：专注计时。点击时打开 FocusLockWidget。
    key: 'focus',
    title: t('step.focus'),
    value: focusPanelValue.value,
    desc: focusPanelDesc.value
  },
  {
    // 第三个面板：睡眠倒计时。点击时打开 SleepTimerWidget。
    key: 'sleep',
    title: t('step.sleep'),
    value: sleepPanelValue.value,
    desc: sleepPanelDesc.value
  },
  {
    // 第四个面板：今日运动距离，从 Spot 跑步记录中汇总。
    key: 'workout',
    title: t('step.workout'),
    value: `${todayDistanceKm.value.toFixed(2)}km`,
    desc: t('step.workoutDesc')
  }
])

const onPanelClick = (item:any) => {
  // 根据 panel 的 key 分发点击行为，避免在模板里写复杂判断。
  if (item.key === 'steps') {
    getSteps()
    return
  }
  if (item.key === 'focus') {
    focusWidgetRef.value?.open()
    return
  }
  if (item.key === 'sleep') {
    sleepWidgetRef.value?.open()
  }
}

// FocusLockWidget 通过 emit('panel-change') 回传展示内容，这里同步到面板。
const onFocusPanelChange = (payload: { value: string; desc: string }) => {
  focusPanelValue.value = payload.value
  focusPanelDesc.value = payload.desc
}

// SleepTimerWidget 通过 emit('panel-change') 回传展示内容，这里同步到面板。
const onSleepPanelChange = (payload: { value: string; desc: string }) => {
  sleepPanelValue.value = payload.value
  sleepPanelDesc.value = payload.desc
}

// 生成当天日期 key。步数缓存按日期隔离，第二天打开时不会沿用昨天数据。
function getTodayKey() {
  return new Date().toISOString().slice(0, 10)
}

// 从 localStorage 恢复今天已保存的步数。
// localStorage 是 WebView 本地存储，适合保存轻量 UI 状态；这里不依赖网络或后端。
function loadSavedSteps() {
  try {
    const raw = localStorage.getItem(STEP_STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (parsed?.date !== getTodayKey()) return
    savedStepOffset = Number(parsed.steps) || 0
    steps.value = savedStepOffset
  } catch {
    // ignore broken local data
  }
}

// 把当前步数保存到 localStorage。每次计步事件到来都会更新，减少页面切换丢失。
function saveSteps(value: number) {
  try {
    localStorage.setItem(
      STEP_STORAGE_KEY,
      JSON.stringify({
        date: getTodayKey(),
        steps: value
      })
    )
  } catch {
    // ignore quota/private mode errors
  }
}

// 确保 Android 运动识别权限已经授权。
// CapacitorPedometer.checkPermissions(): 查询 ACTIVITY_RECOGNITION 权限状态。
// CapacitorPedometer.requestPermissions(): 触发系统权限弹窗，请求用户授权计步/运动识别。
async function ensureStepPermission() {
  let permission = await CapacitorPedometer.checkPermissions()
  if (permission.activityRecognition !== 'granted') {
    permission = await CapacitorPedometer.requestPermissions()
  }
  return permission.activityRecognition === 'granted'
}

// 把插件返回的“本次监听会话步数”转换成 UI 上显示的“今日累计步数”。
function updateSteps(sessionSteps: number) {
  const nextSteps = savedStepOffset + Math.max(Math.floor(sessionSteps), 0)
  steps.value = nextSteps
  saveSteps(nextSteps)
}

// 启动实时计步监听。
// CapacitorPedometer.isAvailable(): 判断手机是否有 Android TYPE_STEP_COUNTER 传感器。
// addListener('measurement'): 订阅原生计步事件，插件会把 numberOfSteps 推送给 JS。
// startMeasurementUpdates(): 告诉原生端开始注册 SensorManager 监听。
async function startStepTracking() {
  if (isTrackingSteps) return
  try {
    const availability = await CapacitorPedometer.isAvailable()
    if (!availability.stepCounting) return
    const hasPermission = await ensureStepPermission()
    if (!hasPermission) return

    stepListener = await CapacitorPedometer.addListener('measurement', (event) => {
      updateSteps(event.numberOfSteps ?? 0)
    })
    await CapacitorPedometer.startMeasurementUpdates()
    isTrackingSteps = true
  } catch (e) {
    console.error(t('step.pedometerFailed'), e)
  }
}

// 停止计步监听。
// stopMeasurementUpdates(): 让原生端取消 SensorManager 监听。
// stepListener.remove(): 移除 JS 侧事件回调，避免页面重新进入后重复叠加。
async function stopStepTracking() {
  try {
    await CapacitorPedometer.stopMeasurementUpdates()
    await stepListener?.remove()
  } catch (e) {
    console.error(t('step.pedometerFailed'), e)
  } finally {
    stepListener = null
    savedStepOffset = steps.value
    isTrackingSteps = false
  }
}

// 手动刷新步数：点击第一个 panel 时调用。
// getMeasurement(): 读取当前插件记录的 numberOfSteps；Android 这里返回的是 numberOfSteps 字段。
const getSteps = async () => {
  try {
    const hasPermission = await ensureStepPermission()
    if (!hasPermission) {
      alert(t('step.pedometerPermission'))
      return
    }
    const result = await CapacitorPedometer.getMeasurement()
    updateSteps(result.numberOfSteps ?? 0)
    await startStepTracking()
  } catch (e) {
    console.error(t('step.pedometerFailed'), e)
    alert(t('step.pedometerPermission'))
  }
}

// 页面进入时自动恢复本地步数，并主动启动计步监听。
// 这样用户第一次打开页面时就会触发权限申请，授权后开始接收计步数据。
onMounted(() => {
  loadSavedSteps()
  startStepTracking()
})

// 页面销毁时停止监听，避免后台还残留当前 Vue 页面注册的回调。
onBeforeUnmount(() => {
  stopStepTracking()
})
</script>

<style scoped>
.step-page {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.step-page::after {
  content: "";
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;

  pointer-events: none;

  /* 💡 扫描线 */
  background: repeating-linear-gradient(
    to bottom,
    rgba(0, 255, 156, 0.05) 0px,
    rgba(0, 255, 156, 0.05) 1px,
    transparent 1px,
    transparent 3px
  );

  animation: scanMove 6s linear infinite;
}

@keyframes scanMove {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(10px);
  }
}

.bg-gif {
  position: absolute;
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: center 30%;
  top: 0;
  left: 0;
  z-index: 1;
}

.overlay {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  width: 90%;

  display: flex;
  flex-direction: column;   /* ✅ 关键：变两行 */
  gap: 8px;

  z-index: 9999;
}

.panel-row {
  display: flex;
  gap: 6px;
}

button {
  border: 1px solid #00ff9c;
  background: transparent;
  color: #00ff9c;
  padding: 8px 16px;
}

.content-area {
  position: relative;
  z-index: 2;   /* 在背景上面 */

  text-align: center;
  margin-top: 20px;
}

.page-title {
  font-size: 20px;
  margin-bottom: 10px;
  letter-spacing: 2px;
  text-shadow: 0 0 6px #00ff9c;
}

.todo-box {
  width: 94%;
  padding: 10px;
  margin: 0 auto;      /* ✅ 居中 */

  border: 1px solid #00ff9c;
  text-align: center;

  box-shadow: 0 0 6px #00ff9c inset;
}

.todo-title {
  margin-bottom: 6px;
}

.todo-empty {
  opacity: 0.8;
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.todo-item {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>