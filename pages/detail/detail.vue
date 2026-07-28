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
          <view class="play-btn" @tap="togglePlay">
            <text>{{ playing ? '❚❚' : '▶' }}</text>
          </view>
          <view v-if="audioDownloading" class="audio-loading">
            <text class="al-text">音频准备中…</text>
          </view>
          <view v-else class="audio-main">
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
import { requireLogin } from '@/utils/auth'
import { formatDateCn } from '@/utils/date'

// 消息的音频/视频均唯一且不可变：按 fileID 缓存复用，避免重复下载与重复取临时地址。
// 音频缓存的是 downloadFile 得到的本地路径；视频缓存的是 getTempFileURL 返回的临时地址（会话内复用）。
const _mediaCache = Object.create(null)

export default {
  data() {
    return {
      msg: null,
      playing: false,
      audioCtx: null,
      audioUrl: '',
      audioLocalPath: '',
      audioDownloading: false,
      daysAgo: 0,
      videoUrl: '',
      currentTime: 0,
      duration: 0,
      pendingPlay: false,
      playStarted: false,
      bars: [20, 36, 28, 44, 32, 50, 24, 40, 30, 46, 22, 38, 28, 42, 26, 34]
    }
  },
  onLoad() {
    // 未登录软拦截：弹窗提示，确认跳登录页，取消返回上一页
    if (!requireLogin({ onCancel: () => uni.navigateBack() })) return
    const m = getCurrentMessage()
    if (!m) {
      this.msg = null
      return
    }
    this.msg = m
    this.daysAgo = Math.max(0, Math.floor((Date.now() - m.createTime) / 86400000))
    // 全局关闭"跟随系统静音"：单实例 obeyMuteSwitch 在个别基础库不生效，全局设置更稳
    try {
      uni.setInnerAudioOption && uni.setInnerAudioOption({ obeyMuteSwitch: false, mixWithOther: false })
    } catch (e) {}
    if (m.type === 'audio' && !m.isLocked) {
      console.log('[AUDIO] onLoad 音频消息, audioFileId=', m.audioFileId, 'audioDuration=', m.audioDuration)
      // 进页即预取地址 + 创建音频上下文 + 设好 src（开始预加载），但【不播放】。
      // 真机要求 play() 必须由用户点击手势同步触发，因此 play 放在 togglePlay 里。
      this.initAudio(m.audioFileId)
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
    async fetchAudioUrl(fileId) {
      console.log('[AUDIO] fetchAudioUrl 开始, fileId=', fileId)
      if (this.audioUrl) {
        console.log('[AUDIO] fetchAudioUrl 已有缓存 url，跳过')
        return
      }
      try {
        const res = await uniCloud.getTempFileURL({ fileList: [fileId] })
        console.log('[AUDIO] getTempFileURL 返回:', JSON.stringify(res))
        const url = res.fileList && res.fileList[0] && res.fileList[0].tempFileURL
        if (!url) {
          this.$toast('音频地址获取失败')
          console.log('[AUDIO] 地址为空！fileList=', JSON.stringify(res && res.fileList))
          return
        }
        this.audioUrl = url
        console.log('[AUDIO] 取到播放地址:', url.slice(0, 80) + '...')
      } catch (e) {
        this.$toast('音频加载失败')
        console.log('[AUDIO] fetchAudioUrl 异常:', JSON.stringify(e))
      }
    },
    async initAudio(fileId) {
      // 1. 复用已下载的本地音频（消息音频唯一且不变，无需重复下载）
      const cached = _mediaCache[fileId]
      if (cached && this._fileExists(cached)) {
        console.log('[AUDIO] 复用本地缓存音频:', cached)
        this.audioLocalPath = cached
        if (!this.audioCtx) this.createAudioCtx(cached)
        return
      }
      // 2. 取云端临时地址
      await this.fetchAudioUrl(fileId)
      if (!this.audioUrl) return
      // 3. 下载到本地再创建上下文：真机直接播云端 HTTPS 会因 CDN 返回的 Content-Type
      //    选错解码器而失败(errCode:62)，本地文件按内容嗅探稳定解码。视频原生 <video> 不受影响，故仅音频走此路径。
      await this.downloadAudio(this.audioUrl, fileId)
      if (this.audioLocalPath && !this.audioCtx) {
        this.createAudioCtx(this.audioLocalPath)
      }
    },
    _fileExists(p) {
      try {
        uni.getFileSystemManager().accessSync(p)
        return true
      } catch (e) {
        return false
      }
    },
    async downloadAudio(url, fileId) {
      // 已有可用本地文件（含缓存命中）则跳过下载
      if (this.audioLocalPath && this._fileExists(this.audioLocalPath)) {
        console.log('[AUDIO] downloadAudio 已有本地文件，跳过')
        return
      }
      this.audioDownloading = true
      try {
        console.log('[AUDIO] downloadFile 开始, url=', url.slice(0, 60))
        const dl = await uni.downloadFile({ url })
        if (dl.statusCode !== 200) {
          this.$toast('音频下载失败')
          console.log('[AUDIO] downloadFile 非200:', dl.statusCode)
          return
        }
        this.audioLocalPath = dl.tempFilePath
        _mediaCache[fileId] = dl.tempFilePath
        console.log('[AUDIO] downloadFile 完成, local=', dl.tempFilePath)
      } catch (e) {
        this.$toast('音频下载失败')
        console.log('[AUDIO] downloadFile 异常:', JSON.stringify(e))
      } finally {
        this.audioDownloading = false
      }
    },
    createAudioCtx(url) {
      console.log('[AUDIO] createAudioCtx 创建, src=', url.slice(0, 80) + '...')
      const ctx = uni.createInnerAudioContext()
      // 关键：关闭"跟随系统静音"，否则手机静音模式下播放无声
      ctx.obeyMuteSwitch = false
      ctx.src = url
      ctx.onCanplay(() => {
        console.log('[AUDIO] onCanplay 触发, ctx.duration=', ctx.duration)
        this.duration = ctx.duration || this.msg.audioDuration || 0
        // 边缘兜底：用户极快点击时 src 尚未就绪，等就绪后补一次 play
        if (this.pendingPlay) {
          console.log('[AUDIO] onCanplay 内补 play (pendingPlay)')
          ctx.play()
          this.playing = true
          this.pendingPlay = false
        }
      })
      ctx.onTimeUpdate(() => {
        this.currentTime = ctx.currentTime || 0
      })
      ctx.onPlay(() => {
        console.log('[AUDIO] onPlay 触发 -> 播放中')
        this.playing = true
        this.playStarted = true
      })
      ctx.onPause(() => { this.playing = false })
      ctx.onEnded(() => {
        console.log('[AUDIO] onEnded 触发')
        this.playing = false
        this.currentTime = 0
      })
      ctx.onError((err) => {
        console.log('[AUDIO] onError 触发:', JSON.stringify(err))
        this.playing = false
        this.$toast('音频播放失败：' + (err && err.errMsg ? err.errMsg : '未知错误'))
      })
      ctx.onStop(() => { console.log('[AUDIO] onStop 触发') })
      this.audioCtx = ctx
    },
    async prepareVideo(fileId) {
      if (!fileId) {
        this.$toast('视频未找到')
        return
      }
      // 复用已解析的临时地址：消息视频唯一且不变，会话内无需重复调用 getTempFileURL
      const cached = _mediaCache['v:' + fileId]
      if (cached) {
        console.log('[VIDEO] 复用缓存地址')
        this.videoUrl = cached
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
        _mediaCache['v:' + fileId] = url
      } catch (e) {
        this.$toast('视频加载失败')
      }
    },
    onVideoError() {
      this.$toast('视频播放失败，请重试')
    },
    async togglePlay() {
      console.log('[AUDIO] togglePlay 点击, playing=', this.playing, 'audioCtx=', !!this.audioCtx, 'local=', !!this.audioLocalPath, 'downloading=', this.audioDownloading)
      if (this.playing) {
        this.audioCtx && this.audioCtx.pause()
        this.playing = false
        console.log('[AUDIO] 暂停')
        return
      }
      // 真机硬规矩：play() 必须在用户手势的【同步】调用栈内触发。
      // 本地文件无需联网，可在点击时同步创建并播放，最稳。
      if (this.audioCtx && this.audioLocalPath) {
        this._doPlay()
        return
      }
      if (this.audioLocalPath) {
        // 本地已就绪但 ctx 未建（如复用缓存分支）：同步创建 + 播放
        this.createAudioCtx(this.audioLocalPath)
        this._doPlay()
        return
      }
      if (this.audioDownloading || !this.audioUrl) {
        // 还在取地址/下载：挂起，等完成后再播
        this.pendingPlay = true
        if (!this.audioUrl) this.initAudio(this.msg.audioFileId)
        this.$toast('音频准备中…')
        console.log('[AUDIO] 准备中，已置 pendingPlay')
        return
      }
      // 地址已有、本地未下载：先下再播（挂起，完成后在 .then 内播）
      this.pendingPlay = true
      this.downloadAudio(this.audioUrl, this.msg.audioFileId).then(() => {
        if (!this.pendingPlay) return
        if (this.audioLocalPath && !this.audioCtx) this.createAudioCtx(this.audioLocalPath)
        if (this.audioCtx) this._doPlay()
      })
      this.$toast('音频准备中…')
    },
    _doPlay() {
      this.playStarted = false
      console.log('[AUDIO] 调用 play(), src=', this.audioCtx.src && this.audioCtx.src.slice(0, 60))
      this.audioCtx.play()
      this.playing = true
      // 兜底探测：play 后 600ms 仍未进入 onPlay，说明真机拦截/失败
      setTimeout(() => {
        if (!this.playStarted) {
          console.log('[AUDIO] 警告：play() 后 600ms 仍未触发 onPlay，可能被真机拦截或解码失败（onError 见上）')
        }
      }, 600)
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

.audio-loading {
  flex: 1;
  display: flex;
  align-items: center;
  min-width: 0;
}

.al-text {
  font-size: 26rpx;
  color: var(--text-2);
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
