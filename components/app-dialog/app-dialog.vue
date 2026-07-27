<template>
  <view class="app-dialog">
    <!-- 加载态 -->
    <view v-if="s.loading.visible" class="mask loading-mask">
      <view class="loading-box">
        <view class="spinner"></view>
        <text class="loading-text">{{ s.loading.text }}</text>
      </view>
    </view>

    <!-- 确认弹窗 -->
    <view v-if="s.modal.visible" class="mask" @click="onMask">
      <view class="dialog" @click.stop>
        <text v-if="s.modal.title" class="d-title">{{ s.modal.title }}</text>
        <text class="d-content">{{ s.modal.content }}</text>
        <view class="d-btns" :class="{ single: !s.modal.showCancel }">
          <view
            v-if="s.modal.showCancel"
            class="d-btn d-cancel"
            hover-class="d-hover"
            @click="onCancel"
          >{{ s.modal.cancelText }}</view>
          <view class="d-btn d-confirm" hover-class="d-hover" @click="onConfirm">{{ s.modal.confirmText }}</view>
        </view>
      </view>
    </view>

    <!-- 轻提示 -->
    <view v-if="s.toast.visible" class="toast" :class="'toast-' + s.toast.type">
      <text v-if="s.toast.type === 'success'" class="toast-icon">✓</text>
      <text v-else-if="s.toast.type === 'error'" class="toast-icon">!</text>
      <text class="toast-text">{{ s.toast.text }}</text>
    </view>
  </view>
</template>

<script>
import { dialogState, resolveModal } from '@/utils/dialog'

export default {
  name: 'AppDialog',
  data() {
    return { s: dialogState }
  },
  methods: {
    onConfirm() {
      resolveModal(true)
    },
    onCancel() {
      resolveModal(false)
    },
    onMask() {
      // 仅在有取消按钮时，点击遮罩视为取消
      if (this.s.modal.showCancel) resolveModal(false)
    }
  }
}
</script>

<style scoped>
.app-dialog {
  /* 容器本身不占布局 */
}

/* —— 遮罩 —— */
.mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(8, 8, 14, 0.55);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9998;
  animation: maskIn 0.2s ease;
}

@keyframes maskIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* —— 确认弹窗 —— */
.dialog {
  width: 560rpx;
  max-width: 80%;
  background: rgba(34, 34, 46, 0.92);
  border: 1px solid var(--border);
  border-radius: 24rpx;
  padding: 48rpx 40rpx 36rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 24rpx 60rpx rgba(0, 0, 0, 0.45);
  animation: dialogIn 0.26s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes dialogIn {
  from { opacity: 0; transform: translateY(20rpx) scale(0.96); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.d-title {
  font-size: 34rpx;
  font-weight: 600;
  color: var(--text);
  text-align: center;
}

.d-content {
  margin-top: 24rpx;
  font-size: 28rpx;
  line-height: 1.6;
  color: var(--text-2);
  text-align: center;
}

.d-btns {
  margin-top: 44rpx;
  width: 100%;
  display: flex;
  gap: 20rpx;
}

.d-btns.single .d-confirm {
  width: 100%;
}

.d-btn {
  flex: 1;
  height: 84rpx;
  line-height: 84rpx;
  border-radius: 42rpx;
  text-align: center;
  font-size: 30rpx;
  font-weight: 500;
}

.d-confirm {
  background: var(--accent);
  color: #1A1206;
}

.d-cancel {
  background: var(--surface-2);
  color: var(--text-2);
}

.d-hover {
  opacity: 0.85;
  transform: scale(0.98);
}

/* —— 加载态 —— */
.loading-mask {
  z-index: 9999;
}

.loading-box {
  background: rgba(34, 34, 46, 0.92);
  border: 1px solid var(--border);
  border-radius: 20rpx;
  padding: 44rpx 56rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24rpx;
  box-shadow: 0 24rpx 60rpx rgba(0, 0, 0, 0.45);
}

.spinner {
  width: 56rpx;
  height: 56rpx;
  border: 5rpx solid rgba(226, 184, 106, 0.25);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-text {
  font-size: 26rpx;
  color: var(--text-2);
}

/* —— 轻提示 —— */
.toast {
  position: fixed;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  max-width: 70%;
  background: rgba(34, 34, 46, 0.94);
  border: 1px solid var(--border);
  border-radius: 16rpx;
  padding: 28rpx 40rpx;
  display: flex;
  align-items: center;
  gap: 16rpx;
  box-shadow: 0 16rpx 40rpx rgba(0, 0, 0, 0.4);
  z-index: 10000;
  animation: toastIn 0.24s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes toastIn {
  from { opacity: 0; transform: translate(-50%, -42%); }
  to { opacity: 1; transform: translate(-50%, -50%); }
}

.toast-icon {
  width: 40rpx;
  height: 40rpx;
  line-height: 40rpx;
  text-align: center;
  border-radius: 50%;
  font-size: 26rpx;
  font-weight: 700;
  color: #1A1206;
}

.toast-success .toast-icon {
  background: #6FCF97;
}

.toast-error .toast-icon {
  background: var(--danger);
  color: #fff;
}

.toast-text {
  font-size: 28rpx;
  color: var(--text);
  line-height: 1.4;
}
</style>
