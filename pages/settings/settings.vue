<template>
  <view class="settings-page">
    <view class="section">
      <text class="sec-title">时间锁</text>
      <text class="sec-sub">每条消息将在创建 {{ lockYears }} 年后解锁。仅影响之后的新消息。</text>

      <view class="lock-set">
        <text class="lock-val">{{ lockYears }} 年</text>
        <slider
          class="lock-slider"
          :min="1"
          :max="10"
          :value="lockYears"
          :step="1"
          activeColor="#D4A857"
          backgroundColor="#2B2B3A"
          block-size="20"
          @changing="onSlide"
          @change="onSlide"
        />
        <view class="lock-scale">
          <text>1年</text>
          <text>10年</text>
        </view>
        <button class="save-btn" hover-class="save-hover" @click="onSave">保存设置</button>
      </view>

      <!-- <view class="bypass-row">
        <view class="bypass-text">
          <text class="bypass-label">测试模式 · 跳过时间锁</text>
          <text class="bypass-sub">开启后，锁定的消息立即可查看（仅用于调试）</text>
        </view>
        <switch :checked="bypassLock" color="#D4A857" @change="onToggleBypass" />
      </view> -->
    </view>

    <view class="section">
      <text class="sec-title">关于尽薪</text>
      <text class="about">{{ about }}</text>
    </view>

    <view class="logout" @click="onLogout">
      <text>退出登录</text>
    </view>

    <text class="version">尽薪 v1.0.0</text>
    <app-dialog />
  </view>
</template>

<script>
import { callCloud } from '@/utils/api'
import { logout, requireLogin } from '@/utils/auth'

export default {
  data() {
    return {
      lockYears: 1,
      bypassLock: false,
      about: '假设人有一百岁。从你绑定微信、填入生日那刻起，尽薪开始倒数。\n\n每天，你可以留一句话，或一段声音，或一段视频，交给时间保管。它们会在你设定的年限后，回到你面前。\n\n每个微信账号仅有一次开启的机会，生日不可更改——因为时间，从不为谁重来。'
    }
  },
  onShow() {
    // 未登录拦截：弹窗提示前往登录；取消则回到首页
    if (!requireLogin({ onCancel: () => uni.switchTab({ url: '/pages/index/index' }) })) return
    this.loadSettings()
  },
  methods: {
    async loadSettings() {
      try {
        const data = await callCloud('get-home-data')
        if (data.lockYears) this.lockYears = data.lockYears
        if (typeof data.bypassLock === 'boolean') this.bypassLock = data.bypassLock
      } catch (e) {}
    },
    onSlide(e) {
      this.lockYears = e.detail.value
    },
    async onSave() {
      this.$showLoading('保存中')
      try {
        await callCloud('user-settings', { lockYears: this.lockYears })
        this.$hideLoading()
        this.$toast('已保存', { type: 'success' })
      } catch (e) {
        this.$hideLoading()
        this.$toast(e.message || '保存失败')
      }
    },
    async onToggleBypass(e) {
      const val = e.detail.value
      this.bypassLock = val
      this.$showLoading('')
      try {
        await callCloud('user-settings', { bypassLock: val })
        this.$hideLoading()
        this.$toast(val ? '已开启：可查看锁定消息' : '已关闭：恢复时间锁', { type: 'success' })
      } catch (err) {
        this.bypassLock = !val
        this.$hideLoading()
        this.$toast(err.message || '操作失败')
      }
    },
    async onLogout() {
      const res = await this.$modal({
        title: '退出登录',
        content: '账号将保留，下次登录仍是同一个你。'
      })
      if (res.confirm) {
        logout()
        uni.reLaunch({ url: '/pages/login/login' })
      }
    }
  }
}
</script>

<style scoped>
.settings-page {
  min-height: 100vh;
  padding: 60rpx 60rpx 80rpx;
  background: transparent;
}

.section {
  margin-bottom: 60rpx;
}

.sec-title {
  font-size: 34rpx;
  color: var(--text);
  font-weight: 500;
}

.sec-sub {
  display: block;
  margin-top: 16rpx;
  font-size: 26rpx;
  color: var(--text-2);
  line-height: 1.6;
}

.lock-set {
  margin-top: 40rpx;
  background: var(--surface);
  border-radius: var(--radius);
  padding: 40rpx 36rpx;
}

.lock-val {
  font-size: 48rpx;
  color: var(--accent);
  font-weight: 500;
}

.lock-slider {
  margin-top: 30rpx;
}

.lock-scale {
  display: flex;
  justify-content: space-between;
  font-size: 22rpx;
  color: var(--text-3);
  margin-top: 8rpx;
}

.save-btn {
  margin-top: 40rpx;
  width: 100%;
  height: 84rpx;
  line-height: 84rpx;
  border-radius: 42rpx;
  background: var(--accent);
  color: #1A1206;
  font-size: 28rpx;
  font-weight: 500;
}

.save-hover {
  opacity: 0.85;
}

.bypass-row {
  margin-top: 36rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--surface);
  border-radius: var(--radius);
  padding: 32rpx 36rpx;
}

.bypass-text {
  flex: 1;
  padding-right: 24rpx;
}

.bypass-label {
  font-size: 30rpx;
  color: var(--text);
}

.bypass-sub {
  display: block;
  margin-top: 10rpx;
  font-size: 22rpx;
  color: var(--text-3);
  line-height: 1.5;
}

.about {
  display: block;
  margin-top: 28rpx;
  font-size: 28rpx;
  color: var(--text-2);
  line-height: 1.9;
  white-space: pre-wrap;
}

.logout {
  margin-top: 180rpx;
  background: var(--surface);
  border-radius: var(--radius);
  padding: 36rpx;
  text-align: center;
  font-size: 28rpx;
  color: var(--text-2);
}

.version {
  display: block;
  text-align: center;
  margin-top: 90rpx;
  font-size: 22rpx;
  color: var(--text-3);
}
</style>
