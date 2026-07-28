<template>
  <view class="setup-page">
    <view class="head">
      <text class="title">先告诉我你的生日</text>
      <text class="sub">这是你与尽薪的契约，设置后不可更改</text>
    </view>

    <picker
      class="picker-wrap"
      mode="date"
      :value="birthDate || today"
      start="1900-01-01"
      :end="today"
      @change="onDateChange"
    >
      <view class="picker-card">
        <text class="picker-label">出生日期</text>
        <text class="picker-value" :class="{ placeholder: !birthDate }">
          {{ birthDate ? birthDate : '请选择年月日' }}
        </text>
      </view>
    </picker>

    <view class="foot">
      <button
        class="confirm-btn"
        :class="{ disabled: !birthDate }"
        :disabled="!birthDate"
        hover-class="confirm-hover"
        @click="onConfirm"
      >确定，开始倒计时</button>
    </view>
    <app-dialog />
  </view>
</template>

<script>
import { callCloud } from '@/utils/api'
import { getUserInfo, setUserInfo } from '@/utils/auth'
import { getBeijingDateStr } from '@/utils/date'

export default {
  data() {
    return {
      today: getBeijingDateStr(),
      birthDate: ''
    }
  },
  onLoad() {
    const user = getUserInfo()
    if (!user) {
      uni.reLaunch({ url: '/pages/login/login' })
      return
    }
    if (user.is_initialized) {
      uni.reLaunch({ url: '/pages/index/index' })
    }
  },
  methods: {
    onDateChange(e) {
      this.birthDate = e.detail.value
    },
    async onConfirm() {
      if (!this.birthDate) return
      // 转时间戳（按本地零点，避免 iOS 解析 UTC 偏差）
      const ts = new Date(this.birthDate.replace(/-/g, '/')).getTime()
      this.$showLoading('保存中')
      try {
        const user = await callCloud('user-setup', { birthDate: ts })
        setUserInfo(user)
        this.$hideLoading()
        uni.reLaunch({ url: '/pages/index/index' })
      } catch (e) {
        this.$hideLoading()
        this.$toast(e.message || '设置失败')
      }
    }
  }
}
</script>

<style scoped>
.setup-page {
  min-height: 100vh;
  padding: 160rpx 60rpx 100rpx;
  background: transparent;
  display: flex;
  flex-direction: column;
}

.head {
  display: flex;
  flex-direction: column;
}

.title {
  font-size: 48rpx;
  font-weight: 500;
  color: var(--text);
  letter-spacing: 2rpx;
}

.sub {
  margin-top: 24rpx;
  font-size: 26rpx;
  color: var(--text-2);
  line-height: 1.6;
}

.picker-wrap {
  margin-top: 100rpx;
  display: block;
}

.picker-card {
  background: var(--surface);
  border-radius: var(--radius);
  padding: 40rpx 36rpx;
  display: flex;
  flex-direction: column;
}

.picker-label {
  font-size: 24rpx;
  color: var(--text-3);
  letter-spacing: 2rpx;
}

.picker-value {
  margin-top: 16rpx;
  font-size: 44rpx;
  color: var(--text);
  font-weight: 500;
}

.picker-value.placeholder {
  color: var(--text-3);
  font-weight: 400;
}

.foot {
  margin-top: auto;
}

.confirm-btn {
  width: 100%;
  height: 92rpx;
  line-height: 92rpx;
  border-radius: 46rpx;
  background: var(--accent);
  color: #1A1206;
  font-size: 30rpx;
  font-weight: 500;
}

.confirm-btn.disabled {
  background: var(--surface-2);
  color: var(--text-3);
}

.confirm-hover {
  opacity: 0.85;
}
</style>
