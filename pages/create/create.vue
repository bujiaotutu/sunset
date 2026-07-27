<template>
  <view class="create-page">
    <view class="tabs">
      <view class="tab" :class="{ active: tab === 'audio' }" @click="switchTab('audio')">语音</view>
      <view class="tab" :class="{ active: tab === 'text' }" @click="switchTab('text')">文字</view>
    </view>

    <!-- 已记录提示 -->
    <view v-if="todayRecorded" class="done-box">
      <text class="done-title">今天已经留过声了</text>
      <text class="done-sub">明天的你，依然可以来这里</text>
    </view>

    <!-- 语音模式 -->
    <block v-else-if="tab === 'audio'">
      <view class="audio-area">
        <block v-if="audioState === 'idle'">
          <view class="mic-btn" hover-class="mic-hover" @click="startRecord">
            <text class="mic-icon">●</text>
          </view>
          <text class="hint">点击开始录音</text>
        </block>

        <block v-else-if="audioState === 'recording'">
          <view class="rec-dot"></view>
          <text class="rec-time">{{ recSeconds }}″</text>
          <view class="rec-stop-btn" hover-class="submit-hover" @click="stopRecord">结束录音</view>
          <text class="hint">点击上方按钮，结束本次录音</text>
        </block>

        <block v-else>
          <view class="player">
            <view class="play-btn" @click="togglePlay">
              <text>{{ playing ? '❚❚' : '▶' }}</text>
            </view>
            <text class="player-time">{{ recSeconds }}″</text>
          </view>
          <view class="row">
            <text class="link" @click="resetRecord">重新录制</text>
          </view>
        </block>
      </view>
    </block>

    <!-- 文字模式 -->
    <block v-else>
      <textarea
        v-if="!todayRecorded"
        class="text-input"
        v-model="textContent"
        :maxlength="500"
        placeholder="写给未来的自己…"
        placeholder-style="color:#70707E"
      />
      <text v-if="!todayRecorded" class="counter">{{ textContent.length }}/500</text>
    </block>

    <view class="foot" v-if="!todayRecorded">
      <button
        class="submit-btn"
        :class="{ disabled: !canSubmit }"
        :disabled="!canSubmit"
        hover-class="submit-hover"
        @click="onSubmit"
      >封存到 {{ lockYears }} 年后</button>
    </view>
    <app-dialog />
  </view>
</template>

<script>
import { callCloud } from '@/utils/api'
import { getUserInfo } from '@/utils/auth'

export default {
  data() {
    return {
      tab: 'audio',
      todayRecorded: false,
      lockYears: 1,
      // 语音
      audioState: 'idle', // idle | recording | recorded
      recSeconds: 0,
      tempFilePath: '',
      playing: false,
      // 文字
      textContent: '',
      // 内部
      recorder: null,
      recTimer: null,
      audioCtx: null
    }
  },
  computed: {
    canSubmit() {
      if (this.tab === 'audio') return this.audioState === 'recorded'
      return this.textContent.trim().length > 0
    }
  },
  onLoad() {
    const user = getUserInfo()
    if (!user) {
      uni.reLaunch({ url: '/pages/login/login' })
      return
    }
    if (!user.is_initialized) {
      uni.reLaunch({ url: '/pages/setup/setup' })
      return
    }
    this.initRecorder()
    this.checkToday()
  },
  onUnload() {
    this.cleanup()
  },
  methods: {
    async checkToday() {
      try {
        const data = await callCloud('get-home-data')
        this.todayRecorded = data.todayRecorded
        this.lockYears = data.lockYears || 1
      } catch (e) {
        // 忽略，提交时再校验
      }
    },
    initRecorder() {
      this.recorder = uni.getRecorderManager()
      this.recorder.onStart(() => {
        this.audioState = 'recording'
        this.recSeconds = 0
        this.recTimer = setInterval(() => {
          this.recSeconds++
        }, 1000)
      })
      this.recorder.onStop((res) => {
        clearInterval(this.recTimer)
        this.tempFilePath = res.tempFilePath
        this.recSeconds = Math.max(1, Math.round((res.duration || 0) / 1000))
        this.audioState = 'recorded'
      })
      this.recorder.onError((err) => {
        clearInterval(this.recTimer)
        this.audioState = 'idle'
        this.$toast('录音失败，请检查麦克风权限')
      })
    },
    // 录音授权预检：首次主动申请 scope.record，被拒则引导去设置
    async ensureRecordAuth() {
      try {
        const setting = await uni.getSetting()
        const auth = setting.authSetting['scope.record']
        if (auth === false) {
          const res = await this.$modal({
            title: '需要麦克风权限',
            content: '录音功能需要授权麦克风，请在设置中开启。',
            confirmText: '去设置',
            cancelText: '取消'
          })
          if (res.confirm) await uni.openSetting()
          return false
        }
        if (auth === undefined) {
          try {
            await uni.authorize({ scope: 'scope.record' })
          } catch (e) {
            const res = await this.$modal({
              title: '需要麦克风权限',
              content: '录音功能需要授权麦克风，请在设置中开启。',
              confirmText: '去设置',
              cancelText: '取消'
            })
            if (res.confirm) await uni.openSetting()
            return false
          }
        }
        return true
      } catch (e) {
        // 读取设置失败，直接尝试录音，交由 onError 兜底
        return true
      }
    },
    async startRecord() {
      const ok = await this.ensureRecordAuth()
      if (!ok) return
      this.recorder.start({
        duration: 600000,
        format: 'mp3',
        sampleRate: 44100,
        numberOfChannels: 1,
        encodeBitRate: 192000
      })
    },
    stopRecord() {
      if (this.audioState === 'recording') {
        this.recorder.stop()
      }
    },
    resetRecord() {
      this.audioState = 'idle'
      this.tempFilePath = ''
      this.recSeconds = 0
      this.stopPlay()
    },
    togglePlay() {
      if (!this.audioCtx) {
        this.audioCtx = uni.createInnerAudioContext()
        this.audioCtx.src = this.tempFilePath
        this.audioCtx.onEnded(() => {
          this.playing = false
        })
      }
      if (this.playing) {
        this.audioCtx.pause()
        this.playing = false
      } else {
        this.audioCtx.play()
        this.playing = true
      }
    },
    stopPlay() {
      if (this.audioCtx) {
        this.audioCtx.stop()
        this.playing = false
      }
    },
    switchTab(t) {
      if (this.todayRecorded) return
      this.tab = t
      if (t === 'text') this.stopPlay()
    },
    async onSubmit() {
      this.$showLoading('封存中')
      try {
        if (this.tab === 'audio') {
          const user = getUserInfo()
          const ext = 'mp3'
          const cloudPath = `audio/${user._id || user.openid}_${Date.now()}.${ext}`
          const upRes = await uniCloud.uploadFile({
            filePath: this.tempFilePath,
            cloudPath
          })
          await callCloud('message-create', {
            type: 'audio',
            audioFileId: upRes.fileID,
            audioDuration: this.recSeconds
          })
        } else {
          await callCloud('message-create', {
            type: 'text',
            content: this.textContent
          })
        }
        this.$hideLoading()
        this.$toast('已封存', { type: 'success' })
        setTimeout(() => {
          uni.switchTab({ url: '/pages/index/index' })
        }, 800)
      } catch (e) {
        this.$hideLoading()
        this.$toast(e.message || '提交失败')
      }
    },
    cleanup() {
      clearInterval(this.recTimer)
      if (this.audioCtx) {
        this.audioCtx.destroy()
        this.audioCtx = null
      }
    }
  }
}
</script>

