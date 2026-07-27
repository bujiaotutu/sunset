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
        if (url) {
          this.audioCtx = common_vendor.index.createInnerAudioContext();
          this.audioCtx.src = url;
          this.audioCtx.onEnded(() => {
            this.playing = false;
          });
        }
      } catch (e) {
        this.$toast("音频加载失败");
      }
    },
    togglePlay() {
      if (!this.audioCtx)
        return;
      if (this.playing) {
        this.audioCtx.pause();
        this.playing = false;
      } else {
        this.audioCtx.play();
        this.playing = true;
      }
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
    c: common_vendor.t($data.msg.type === "audio" ? "语音" : "文字"),
    d: common_vendor.n($data.msg.type),
    e: $data.msg.isLocked
  }, $data.msg.isLocked ? {
    f: common_vendor.t($data.msg.unlockDateStr)
  } : $data.msg.type === "text" ? {
    h: common_vendor.t($data.msg.content)
  } : {
    i: common_vendor.t($data.playing ? "❚❚" : "▶"),
    j: common_vendor.o((...args) => $options.togglePlay && $options.togglePlay(...args), "20"),
    k: common_vendor.f($data.bars, (b, i, i0) => {
      return {
        a: i,
        b: b * ($data.playing ? 1 : 0.6) + "rpx"
      };
    }),
    l: $data.playing ? 1 : 0.5,
    m: common_vendor.t($data.msg.audioDuration)
  }, {
    g: $data.msg.type === "text",
    n: common_vendor.t($data.daysAgo),
    o: !$data.msg.isLocked
  }, !$data.msg.isLocked ? {
    p: common_vendor.t($options.formatDateCn($data.msg.date))
  } : {}) : {});
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-eca06f3c"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/detail/detail.js.map
