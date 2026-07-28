<template>
  <view class="detail-page">
    <block v-if="msg">
      <view class="head">
        <text class="date">{{ formatDateCn(msg.date) }}</text>
        <text class="type" :class="msg.type">{{ msg.type === 'audio' ? '语音' : (msg.type === 'video' ? '视频' : '文字') }}</text>
      </view>

      <view v-if="msg.isLocked" class="locked-box">
        <text class="locked-icon">🔒</text>
        <text class="locked-text">这条消息还在时间里</text>
        <text class="locked-sub">{{ msg.unlockDateStr }} 才能回到你面前</text>
      </view>

      <block v-else-if="msg.type === 'text'">
        <text class="content">{{ msg.content }}</text>
      </block>

      <block v-else-if="msg.type === 'video'">
        <view class="video-player">
          <view v-if="!videoUrl" class="video-loading">
            <text class="vl-text">视频加载中…</text>
          </view>
          <video
            v-else
            class="v-player"
            :src="videoUrl"
            controls
            object-fit="contain"
            :show-center-play-btn="true"
            @error="onVideoError"
          ></video>
          <text class="dur">{{ msg.videoDuration }}″</text>
        </view>
      </block>

      <block v-else>
        <view class="audio-player">
          <view class="play-btn" @click="togglePlay">
            <text>{{ playing ? '❚❚' : '▶' }}</text>
          </view>
          <view class="audio-main">
            <view class="wave">
              <view
                v-for="(b, i) in bars"
                :key="i"
                class="bar"
                :style="{ height: (b * (playing ? 1 : 0.6)) + 'rpx', opacity: playing ? 1 : 0.5 }"
              ></view>
            </view>
            <view class="progress-row">
              <text class="time">{{ formatTime(currentTime) }}</text>
              <slider
                class="progress"
                :value="currentTime"
                :max="duration || msg.audioDuration || 0"
                activeColor="#E2B86A"
                backgroundColor="#2B2B3A"
                block-size="14"
                @changing="onSeek"
                @change="onSeek"
              />
              <text class="time">{{ formatTime(duration || msg.audioDuration) }}</text>
            </view>
          </view>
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
      videoUrl: '',
      currentTime: 0,
      duration: 0,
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
    if (m.type === 'video' && !m.isLocked) {
      this.prepareVideo(m.videoFileId)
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
        if (!url) {
          this.$toast('音频地址获取失败')
          return
        }
        const ctx = uni.createInnerAudioContext()
        // 关键：关闭"跟随系统静音"，否则手机静音模式下播放无声
        ctx.obeyMuteSwitch = false
        ctx.src = url
        ctx.onCanplay(() => {
          this.duration = ctx.duration || this.msg.audioDuration || 0
        })
        ctx.onTimeUpdate(() => {
          this.currentTime = ctx.currentTime || 0
        })
        ctx.onPlay(() => { this.playing = true })
        ctx.onPause(() => { this.playing = false })
        ctx.onEnded(() => {
          this.playing = false
          this.currentTime = 0
        })
        ctx.onError((err) => {
          this.playing = false
          this.$toast('音频播放失败：' + (err && err.errMsg ? err.errMsg : '未知错误'))
        })
        this.audioCtx = ctx
      } catch (e) {
        this.$toast('音频加载失败')
      }
    },
    async prepareVideo(fileId) {
      if (!fileId) {
        this.$toast('视频未找到')
        return
      }
      try {
        const res = await uniCloud.getTempFileURL({ fileList: [fileId] })
        const url = res.fileList && res.fileList[0] && res.fileList[0].tempFileURL
        if (!url) {
          this.$toast('视频地址获取失败')
          return
        }
        // 关键：地址就绪后再挂载 <video>（v-if），避免空 src 挂载后不重新加载
        this.videoUrl = url
      } catch (e) {
        this.$toast('视频加载失败')
      }
    },
    onVideoError() {
      this.$toast('视频播放失败，请重试')
    },
    togglePlay() {
      if (!this.audioCtx) {
        this.$toast('音频加载中，请稍候')
        return
      }
      if (this.playing) {
        this.audioCtx.pause()
        this.playing = false
      } else {
        this.audioCtx.play()
        this.playing = true
      }
    },
    onSeek(e) {
      const t = e.detail.value
      this.currentTime = t
      if (this.audioCtx) this.audioCtx.seek(t)
    },
    formatTime(sec) {
      sec = Math.max(0, Math.floor(sec || 0))
      const m = Math.floor(sec / 60)
      const s = sec % 60
      return (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s)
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

.video-player {
  margin-top: 80rpx;
  background: var(--surface);
  border-radius: var(--radius);
  padding: 24rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20rpx;
}

.v-player {
  width: 100%;
  height: 520rpx;
  border-radius: 16rpx;
  background: #000;
}

.video-loading {
  width: 100%;
  height: 520rpx;
  border-radius: 16rpx;
  background: #000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.vl-text {
  font-size: 26rpx;
  color: var(--text-2);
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

.audio-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 18rpx;
  min-width: 0;
}

.progress-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.progress {
  flex: 1;
}

.time {
  font-size: 22rpx;
  color: var(--text-2);
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
  min-width: 60rpx;
  text-align: center;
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
