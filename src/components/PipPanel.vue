<template>
    <div class="panel" @click="handleClick">
      <div class="title">{{ title }}</div>
      <div class="value">
        <!-- 支持 slot（更灵活） -->
        <slot>{{ value }}</slot>
      </div>
      <div class="desc">{{ desc }}</div>
    </div>
  </template>
  
  <script setup lang="ts">
  const props = defineProps<{
    title: string
    value?: any
    desc?: string
  }>()
  
  const emit = defineEmits(['click'])
  
  const handleClick = () => {
    emit('click')
  }
  </script>
  
  <style scoped>
  .panel {
    flex: 1;
    padding: 10px 6px;
    border: 1px solid #00ff9c;
    text-align: center;
    color: #00ff9c;
    cursor: pointer;
  
    box-shadow: 0 0 5px #00ff9c, inset 0 0 8px rgba(0,255,156,0.3);
    animation: glow 2s infinite alternate;
  }
  
  .panel:hover {
    background: rgba(0,255,156,0.1);
  }
  
  @keyframes glow {
    from { box-shadow: 0 0 3px #00ff9c; }
    to { box-shadow: 0 0 12px #00ff9c; }
  }
  
  .title {
    font-size: 12px;
    opacity: 0.7;
  }
  
  .value {
    font-size: 22px;
    margin: 6px 0;
  }
  
  .desc {
    font-size: 10px;
    opacity: 0.6;
  }
  </style>