"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_api = require("../../utils/api.js");
const utils_auth = require("../../utils/auth.js");
const _sfc_main = {
  data() {
    return {
      tab: "audio",
      todayRecorded: false,
      lockYears: 1,
      // 语音
      audioState: "idle",
      // idle | recording | recorded
      recSeconds: 0,
      tempFilePath: "",
      playing: false,
      // 文字
      textContent: "",
      // 内部
      recorder: null,
      recTimer: null,
      audioCtx: null
    };
  },
  computed: {
    canSubmit() {
      if (this.tab === "audio")
        return this.audioState === "recorded";
      return this.textContent.trim().length > 0;
    }
  },
  onLoad() {
    const user = utils_auth.getUserInfo();
    if (!user) {
      common_vendor.index.reLaunch({ url: "/pages/login/login" });
      return;
    }
    if (!user.is_initialized) {
      common_vendor.index.reLaunch({ url: "/pages/setup/setup" });
      return;
    }
    this.initRecorder();
    this.checkToday();
  },
  onUnload() {
    this.cleanup();
  },
  methods: {
    async checkToday() {
      try {
        const data = await utils_api.callCloud("get-home-data");
        this.todayRecorded = data.todayRecorded;
        this.lockYears = data.lockYears || 1;
      } catch (e) {
      }
    },
    initRecorder() {
      this.recorder = common_vendor.index.getRecorderManager();
      this.recorder.onStart(() => {
        this.audioState = "recording";
        this.recSeconds = 0;
        this.recTimer = setInterval(() => {
          this.recSeconds++;
        }, 1e3);
      });
      this.recorder.onStop((res) => {
        clearInterval(this.recTimer);
        this.tempFilePath = res.tempFilePath;
        this.recSeconds = Math.max(1, Math.round((res.duration || 0) / 1e3));
        this.audioState = "recorded";
      });
      this.recorder.onError((err) => {
        clearInterval(this.recTimer);
        this.audioState = "idle";
        this.$toast("录音失败，请检查麦克风权限");
      });
    },
    // 录音授权预检：首次主动申请 scope.record，被拒则引导去设置
    async ensureRecordAuth() {
      try {
        const setting = await common_vendor.index.getSetting();
        const auth = setting.authSetting["scope.record"];
        if (auth === false) {
          const res = await this.$modal({
            title: "需要麦克风权限",
            content: "录音功能需要授权麦克风，请在设置中开启。",
            confirmText: "去设置",
            cancelText: "取消"
          });
          if (res.confirm)
            await common_vendor.index.openSetting();
          return false;
        }
        if (auth === void 0) {
          try {
            await common_vendor.index.authorize({ scope: "scope.record" });
          } catch (e) {
            const res = await this.$modal({
              title: "需要麦克风权限",
              content: "录音功能需要授权麦克风，请在设置中开启。",
              confirmText: "去设置",
              cancelText: "取消"
            });
            if (res.confirm)
              await common_vendor.index.openSetting();
            return false;
          }
        }
        return true;
      } catch (e) {
        return true;
      }
    },
    async startRecord() {
      const ok = await this.ensureRecordAuth();
      if (!ok)
        return;
      this.recorder.start({
        duration: 6e5,
        format: "mp3",
        sampleRate: 44100,
        numberOfChannels: 1,
        encodeBitRate: 192e3
      });
    },
    stopRecord() {
      if (this.audioState === "recording") {
        this.recorder.stop();
      }
    },
    resetRecord() {
      this.audioState = "idle";
      this.tempFilePath = "";
      this.recSeconds = 0;
      this.stopPlay();
    },
    togglePlay() {
      if (!this.audioCtx) {
        this.audioCtx = common_vendor.index.createInnerAudioContext();
        this.audioCtx.src = this.tempFilePath;
        this.audioCtx.onEnded(() => {
          this.playing = false;
        });
      }
      if (this.playing) {
        this.audioCtx.pause();
        this.playing = false;
      } else {
        this.audioCtx.play();
        this.playing = true;
      }
    },
    stopPlay() {
      if (this.audioCtx) {
        this.audioCtx.stop();
        this.playing = false;
      }
    },
    switchTab(t) {
      if (this.todayRecorded)
        return;
      this.tab = t;
      if (t === "text")
        this.stopPlay();
    },
    async onSubmit() {
      this.$showLoading("封存中");
      try {
        if (this.tab === "audio") {
          const user = utils_auth.getUserInfo();
          const ext = "mp3";
          const cloudPath = `audio/${user._id || user.openid}_${Date.now()}.${ext}`;
          const upRes = await common_vendor.wr.uploadFile({
            filePath: this.tempFilePath,
            cloudPath
          });
          await utils_api.callCloud("message-create", {
            type: "audio",
            audioFileId: upRes.fileID,
            audioDuration: this.recSeconds
          });
        } else {
          await utils_api.callCloud("message-create", {
            type: "text",
            content: this.textContent
          });
        }
        this.$hideLoading();
        this.$toast("已封存", { type: "success" });
        setTimeout(() => {
          common_vendor.index.switchTab({ url: "/pages/index/index" });
        }, 800);
      } catch (e) {
        this.$hideLoading();
        this.$toast(e.message || "提交失败");
      }
    },
    cleanup() {
      clearInterval(this.recTimer);
      if (this.audioCtx) {
        this.audioCtx.destroy();
        this.audioCtx = null;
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
    a: $data.tab === "audio" ? 1 : "",
    b: common_vendor.o(($event) => $options.switchTab("audio"), "2b"),
    c: $data.tab === "text" ? 1 : "",
    d: common_vendor.o(($event) => $options.switchTab("text"), "dd"),
    e: $data.todayRecorded
  }, $data.todayRecorded ? {} : $data.tab === "audio" ? common_vendor.e({
    g: $data.audioState === "idle"
  }, $data.audioState === "idle" ? {
    h: common_vendor.o((...args) => $options.startRecord && $options.startRecord(...args), "c6")
  } : $data.audioState === "recording" ? {
    j: common_vendor.t($data.recSeconds),
    k: common_vendor.o((...args) => $options.stopRecord && $options.stopRecord(...args), "70")
  } : {
    l: common_vendor.t($data.playing ? "❚❚" : "▶"),
    m: common_vendor.o((...args) => $options.togglePlay && $options.togglePlay(...args), "c3"),
    n: common_vendor.t($data.recSeconds),
    o: common_vendor.o((...args) => $options.resetRecord && $options.resetRecord(...args), "16")
  }, {
    i: $data.audioState === "recording"
  }) : common_vendor.e({
    p: !$data.todayRecorded
  }, !$data.todayRecorded ? {
    q: $data.textContent,
    r: common_vendor.o(($event) => $data.textContent = $event.detail.value, "a1")
  } : {}, {
    s: !$data.todayRecorded
  }, !$data.todayRecorded ? {
    t: common_vendor.t($data.textContent.length)
  } : {}), {
    f: $data.tab === "audio",
    v: !$data.todayRecorded
  }, !$data.todayRecorded ? {
    w: common_vendor.t($data.lockYears),
    x: !$options.canSubmit ? 1 : "",
    y: !$options.canSubmit,
    z: common_vendor.o((...args) => $options.onSubmit && $options.onSubmit(...args), "f8")
  } : {});
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-98f0e4ec"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/create/create.js.map
