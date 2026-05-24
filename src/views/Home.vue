<template>
  <div class="pipboy">
    <!-- 第一行：导航 -->
    <div class="tab-bar">
      <div
        v-for="tab in tabs"
        :key="tab.path"
        class="tab-item"
        :class="{ active: route.path === tab.path }"
        @click="go(tab.path)"
      >
        {{ t(tab.labelKey) }}
      </div>
    </div>

    <!-- 绿色横线 -->
    <div class="underline"></div>

    <!-- 第二行：内容 -->
    <div class="content">
      <router-view />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router'
import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

const router = useRouter()
const route = useRoute()
const { t } = useI18n()

const tabs = [
  { labelKey: 'tabs.stat', path: '/step' },
  { labelKey: 'tabs.data', path: '/note' },
  { labelKey: 'tabs.spot', path: '/spot' },
  { labelKey: 'tabs.settings', path: '/settings' }
]

const go = (path:any) => {
  router.push(path)
}

onMounted(() => {
  const el = document.querySelector('.pipboy') as HTMLElement
  const triggerScan = () => {
    el.classList.remove('scan-active')   
    void el.offsetWidth                  
    el.classList.add('scan-active')
  }

  const loop = () => {
    setTimeout(() => {
      triggerScan()
      loop()
    }, 4000)
  }

  loop()
})
</script>

<style scoped>
/* 整体背景 */
.pipboy {
  background: #000302;
  color: #00ff9c;
  min-height: 100dvh;
  padding: 10px;

  display: flex;              /* ✅ 关键 */
  flex-direction: column;     /* 垂直布局 */
}

.pipboy::after {
  content: "";
  position: fixed;   /* ❗脱离容器限制 */
  top: -100%;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 9999;

  /* 扫描线渐变 */
  background: linear-gradient(
    to bottom,
    transparent,
    rgba(0,255,156,0.08),
    rgba(0,255,156,0.25),
    rgba(0,255,156,0.08),
    transparent
  );

  opacity: 0;
}

.pipboy.scan-active::after {
  animation: screenScan 1.2s linear;
}

@keyframes screenScan {
  0% {
    top: -100%;
    opacity: 0;
  }
  10% {
    opacity: 1;
  }
  100% {
    top: 100%;
    opacity: 0;
  }
}

/* 顶部tab */
.tab-bar {
  display: flex;
  width: 100%;
  gap: 20px;
  font-size: 18px;
}

/* 每个tab */
.tab-item {
  flex: 1;                 /* ✅ 等分 */
  text-align: center;
  cursor: pointer;
  opacity: 0.6;
  padding: 6px 0;
  position: relative;
}
.tab-item.active {
  opacity: 1;

  border-left: 1px solid #00ff9c;
  border-right: 1px solid #00ff9c;
  border-top: 1px solid #00ff9c;

  /* ❗关键：底部不画 */
  border-bottom: none;

  /* 让它“盖住”下面那条线 */
  background: #000302;
  z-index: 2;
}

.tab-item:hover {
  opacity: 1;
  text-shadow: 0 0 5px #00ff9c;
}


.tab-item.active {
  box-shadow: 0 0 6px #00ff9c inset;
}

.underline {
  height: 2px;
  background: #00ff9c;
  margin-top: -1px;   /* ❗往上顶一点，贴住tab */
  z-index: 1;
}

/* 内容区 */
.content {
  flex: 1;                 /* ✅ 占剩余空间 */
  position: relative;      /* 给 Step.vue 定位用 */
  overflow: hidden;        /* 防止溢出 */
}
</style>