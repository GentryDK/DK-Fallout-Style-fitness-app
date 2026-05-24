import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './assets/styles/main.css'
import { createPinia } from 'pinia'
import { i18n } from './i18n'

const app = createApp(App)
const pinia = createPinia()  

app.use(pinia)                        // ✅ 注册
app.use(router)
app.use(i18n)
app.mount('#app')
