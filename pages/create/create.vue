<template>
  <view class="create-page">
    <view class="tabs">
      <view class="tab" :class="{ active: tab === 'audio' }" @click="switchTab('audio')">语音</view>
      <view class="tab" :class="{ active: tab === 'video' }" @click="switchTab('video')">视频</view>
      <view class="tab" :class="{ active: tab === 'text' }" @click="switchTab('text')">文字</view>
    </view>

    <!-- 已记录提示 -->
    <view v-if="todayRecorded" class="done-box">
      <text class="done-title">今天已经留过了</text>
      <text class="done-sub">明天的你，依然可以来这里</text>
    </view>

    <block v-else>
      <!-- 语音模式 -->
      <block v-if="tab === 'audio'">
        <view class="audio-area">
          <block v-if="audioState === 'idle'">
            <view class="mic-btn" hover-class="mic-hover" @click="startRecord">
              <text class="mic-icon">●</text>
            </view>
            <text class="hint">点击开始录音（最长 30 秒）</text>
          </block>

          <block v-else-if="audioState === 'recording'">
            <view class="rec-dot"></view>
            <text class="rec-time">{{ recSeconds }}″</text>
            <view class="rec-stop-btn" hover-class="submit-hover" @click="stopRecord">结束录音</view>
            <text class="hint">点击上方按钮结束，或 30 秒后自动停止</text>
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

      <!-- 视频模式 -->
      <block v-else-if="tab === 'video'">
        <view class="video-area">
          <block v-if="videoState !== 'recorded'">
            <camera class="cam" device-position="front" flash="off" @error="onCameraError"></camera>
          </block>
          <block v-else>
            <video class="video-preview" :src="videoPath" controls object-fit="contain"></video>
          </block>

          <block v-if="videoState === 'idle'">
            <view class="mic-btn" hover-class="mic-hover" @click="startVideo">
              <text class="mic-icon">●</text>
            </view>
            <text class="hint">点击开始录像（最长 15 秒）</text>
          </block>

          <block v-else-if="videoState === 'recording'">
            <view class="rec-dot"></view>
            <text class="rec-time">{{ videoSeconds }}″</text>
            <view class="rec-stop-btn" hover-class="submit-hover" @click="stopVideo()">结束录像</view>
            <text class="hint">点击上方按钮结束，或 15 秒后自动停止</text>
          </block>

          <block v-else>
            <view class="row">
              <text class="link" @click="resetVideo">重新录制</text>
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
import { getUserInfo, requireLogin } from '@/utils/auth'

