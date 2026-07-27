<template>
  <view class="login-page">
    <view class="brand">
      <text class="brand-title">余生</text>
      <view class="brand-line"></view>
      <text class="brand-sub">人生倒计时 · 每天留一句给未来的自己</text>
    </view>

    <view class="foot">
      <button class="login-btn" hover-class="login-btn-hover" @click="onLogin">微信一键登录</button>
      <text class="tip">登录即代表你同意把这段余生，交给时间</text>
    </view>
    <app-dialog />
  </view>
</template>

<script>
import { wechatLogin, getUserInfo } from '@/utils/auth'

export default {
  onLoad() {
    // 已登录则直接按状态分流
    const user = getUserInfo()
    if (user) {
      if (!user.is_initialized) {
        uni.reLaunch({ url: '/pages/setup/setup' })
      } else {
        uni.reLaunch({ url: '/pages/index/index' })
      }
    }
  },
  methods: {
    async onLogin() {
      this.$showLoading('登录中')
      try {
        const user = await wechatLogin()
        this.$hideLoading()
        if (!user.is_initialized) {
          uni.reLaunch({ url: '/pages/setup/setup' })
        } else {
          uni.reLaunch({ url: '/pages/index/index' })
        }
      } catch (e) {
        this.$hideLoading()
        this.$toast(e.message || '登录失败')
      }
    }
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 180rpx 60rpx 100rpx;
  background: transparent;
}

.brand {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.brand-title {
  font-size: 104rpx;
  font-weight: 600;
  letter-spacing: 18rpx;
  color: var(--text);
  text-shadow: 0 4rpx 30rpx rgba(0, 0, 0, 0.4);
}

.brand-line {
  width: 64rpx;
  height: 4rpx;
  margin-top: 36rpx;
  border-radius: 4rpx;
  background: linear-gradient(90deg, transparent, var(--accent), transparent);
}

.brand-sub {
  margin-top: 32rpx;
  font-size: 26rpx;
  color: var(--text-2);
  letter-spacing: 2rpx;
  text-align: center;
  line-height: 1.6;
}

.foot {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.login-btn {
  width: 100%;
  height: 96rpx;
  line-height: 96rpx;
  border-radius: 48rpx;
  background: linear-gradient(135deg, #E8C07A 0%, #D4A857 100%);
  color: #1A1206;
  font-size: 30rpx;
  font-weight: 600;
  letter-spacing: 2rpx;
  box-shadow: 0 14rpx 34rpx rgba(212, 168, 87, 0.30);
  transition: transform 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease;
}

.login-btn-hover {
  opacity: 0.92;
  transform: translateY(2rpx) scale(0.99);
  box-shadow: 0 6rpx 18rpx rgba(212, 168, 87, 0.22);
}

.tip {
  margin-top: 28rpx;
  font-size: 22rpx;
  color: var(--text-3);
  text-align: center;
}
</style>
