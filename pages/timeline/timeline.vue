<template>
  <view class="timeline-page">
    <view v-if="list.length === 0 && !loading" class="empty">
      <text class="empty-title">还没有封存任何声音</text>
      <text class="empty-sub">从倒计时页，留下第一条吧</text>
    </view>

    <scroll-view
      v-else
      class="tl-scroll"
      scroll-y
      :refresher-enabled="true"
      :refresher-triggered="refreshing"
      @refresherrefresh="onPullDownRefresh"
      @scrolltolower="onReachBottom"
    >
      <view
        v-for="item in list"
        :key="item.id"
        class="msg-card"
        :class="{ locked: item.isLocked }"
        @click="onTap(item)"
      >
        <view class="msg-top">
          <text class="msg-date">{{ formatDateCn(item.date) }}</text>
          <text class="msg-type" :class="item.type">{{ item.type === 'audio' ? '语音' : (item.type === 'video' ? '视频' : '文字') }}</text>
        </view>

        <block v-if="item.isLocked">
          <text class="msg-locked">🔒 {{ item.unlockDateStr }} 解锁</text>
        </block>
        <block v-else-if="item.type === 'text'">
          <text class="msg-text">{{ item.content }}</text>
        </block>
        <block v-else-if="item.type === 'video'">
          <text class="msg-video">▦ 一段 {{ item.videoDuration }}″ 的视频</text>
        </block>
        <block v-else>
          <text class="msg-audio">♪ 一段 {{ item.audioDuration }}″ 的语音</text>
        </block>
      </view>

      <view v-if="loading" class="load-more">加载中…</view>
      <view v-else-if="!hasMore && list.length > 0" class="load-more">— 没有更多了 —</view>
    </scroll-view>

    <app-dialog />
  </view>
</template>

<script>
import { callCloud } from '@/utils/api'
import { requireLogin } from '@/utils/auth'
import { formatDateCn } from '@/utils/date'
import { setCurrentMessage } from '@/utils/current'

export default {
  data() {
    return {
      list: [],
      page: 1,
      pageSize: 20,
      hasMore: true,
      loading: false,
      refreshing: false
    }
  },
  onShow() {
    // 未登录拦截：弹窗提示前往登录；取消则回到首页
    if (!requireLogin({ onCancel: () => uni.switchTab({ url: '/pages/index/index' }) })) return
    // 每次进入刷新（可能刚新增了今日消息）
    this.page = 1
    this.hasMore = true
    this.loadList(true)
  },
  onPullDownRefresh() {
    this.page = 1
    this.hasMore = true
    this.refreshing = true
    this.loadList(true).then(() => {
      // scroll-view 的 refresher 由 :refresher-triggered 控制，加载完成后置 false 即收起
      this.refreshing = false
    })
  },
  onReachBottom() {
    if (this.hasMore && !this.loading) {
      this.loadList(false)
    }
  },
  methods: {
    formatDateCn,
    async loadList(reset) {
      if (this.loading) return
      this.loading = true
      try {
        const data = await callCloud('message-list', {
          page: this.page,
          pageSize: this.pageSize
        })
        const arr = reset ? data.list : this.list.concat(data.list)
        this.list = arr
        this.hasMore = data.hasMore
        if (data.hasMore) this.page++
      } catch (e) {
        if (e.message) this.$toast(e.message)
      } finally {
        this.loading = false
      }
    },
    onTap(item) {
      if (item.isLocked) {
        this.$toast(item.unlockDateStr + ' 解锁')
        return
      }
      setCurrentMessage(item)
      uni.navigateTo({ url: '/pages/detail/detail' })
    }
  }
}
</script>

<style scoped>
.timeline-page {
  height: 100vh;
  box-sizing: border-box;
  overflow: hidden;
  padding: 30rpx 40rpx 60rpx;
  background: transparent;
}

.tl-scroll {
  height: 100%;
  -webkit-overflow-scrolling: touch;
}

.empty {
  margin-top: 200rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.empty-title {
  font-size: 32rpx;
  color: var(--text-2);
}

.empty-sub {
  margin-top: 16rpx;
  font-size: 26rpx;
  color: var(--text-3);
}

.msg-card {
  background: var(--surface);
  border-radius: var(--radius);
  padding: 36rpx 36rpx;
  margin-bottom: 24rpx;
}

.msg-card.locked {
  opacity: 0.7;
}

.msg-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.msg-date {
  font-size: 30rpx;
  color: var(--text);
  font-weight: 500;
}

.msg-type {
  font-size: 22rpx;
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
  color: var(--text-2);
  background: var(--surface-2);
}

.msg-type.audio {
  color: var(--accent);
}

.msg-type.video {
  color: var(--accent);
}

.msg-text {
  margin-top: 20rpx;
  font-size: 28rpx;
  color: var(--text-2);
  line-height: 1.6;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
}

.msg-audio {
  margin-top: 20rpx;
  font-size: 28rpx;
  color: var(--accent);
}

.msg-video {
  margin-top: 20rpx;
  font-size: 28rpx;
  color: var(--accent);
}

.msg-locked {
  margin-top: 20rpx;
  font-size: 26rpx;
  color: var(--text-3);
}

.load-more {
  text-align: center;
  font-size: 24rpx;
  color: var(--text-3);
  padding: 30rpx 0;
}
</style>
