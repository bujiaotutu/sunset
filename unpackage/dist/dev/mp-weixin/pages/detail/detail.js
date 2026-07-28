"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_current = require("../../utils/current.js");
const utils_auth = require("../../utils/auth.js");
const utils_date = require("../../utils/date.js");
const _mediaCache = /* @__PURE__ */ Object.create(null);
const _sfc_main = {
  data() {
    return {
      msg: null,
      playing: false,
      audioCtx: null,
      audioUrl: "",
      audioLocalPath: "",
      audioDownloading: false,
      daysAgo: 0,
      videoUrl: "",
      currentTime: 0,
      duration: 0,
      pendingPlay: false,
      playStarted: false,
      bars: [20, 36, 28, 44, 32, 50, 24, 40, 30, 46, 22, 38, 28, 42, 26, 34]
    };
  },
  onLoad() {
    if (!utils_auth.requireLogin({ onCancel: () => common_vendor.index.navigateBack() }))
      return;
    const m = utils_current.getCurrentMessage();
    if (!m) {
      this.msg = null;
      return;
    }
    this.msg = m;
    this.daysAgo = Math.max(0, Math.floor((Date.now() - m.createTime) / 864e5));
    try {
      common_vendor.index.setInnerAudioOption && common_vendor.index.setInnerAudioOption({ obeyMuteSwitch: false, mixWithOther: false });
    } catch (e) {
    }
    if (m.type === "audio" && !m.isLocked) {
      common_vendor.index.__f__("log", "at pages/detail/detail.vue:128", "[AUDIO] onLoad 音频消息, audioFileId=", m.audioFileId, "audioDuration=", m.audioDuration);
      this.initAudio(m.audioFileId);
    }
    if (m.type === "video" && !m.isLocked) {
      this.prepareVideo(m.videoFileId);
    }
  },
  onUnload() {
    if (this.audioCtx) {
      this.audioCtx.destroy();
      this.audioCtx = null;
    }
  },
  methods: {
    formatDateCn: utils_date.formatDateCn,
    async fetchAudioUrl(fileId) {
      common_vendor.index.__f__("log", "at pages/detail/detail.vue:146", "[AUDIO] fetchAudioUrl 开始, fileId=", fileId);
      if (this.audioUrl) {
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:148", "[AUDIO] fetchAudioUrl 已有缓存 url，跳过");
        return;
      }
      try {
        const res = await common_vendor.wr.getTempFileURL({ fileList: [fileId] });
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:153", "[AUDIO] getTempFileURL 返回:", JSON.stringify(res));
        const url = res.fileList && res.fileList[0] && res.fileList[0].tempFileURL;
        if (!url) {
          this.$toast("音频地址获取失败");
          common_vendor.index.__f__("log", "at pages/detail/detail.vue:157", "[AUDIO] 地址为空！fileList=", JSON.stringify(res && res.fileList));
          return;
        }
        this.audioUrl = url;
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:161", "[AUDIO] 取到播放地址:", url.slice(0, 80) + "...");
      } catch (e) {
        this.$toast("音频加载失败");
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:164", "[AUDIO] fetchAudioUrl 异常:", JSON.stringify(e));
      }
    },
    async initAudio(fileId) {
      const cached = _mediaCache[fileId];
      if (cached && this._fileExists(cached)) {
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:171", "[AUDIO] 复用本地缓存音频:", cached);
        this.audioLocalPath = cached;
        if (!this.audioCtx)
          this.createAudioCtx(cached);
        return;
      }
      await this.fetchAudioUrl(fileId);
      if (!this.audioUrl)
        return;
      await this.downloadAudio(this.audioUrl, fileId);
      if (this.audioLocalPath && !this.audioCtx) {
        this.createAudioCtx(this.audioLocalPath);
      }
    },
    _fileExists(p) {
      try {
        common_vendor.index.getFileSystemManager().accessSync(p);
        return true;
      } catch (e) {
        return false;
      }
    },
    async downloadAudio(url, fileId) {
      if (this.audioLocalPath && this._fileExists(this.audioLocalPath)) {
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:197", "[AUDIO] downloadAudio 已有本地文件，跳过");
        return;
      }
      this.audioDownloading = true;
      try {
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:202", "[AUDIO] downloadFile 开始, url=", url.slice(0, 60));
        const dl = await common_vendor.index.downloadFile({ url });
        if (dl.statusCode !== 200) {
          this.$toast("音频下载失败");
          common_vendor.index.__f__("log", "at pages/detail/detail.vue:206", "[AUDIO] downloadFile 非200:", dl.statusCode);
          return;
        }
        this.audioLocalPath = dl.tempFilePath;
        _mediaCache[fileId] = dl.tempFilePath;
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:211", "[AUDIO] downloadFile 完成, local=", dl.tempFilePath);
      } catch (e) {
        this.$toast("音频下载失败");
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:214", "[AUDIO] downloadFile 异常:", JSON.stringify(e));
      } finally {
        this.audioDownloading = false;
      }
    },
    createAudioCtx(url) {
      common_vendor.index.__f__("log", "at pages/detail/detail.vue:220", "[AUDIO] createAudioCtx 创建, src=", url.slice(0, 80) + "...");
      const ctx = common_vendor.index.createInnerAudioContext();
      ctx.obeyMuteSwitch = false;
      ctx.src = url;
      ctx.onCanplay(() => {
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:226", "[AUDIO] onCanplay 触发, ctx.duration=", ctx.duration);
        this.duration = ctx.duration || this.msg.audioDuration || 0;
        if (this.pendingPlay) {
          common_vendor.index.__f__("log", "at pages/detail/detail.vue:230", "[AUDIO] onCanplay 内补 play (pendingPlay)");
          ctx.play();
          this.playing = true;
          this.pendingPlay = false;
        }
      });
      ctx.onTimeUpdate(() => {
        this.currentTime = ctx.currentTime || 0;
      });
      ctx.onPlay(() => {
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:240", "[AUDIO] onPlay 触发 -> 播放中");
        this.playing = true;
        this.playStarted = true;
      });
      ctx.onPause(() => {
        this.playing = false;
      });
      ctx.onEnded(() => {
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:246", "[AUDIO] onEnded 触发");
        this.playing = false;
        this.currentTime = 0;
      });
      ctx.onError((err) => {
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:251", "[AUDIO] onError 触发:", JSON.stringify(err));
        this.playing = false;
        this.$toast("音频播放失败：" + (err && err.errMsg ? err.errMsg : "未知错误"));
      });
      ctx.onStop(() => {
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:255", "[AUDIO] onStop 触发");
      });
      this.audioCtx = ctx;
    },
    async prepareVideo(fileId) {
      if (!fileId) {
        this.$toast("视频未找到");
        return;
      }
      const cached = _mediaCache["v:" + fileId];
      if (cached) {
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:266", "[VIDEO] 复用缓存地址");
        this.videoUrl = cached;
        return;
      }
      try {
        const res = await common_vendor.wr.getTempFileURL({ fileList: [fileId] });
        const url = res.fileList && res.fileList[0] && res.fileList[0].tempFileURL;
        if (!url) {
          this.$toast("视频地址获取失败");
          return;
        }
        this.videoUrl = url;
        _mediaCache["v:" + fileId] = url;
      } catch (e) {
        this.$toast("视频加载失败");
      }
    },
    onVideoError() {
      this.$toast("视频播放失败，请重试");
    },
    async togglePlay() {
      common_vendor.index.__f__("log", "at pages/detail/detail.vue:288", "[AUDIO] togglePlay 点击, playing=", this.playing, "audioCtx=", !!this.audioCtx, "local=", !!this.audioLocalPath, "downloading=", this.audioDownloading);
      if (this.playing) {
        this.audioCtx && this.audioCtx.pause();
        this.playing = false;
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:292", "[AUDIO] 暂停");
        return;
      }
      if (this.audioCtx && this.audioLocalPath) {
        this._doPlay();
        return;
      }
      if (this.audioLocalPath) {
        this.createAudioCtx(this.audioLocalPath);
        this._doPlay();
        return;
      }
      if (this.audioDownloading || !this.audioUrl) {
        this.pendingPlay = true;
        if (!this.audioUrl)
          this.initAudio(this.msg.audioFileId);
        this.$toast("音频准备中…");
        common_vendor.index.__f__("log", "at pages/detail/detail.vue:312", "[AUDIO] 准备中，已置 pendingPlay");
        return;
      }
      this.pendingPlay = true;
      this.downloadAudio(this.audioUrl, this.msg.audioFileId).then(() => {
        if (!this.pendingPlay)
          return;
        if (this.audioLocalPath && !this.audioCtx)
          this.createAudioCtx(this.audioLocalPath);
        if (this.audioCtx)
          this._doPlay();
      });
      this.$toast("音频准备中…");
    },
    _doPlay() {
      this.playStarted = false;
      common_vendor.index.__f__("log", "at pages/detail/detail.vue:326", "[AUDIO] 调用 play(), src=", this.audioCtx.src && this.audioCtx.src.slice(0, 60));
      this.audioCtx.play();
      this.playing = true;
      setTimeout(() => {
        if (!this.playStarted) {
          common_vendor.index.__f__("log", "at pages/detail/detail.vue:332", "[AUDIO] 警告：play() 后 600ms 仍未触发 onPlay，可能被真机拦截或解码失败（onError 见上）");
        }
      }, 600);
    },
    onSeek(e) {
      const t = e.detail.value;
      this.currentTime = t;
      if (this.audioCtx)
        this.audioCtx.seek(t);
    },
    formatTime(sec) {
      sec = Math.max(0, Math.floor(sec || 0));
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return (m < 10 ? "0" + m : m) + ":" + (s < 10 ? "0" + s : s);
    }
  }
};
if (!Array) {
  const _easycom_app_dialog2 = common_vendor.resolveComponent("app-dialog");
  _easycom_app_dialog2();
}
const _easycom_app_dialog = () => "../../components/app-dialog/app-dialog.js";
if (!Math) {
  _easycom_app_dialog();
}
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: $data.msg
  }, $data.msg ? common_vendor.e({
    b: common_vendor.t($options.formatDateCn($data.msg.date)),
    c: common_vendor.t($data.msg.type === "audio" ? "语音" : $data.msg.type === "video" ? "视频" : "文字"),
    d: common_vendor.n($data.msg.type),
    e: $data.msg.isLocked
  }, $data.msg.isLocked ? {
    f: common_vendor.t($data.msg.unlockDateStr)
  } : $data.msg.type === "text" ? {
    h: common_vendor.t($data.msg.content)
  } : $data.msg.type === "video" ? common_vendor.e({
    j: !$data.videoUrl
  }, !$data.videoUrl ? {} : {
    k: $data.videoUrl,
    l: common_vendor.o((...args) => $options.onVideoError && $options.onVideoError(...args), "93")
  }, {
    m: common_vendor.t($data.msg.videoDuration)
  }) : common_vendor.e({
    n: common_vendor.t($data.playing ? "❚❚" : "▶"),
    o: common_vendor.o((...args) => $options.togglePlay && $options.togglePlay(...args), "09"),
    p: $data.audioDownloading
  }, $data.audioDownloading ? {} : {
    q: common_vendor.f($data.bars, (b, i, i0) => {
      return {
        a: i,
        b: b * ($data.playing ? 1 : 0.6) + "rpx"
      };
    }),
    r: $data.playing ? 1 : 0.5,
    s: common_vendor.t($options.formatTime($data.currentTime)),
    t: $data.currentTime,
    v: $data.duration || $data.msg.audioDuration || 0,
    w: common_vendor.o((...args) => $options.onSeek && $options.onSeek(...args), "67"),
    x: common_vendor.o((...args) => $options.onSeek && $options.onSeek(...args), "b1"),
    y: common_vendor.t($options.formatTime($data.duration || $data.msg.audioDuration))
  }), {
    g: $data.msg.type === "text",
    i: $data.msg.type === "video",
    z: common_vendor.t($data.daysAgo),
    A: !$data.msg.isLocked
  }, !$data.msg.isLocked ? {
    B: common_vendor.t($options.formatDateCn($data.msg.date))
  } : {}) : {});
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-eca06f3c"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/detail/detail.js.map
