"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_current = require("../../utils/current.js");
const utils_date = require("../../utils/date.js");
const _sfc_main = {
  data() {
    return {
      msg: null,
      playing: false,
      audioCtx: null,
      daysAgo: 0,
      videoUrl: "",
      currentTime: 0,
      duration: 0,
      bars: [20, 36, 28, 44, 32, 50, 24, 40, 30, 46, 22, 38, 28, 42, 26, 34]
    };
  },
  onLoad() {
    const m = utils_current.getCurrentMessage();
    if (!m) {
      this.msg = null;
      return;
    }
    this.msg = m;
    this.daysAgo = Math.max(0, Math.floor((Date.now() - m.createTime) / 864e5));
    if (m.type === "audio" && !m.isLocked) {
      this.prepareAudio(m.audioFileId);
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
    async prepareAudio(fileId) {
      try {
        const res = await common_vendor.wr.getTempFileURL({ fileList: [fileId] });
        const url = res.fileList && res.fileList[0] && res.fileList[0].tempFileURL;
        if (!url) {
          this.$toast("音频地址获取失败");
          return;
        }
        const ctx = common_vendor.index.createInnerAudioContext();
        ctx.obeyMuteSwitch = false;
        ctx.src = url;
        ctx.onCanplay(() => {
          this.duration = ctx.duration || this.msg.audioDuration || 0;
        });
        ctx.onTimeUpdate(() => {
          this.currentTime = ctx.currentTime || 0;
        });
        ctx.onPlay(() => {
          this.playing = true;
        });
        ctx.onPause(() => {
          this.playing = false;
        });
        ctx.onEnded(() => {
          this.playing = false;
          this.currentTime = 0;
        });
        ctx.onError((err) => {
          this.playing = false;
          this.$toast("音频播放失败：" + (err && err.errMsg ? err.errMsg : "未知错误"));
        });
        this.audioCtx = ctx;
      } catch (e) {
        this.$toast("音频加载失败");
      }
    },
    async prepareVideo(fileId) {
      if (!fileId) {
        this.$toast("视频未找到");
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
      } catch (e) {
        this.$toast("视频加载失败");
      }
    },
    onVideoError() {
      this.$toast("视频播放失败，请重试");
    },
    togglePlay() {
      if (!this.audioCtx) {
        this.$toast("音频加载中，请稍候");
        return;
      }
      if (this.playing) {
        this.audioCtx.pause();
        this.playing = false;
      } else {
        this.audioCtx.play();
        this.playing = true;
      }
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
  }) : {
    n: common_vendor.t($data.playing ? "❚❚" : "▶"),
    o: common_vendor.o((...args) => $options.togglePlay && $options.togglePlay(...args), "a3"),
    p: common_vendor.f($data.bars, (b, i, i0) => {
      return {
        a: i,
        b: b * ($data.playing ? 1 : 0.6) + "rpx"
      };
    }),
    q: $data.playing ? 1 : 0.5,
    r: common_vendor.t($options.formatTime($data.currentTime)),
    s: $data.currentTime,
    t: $data.duration || $data.msg.audioDuration || 0,
    v: common_vendor.o((...args) => $options.onSeek && $options.onSeek(...args), "66"),
    w: common_vendor.o((...args) => $options.onSeek && $options.onSeek(...args), "3f"),
    x: common_vendor.t($options.formatTime($data.duration || $data.msg.audioDuration))
  }, {
    g: $data.msg.type === "text",
    i: $data.msg.type === "video",
    y: common_vendor.t($data.daysAgo),
    z: !$data.msg.isLocked
  }, !$data.msg.isLocked ? {
    A: common_vendor.t($options.formatDateCn($data.msg.date))
  } : {}) : {});
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-eca06f3c"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/detail/detail.js.map