const VIDEO_MAX = 15 // 视频最长秒数
const AUDIO_MAX = 30 // 语音最长秒数（毫秒用 30000）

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
      // 视频
      videoState: 'idle', // idle | recording | recorded
      videoSeconds: 0,
      videoPath: '',
      videoDuration: 0,
      cameraCtx: null,
      // 文字
      textContent: '',
      // 内部
      recorder: null,
      recTimer: null,
      audioCtx: null,
      videoTimer: null,
      videoAutoStop: null,
      audioAborted: false,
      videoAborted: false
    }
  },
  computed: {
    canSubmit() {
      if (this.tab === 'audio') return this.audioState === 'recorded'
      if (this.tab === 'video') return this.videoState === 'recorded'
      return this.textContent.trim().length > 0
    }
  },
  onLoad() {
    // 未登录软拦截：弹窗提示，确认跳登录页，取消返回首页（不再硬跳）
    if (!requireLogin({ onCancel: () => uni.navigateBack() })) return
    const user = getUserInfo()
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

    /* ---------------- 语音 ---------------- */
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
        // 切换功能时主动丢弃（aborted），不回写为 recorded
        if (this.audioAborted) return
        this.tempFilePath = res.tempFilePath
        this.recSeconds = Math.max(1, Math.round((res.duration || 0) / 1000))
        this.audioState = 'recorded'
      })
      this.recorder.onError(() => {
        clearInterval(this.recTimer)
        this.audioState = 'idle'
        this.$toast('录音失败，请检查麦克风权限')
      })
    },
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
        return true
      }
    },
    async startRecord() {
      const ok = await this.ensureRecordAuth()
      if (!ok) return
      // 真机兼容关键结论（多轮实测）：
      // ① 用 aac 录音→存云端后，uniCloud CDN 对 .aac 返回的 Content-Type 非 audio/*，
      //    真机 InnerAudioContext 按 Content-Type 选解码器 → AAC 字节被当成未知格式 → 解码失败(onPlay 不触发)；
      //    而本地临时文件靠"内容嗅探"解码，所以 create 页本地能放、detail 页云端放不出。
      // ② 改用标准 MP3（44.1k / 128k 单声道）：MP3 各端最通用，CDN 返回 audio/mpeg，真机直接解码，
      //    本地/云端均可正常播放；早年 errCode:62 是 16k 采样率过小导致，标准 44.1k 不受影响。
      // ③ 扩展名必须与编码一致（.mp3 配 MP3），否则云端同样放不出。
      this.recorder.start({
        duration: AUDIO_MAX * 1000,
        format: 'mp3',
        sampleRate: 44100,
        numberOfChannels: 1,
        encodeBitRate: 128000
      })
    },
    stopRecord() {
      this.audioAborted = false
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

    /* ---------------- 视频 ---------------- */
    ensureCamera() {
      if (!this.cameraCtx) {
        this.$nextTick(() => {
          try {
            this.cameraCtx = uni.createCameraContext()
          } catch (e) {
            // 相机组件尚未就绪，startVideo 时会再尝试
          }
        })
      }
    },
    async ensureCameraAuth() {
      try {
        const setting = await uni.getSetting()
        const auth = setting.authSetting['scope.camera']
        if (auth === false) {
          const res = await this.$modal({
            title: '需要相机权限',
            content: '录像功能需要授权相机，请在设置中开启。',
            confirmText: '去设置',
            cancelText: '取消'
          })
          if (res.confirm) await uni.openSetting()
          return false
        }
        if (auth === undefined) {
          try {
            await uni.authorize({ scope: 'scope.camera' })
          } catch (e) {
            const res = await this.$modal({
              title: '需要相机权限',
              content: '录像功能需要授权相机，请在设置中开启。',
              confirmText: '去设置',
              cancelText: '取消'
            })
            if (res.confirm) await uni.openSetting()
            return false
          }
        }
        return true
      } catch (e) {
        return true
      }
    },
    onCameraError() {
      this.videoState = 'idle'
      this.$toast('相机启动失败，请检查权限')
    },
    async startVideo() {
      const ok = await this.ensureCameraAuth()
      if (!ok) return
      if (!this.cameraCtx) this.cameraCtx = uni.createCameraContext()
      if (!this.cameraCtx) {
        this.$toast('相机初始化失败')
        return
      }
      this.videoSeconds = 0
      this.videoAborted = false
      this.videoState = 'recording'
      this.cameraCtx.startRecord({
        success: () => {
          this.videoState = 'recording'
          this.videoTimer = setInterval(() => {
            this.videoSeconds++
            if (this.videoSeconds >= VIDEO_MAX) this.stopVideo()
          }, 1000)
          // 兜底：到时强制停止
          this.videoAutoStop = setTimeout(() => this.stopVideo(), VIDEO_MAX * 1000)
        },
        fail: (err) => {
          clearInterval(this.videoTimer)
          clearTimeout(this.videoAutoStop)
          this.videoState = 'idle'
          this.$toast('录像启动失败：' + (err && err.errMsg ? err.errMsg : ''))
        }
      })
    },
    stopVideo(aborted = false) {
      // 防御：@click 可能把事件对象作为第一个参数传入，需排除非布尔值
      this.videoAborted = aborted === true
      if (this.videoState !== 'recording' || !this.cameraCtx) return
      clearInterval(this.videoTimer)
      clearTimeout(this.videoAutoStop)
      this.cameraCtx.stopRecord({
        success: (res) => {
          // 切换功能时主动丢弃（aborted），不保存这条录制
          if (this.videoAborted) return
          // 关键：stopRecord 返回的是 tempVideoPath，不是 tempFilePath
          const path = res.tempVideoPath || res.tempFilePath
          this.videoPath = path
          this.videoDuration = Math.max(1, Math.round((res.duration || 0) / 1000))
          this.videoState = 'recorded'
        },
        fail: () => {
          if (this.videoAborted) return
          this.videoState = 'idle'
          this.$toast('录像保存失败')
        }
      })
    },
    resetVideo() {
      this.videoState = 'idle'
      this.videoPath = ''
      this.videoDuration = 0
      this.videoSeconds = 0
    },
    // 压缩视频（减小上传体积，主要是视频）。失败则退回原文件
    compressVideo(src) {
      return new Promise((resolve) => {
        if (typeof uni.compressVideo !== 'function') {
          resolve(src)
          return
        }
        uni.compressVideo({
          src,
          quality: 'low',
          success: (res) => resolve(res.tempFilePath || src),
          fail: () => resolve(src)
        })
      })
    },

    /* ---------------- 通用 ---------------- */
    switchTab(t) {
      if (this.todayRecorded) return
      if (t === this.tab) return
      // 优化：录制中切换顶部功能，自动结束当前录制并清理上一路残留，
      // 避免切换赛道后误封存旧内容
      this.endLeavingTab()
      this.tab = t
      if (t === 'video') this.ensureCamera()
    },
    // 结束并清理「当前所在 tab」的会话：录制中自动停止 + 丢弃已录残留
    endLeavingTab() {
      if (this.tab === 'audio') {
        if (this.audioState === 'recording') {
          // 直接停录制并标记为丢弃，onStop 回调会跳过回写
          this.audioAborted = true
          this.recorder.stop()
        }
        this.stopPlay()
        this.audioState = 'idle'
        this.tempFilePath = ''
        this.recSeconds = 0
      } else if (this.tab === 'video') {
        // aborted=true：异步回调不会把这条录制保存为 recorded
        this.stopVideo(true)
        this.videoState = 'idle'
        this.videoPath = ''
        this.videoDuration = 0
        this.videoSeconds = 0
      }
    },
    async onSubmit() {
      this.$showLoading('封存中')
      try {
        const user = getUserInfo()
        if (this.tab === 'audio') {
          // 录音为 MP3（见 startRecord 的 format:'mp3'），扩展名保持一致存 .mp3。
          // 云端 CDN 返回 audio/mpeg，真机 InnerAudioContext 能正常解码，
          // 解决"本地能放、云端放不出"（aac 经 CDN 时 Content-Type 非 audio/* 导致解码失败）。
          const cloudPath = `audio/${user._id || user.openid}_${Date.now()}.mp3`
          const upRes = await uniCloud.uploadFile({
            filePath: this.tempFilePath,
            cloudPath
          })
          await callCloud('message-create', {
            type: 'audio',
            audioFileId: upRes.fileID,
            audioDuration: this.recSeconds
          })
        } else if (this.tab === 'video') {
          // 先压缩再上传
          const compressed = await this.compressVideo(this.videoPath)
          const cloudPath = `video/${user._id || user.openid}_${Date.now()}.mp4`
          const upRes = await uniCloud.uploadFile({
            filePath: compressed,
            cloudPath
          })
          await callCloud('message-create', {
            type: 'video',
            videoFileId: upRes.fileID,
            videoDuration: this.videoDuration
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
      clearInterval(this.videoTimer)
      clearTimeout(this.videoAutoStop)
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
  padding: 16rpx 40rpx;
  font-size: 28rpx;
  color: var(--text-2);
  border-radius: 32rpx;
}

.tab.active {
  background: var(--surface-2);
  color: var(--text);
}

.audio-area,
.video-area {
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

.cam,
.video-preview {
  width: 100%;
  height: 700rpx;
  border-radius: 24rpx;
  background: #000;
  margin-bottom: 16rpx;
}

.video-preview {
  object-fit: contain;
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
