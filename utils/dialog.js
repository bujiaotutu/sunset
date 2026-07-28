// 尽薪 · 自定义弹窗共享状态
// 用 Vue3 reactive 维护单一全局状态，所有 <app-dialog> 实例（各页面内）共享同一份，
// 因此即使在 tabBar 多页共存时，也只会渲染一份视觉一致的 toast / modal / loading。
import { reactive } from 'vue'

export const dialogState = reactive({
  toast: { visible: false, text: '', type: 'none' }, // none | success | error
  modal: {
    visible: false,
    title: '',
    content: '',
    confirmText: '确定',
    cancelText: '取消',
    showCancel: true
  },
  loading: { visible: false, text: '加载中' }
})

let _toastTimer = null
let _modalResolve = null

// 轻提示（替代 uni.showToast）
export function toast(text, opts = {}) {
  dialogState.toast.text = text
  dialogState.toast.type = opts.type || 'none'
  dialogState.toast.visible = true
  clearTimeout(_toastTimer)
  _toastTimer = setTimeout(() => {
    dialogState.toast.visible = false
  }, opts.duration || 2000)
}

// 加载态（替代 uni.showLoading / hideLoading）
export function showLoading(text = '加载中') {
  dialogState.loading.text = text
  dialogState.loading.visible = true
}
export function hideLoading() {
  dialogState.loading.visible = false
}

// 确认弹窗（替代 uni.showModal），返回 Promise<{ confirm, cancel }>
export function modal(opts = {}) {
  return new Promise((resolve) => {
    dialogState.modal.title = opts.title || ''
    dialogState.modal.content = opts.content || ''
    dialogState.modal.confirmText = opts.confirmText || '确定'
    dialogState.modal.cancelText = opts.cancelText || '取消'
    dialogState.modal.showCancel = opts.showCancel !== false
    dialogState.modal.visible = true
    _modalResolve = resolve
  })
}

// 由组件点击按钮时调用，统一结算 Promise
export function resolveModal(confirm) {
  dialogState.modal.visible = false
  if (_modalResolve) {
    _modalResolve({ confirm, cancel: !confirm })
    _modalResolve = null
  }
}
