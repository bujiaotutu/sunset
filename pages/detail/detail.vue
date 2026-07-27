<template>
  <view class="detail-page">
    <block v-if="msg">
      <view class="head">
        <text class="date">{{ formatDateCn(msg.date) }}</text>
        <text class="type" :class="msg.type">{{ msg.type === 'audio' ? '语音' : '文字' }}</text>
      </view>

      <view v-if="msg.isLocked" class="locked-box">
        <text class="locked-icon">🔒</text>
        <text class="locked-text">这条消息还在时间里</text>
        <text class="locked-sub">{{ msg.unlockDateStr }} 才能回到你面前</text>
      </view>

      <block v-else-if="msg.type === 'text'">
        <text class="content">{{ msg.content }}</text>
      </block>

      <block v-else>
        <view class="audio-player">
          <view class="play-btn" @click="togglePlay">
            <text>{{ playing ? '❚❚' : '▶' }}</text>
          </view>
          <view class="wave">
            <view
              v-for="(b, i) in bars"
              :key="i"
              class="bar"
              :style="{ height: (b * (playing ? 1 : 0.6)) + 'rpx', opacity: playing ? 1 : 0.5 }"
            ></view>
          </view>
          <text class="dur">{{ msg.audioDuration }}″</text>
        </view>
      </block>

      <view class="foot-info">
        <text class="fi-text">这是你 {{ daysAgo }} 天前留下的</text>
        <text class="fi-sub" v-if="!msg.isLocked">已于 {{ formatDateCn(msg.date) }} 解锁</text>
      </view>
    </block>

    <view v-else class="empty">
      <text class="empty-title">消息已不在</text>
      <text class="empty-sub">请从时光轴进入</text>
    </view>
    <app-dialog />
  </view>
</template>

<script>
import { getCurrentMessage } from '@/utils/current'
import { formatDateCn } from '@/utils/date'

export default {
  data() {
    return {
      msg: null,
      playing: false,
      audioCtx: null,
      daysAgo: 0,
      bars: [20, 36, 28, 44, 32, 50, 24, 40, 30, 46, 22, 38, 28, 42, 26, 34]
    }
  },
  onLoad() {
    const m = getCurrentMessage()
    if (!m) {
      this.msg = null
      return
    }
    this.msg = m
    this.daysAgo = Math.max(0, Math.floor((Date.now() - m.createTime) / 86400000))
    if (m.type === 'audio' && !m.isLocked) {
      this.prepareAudio(m.audioFileId)
    }
  },
  onUnload() {
    if (this.audioCtx) {
      this.audioCtx.destroy()
      this.audioCtx = null
    }
  },
  methods: {
    formatDateCn,
    async prepareAudio(fileId) {
      try {
        const res = await uniCloud.getTempFileURL({ fileList: [fileId] })
        const url = res.fileList && res.fileList[0] && res.fileList[0].tempFileURL
        if (url) {
          this.audioCtx = uni.createInnerAudioContext()
          this.audioCtx.src = url
          this.audioCtx.onEnded(() => {
            this.playing = false
          })
        }
      } catch (e) {
        this.$toast('音频加载失败')
      }
    },
    togglePlay() {
      if (!this.audioCtx) return
      if (this.playing) {
        this.audioCtx.pause()
        this.playing = false
      } else {
        this.audioCtx.play()
        this.playing = true
      }
    }
  }
}
</script>

<style scoped>
.detail-page {
  min-height: 100vh;
  padding: 60rpx 60rpx 80rpx;
  background: transparent;
}

.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.date {
  font-size: 40rpx;
  color: var(--text);
  font-weight: 500;
}

.type {
  font-size: 22rpx;
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
  color: var(--text-2);
  background: var(--surface-2);
}

.type.audio {
  color: var(--accent);
}

.content {
  margin-top: 60rpx;
  font-size: 36rpx;
  line-height: 1.9;
  color: var(--text);
  white-space: pre-wrap;
}

.locked-box {
  margin-top: 120rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.locked-icon {
  font-size: 80rpx;
}

.locked-text {
  margin-top: 30rpx;
  font-size: 32rpx;
  color: var(--text-2);
}

.locked-sub {
  margin-top: 16rpx;
  font-size: 26rpx;
  color: var(--text-3);
}

.audio-player {
  margin-top: 80rpx;
  background: var(--surface);
  border-radius: var(--radius);
  padding: 40rpx;
  display: flex;
  align-items: center;
  gap: 28rpx;
}

.play-btn {
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: var(--accent);
  color: #1A1206;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32rpx;
  flex-shrink: 0;
}

.wave {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 6rpx;
  height: 60rpx;
}

.bar {
  flex: 1;
  background: var(--accent);
  border-radius: 4rpx;
  transition: height 0.2s, opacity 0.2s;
}

.dur {
  font-size: 26rpx;
  color: var(--text-2);
  flex-shrink: 0;
}

.foot-info {
  margin-top: 100rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.fi-text {
  font-size: 26rpx;
  color: var(--text-3);
}

.fi-sub {
  margin-top: 10rpx;
  font-size: 24rpx;
  color: var(--text-3);
}

.empty {
  margin-top: 240rpx;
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
</style>
