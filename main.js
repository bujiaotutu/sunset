import { createSSRApp } from 'vue'
import App from './App.vue'
import { toast, modal, showLoading, hideLoading } from '@/utils/dialog'

export function createApp() {
  const app = createSSRApp(App)
  // 全局注入自定义弹窗助手（替代系统 uni.showToast / showModal / showLoading）
  app.config.globalProperties.$toast = toast
  app.config.globalProperties.$modal = modal
  app.config.globalProperties.$showLoading = showLoading
  app.config.globalProperties.$hideLoading = hideLoading
  return {
    app
  }
}