<style scoped>
.create-page {
  min-height: 100vh;
  padding: 40rpx 60rpx 60rpx;
  background: transparent;
  display: flex;
  flex-direction: column;
}

.tabs {
  display: flex;
  gap: 16rpx;
  align-self: center;
  background: var(--surface);
  border-radius: 40rpx;
  padding: 8rpx;
}

.tab {
  padding: 16rpx 48rpx;
  font-size: 28rpx;
  color: var(--text-2);
  border-radius: 32rpx;
}

.tab.active {
  background: var(--surface-2);
  color: var(--text);
}

.audio-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.mic-btn {
  width: 200rpx;
  height: 200rpx;
  border-radius: 50%;
  background: var(--accent);
  display: flex;
  align-items: center;
  justify-content: center;
}

.mic-hover {
  transform: scale(0.95);
}

.mic-icon {
  color: #1A1206;
  font-size: 64rpx;
}

.hint {
  margin-top: 40rpx;
  font-size: 26rpx;
  color: var(--text-3);
}

.rec-dot {
  width: 28rpx;
  height: 28rpx;
  border-radius: 50%;
  background: var(--danger);
  animation: pulse 1s infinite;
}

@keyframes pulse {
  0% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(1.3); }
  100% { opacity: 1; transform: scale(1); }
}

.rec-time {
  margin-top: 28rpx;
  font-size: 72rpx;
  color: var(--text);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.rec-stop-btn {
  margin-top: 40rpx;
  padding: 24rpx 72rpx;
  border-radius: 46rpx;
  background: var(--accent);
  color: #1A1206;
  font-size: 30rpx;
  font-weight: 500;
}

.player {
  display: flex;
  align-items: center;
  gap: 32rpx;
}

.play-btn {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: var(--surface-2);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text);
  font-size: 40rpx;
}

.player-time {
  font-size: 48rpx;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}

.row {
  margin-top: 36rpx;
}

.link {
  font-size: 28rpx;
  color: var(--accent);
}

.text-input {
  flex: 1;
  margin-top: 40rpx;
  width: 100%;
  font-size: 32rpx;
  line-height: 1.7;
  color: var(--text);
  background: transparent;
}

.counter {
  margin-top: 16rpx;
  text-align: right;
  font-size: 24rpx;
  color: var(--text-3);
}

.done-box {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.done-title {
  font-size: 36rpx;
  color: var(--text);
}

.done-sub {
  margin-top: 20rpx;
  font-size: 26rpx;
  color: var(--text-2);
}

.foot {
  margin-top: auto;
}

.submit-btn {
  width: 100%;
  height: 92rpx;
  line-height: 92rpx;
  border-radius: 46rpx;
  background: var(--accent);
  color: #1A1206;
  font-size: 30rpx;
  font-weight: 500;
}

.submit-btn.disabled {
  background: var(--surface-2);
  color: var(--text-3);
}

.submit-hover {
  opacity: 0.85;
}
</style>
