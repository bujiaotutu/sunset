<template>
  <view class="index-page">
    <view class="count">
      <text class="count-label">尽薪还有</text>
      <view class="count-num">
        <text class="num">{{ home.remainingDays }}</text>
        <text class="unit">天</text>
      </view>
      <text class="count-sub">已度过 {{ home.livedDays }} 天 · 共 {{ home.totalDays }} 天</text>

      <view class="bar">
        <view class="bar-fill" :style="{ width: home.percent + '%' }"></view>
      </view>
      <text class="bar-cap">你已走过人生的 {{ home.percent }}%</text>
    </view>

      <view class="card" @click="goCreate">
        <block v-if="!loggedIn">
          <text class="card-title">登录后，开启你的倒计时</text>
          <text class="card-sub">每天留一句给未来的自己</text>
          <text class="card-action">去登录 ›</text>
        </block>
        <block v-else-if="!home.todayRecorded">
          <text class="card-title">今天还没留声</text>
          <text class="card-sub">说点什么，或录一段声音，留给未来的自己</text>
          <text class="card-action">去记录 ›</text>
        </block>
        <block v-else>
          <text class="card-title">今天的你，已留下</text>
          <text class="card-sub">明天再来。它会在 {{ home.lockYears }} 年后回到你面前</text>
          <text class="card-action done">已完成 ✓</text>
        </block>
      </view>

      <view class="quick">
        <view class="quick-item" @click="goTimeline">
          <text class="quick-num">{{ loggedIn ? totalCount : '—' }}<text class="quick-unit">条</text></text>
          <text class="quick-label">封存的声音</text>
        </view>
        <view class="quick-item" @click="goSettings">
          <text class="quick-num">{{ loggedIn ? home.lockYears : '—' }}<text class="quick-unit">年</text></text>
          <text class="quick-label">时间锁</text>
        </view>
      </view>
    <app-dialog />
  </view>
</template>

<script>
import { callCloud } from '@/utils/api'
import { getUserInfo, isLoggedIn, requireLogin } from '@/utils/auth'

export default {
  data() {
    return {
      loggedIn: false,
      home: {
        remainingDays: '—',
        livedDays: 0,
        totalDays: 0,
        percent: 0,
        lockYears: 1,
        todayRecorded: false
      },
      totalCount: 0
    }
  },
  onShow() {
    this.loggedIn = isLoggedIn()
    if (!this.loggedIn) {
      // 未登录：展示预览态，由功能点击触发登录弹窗（不再强制跳登录）
      return
    }
    const user = getUserInfo()
    if (user && !user.is_initialized) {
      uni.reLaunch({ url: '/pages/setup/setup' })
      return
    }
    this.loadHome()
  },
  methods: {
    async loadHome() {
      try {
        const data = await callCloud('get-home-data')
        if (data.isInitialized === false) {
          uni.reLaunch({ url: '/pages/setup/setup' })
          return
        }
        this.home = data
        this.totalCount = data.messageCount || 0
      } catch (e) {
        if (e.message) this.$toast(e.message)
      }
    },
    goCreate() {
      if (!requireLogin()) return
      if (this.home.todayRecorded) {
        this.$toast('今天已经留过声了')
        return
      }
      uni.navigateTo({ url: '/pages/create/create' })
    },
    goTimeline() {
      if (!requireLogin()) return
      uni.switchTab({ url: '/pages/timeline/timeline' })
    },
    goSettings() {
      if (!requireLogin()) return
      uni.switchTab({ url: '/pages/settings/settings' })
    }
  }
}
</script>

<style scoped>
.index-page {
  min-height: 100vh;
  padding: 140rpx 60rpx 60rpx;
  background: transparent;
  display: flex;
  flex-direction: column;
}

.count {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 40rpx;
}

.count-label {
  font-size: 28rpx;
  color: var(--text-2);
  letter-spacing: 4rpx;
}

.count-num {
  margin-top: 20rpx;
  display: flex;
  align-items: baseline;
}

.num {
  font-size: 140rpx;
  font-weight: 500;
  color: var(--text);
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.unit {
  font-size: 40rpx;
  color: var(--text-2);
  margin-left: 12rpx;
}

.count-sub {
  margin-top: 28rpx;
  font-size: 26rpx;
  color: var(--text-2);
}

.bar {
  margin-top: 60rpx;
  width: 100%;
  height: 8rpx;
  border-radius: 4rpx;
  background: var(--surface-2);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 4rpx;
  transition: width 0.6s ease;
}

.bar-cap {
  margin-top: 20rpx;
  font-size: 24rpx;
  color: var(--text-3);
}

.card {
  margin-top: 80rpx;
  background: var(--surface);
  border-radius: var(--radius);
  padding: 44rpx 40rpx;
  display: flex;
  flex-direction: column;
}

.card-title {
  font-size: 32rpx;
  color: var(--text);
  font-weight: 500;
}

.card-sub {
  margin-top: 16rpx;
  font-size: 26rpx;
  color: var(--text-2);
  line-height: 1.6;
}

.card-action {
  margin-top: 28rpx;
  font-size: 28rpx;
  color: var(--accent);
}

.card-action.done {
  color: var(--text-3);
}

.quick {
  margin-top: 40rpx;
  display: flex;
  gap: 24rpx;
}

.quick-item {
  flex: 1;
  background: var(--surface);
  border-radius: var(--radius);
  padding: 36rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.quick-num {
  font-size: 44rpx;
  color: var(--text);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.quick-unit {
  font-size: 24rpx;
  color: var(--text-2);
  margin-left: 4rpx;
}

.quick-label {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: var(--text-3);
}
</style>
