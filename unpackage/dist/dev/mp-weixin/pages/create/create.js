"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_api = require("../../utils/api.js");
const utils_auth = require("../../utils/auth.js");
const VIDEO_MAX = 15;
const AUDIO_MAX = 30;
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
      // 视频
      videoState: "idle",
      // idle | recording | recorded
      videoSeconds: 0,
      videoPath: "",
      videoDuration: 0,
      cameraCtx: null,
      // 文字
      textContent: "",
      // 内部
      recorder: null,
      recTimer: null,
      audioCtx: null,
      videoTimer: null,
      videoAutoStop: null,
      audioAborted: false,
      videoAborted: false
    };
  },
  computed: {
    canSubmit() {
      if (this.tab === "audio")
        return this.audioState === "recorded";
      if (this.tab === "video")
        return this.videoState === "recorded";
      return this.textContent.trim().length > 0;
    }
  },
  onLoad() {
    if (!utils_auth.requireLogin({ onCancel: () => common_vendor.index.navigateBack() }))
      return;
    const user = utils_auth.getUserInfo();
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
    /* ---------------- 语音 ---------------- */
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
        if (this.audioAborted)
          return;
        this.tempFilePath = res.tempFilePath;
        this.recSeconds = Math.max(1, Math.round((res.duration || 0) / 1e3));
        this.audioState = "recorded";
      });
      this.recorder.onError(() => {
        clearInterval(this.recTimer);
        this.audioState = "idle";
        this.$toast("录音失败，请检查麦克风权限");
      });
    },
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
        duration: AUDIO_MAX * 1e3,
        format: "mp3",
        sampleRate: 44100,
        numberOfChannels: 1,
        encodeBitRate: 128e3
      });
    },
    stopRecord() {
      this.audioAborted = false;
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
    /* ---------------- 视频 ---------------- */
    ensureCamera() {
      if (!this.cameraCtx) {
        this.$nextTick(() => {
          try {
            this.cameraCtx = common_vendor.index.createCameraContext();
          } catch (e) {
          }
        });
      }
    },
    async ensureCameraAuth() {
      try {
        const setting = await common_vendor.index.getSetting();
        const auth = setting.authSetting["scope.camera"];
        if (auth === false) {
          const res = await this.$modal({
            title: "需要相机权限",
            content: "录像功能需要授权相机，请在设置中开启。",
            confirmText: "去设置",
            cancelText: "取消"
          });
          if (res.confirm)
            await common_vendor.index.openSetting();
          return false;
        }
        if (auth === void 0) {
          try {
            await common_vendor.index.authorize({ scope: "scope.camera" });
          } catch (e) {
            const res = await this.$modal({
              title: "需要相机权限",
              content: "录像功能需要授权相机，请在设置中开启。",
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
    onCameraError() {
      this.videoState = "idle";
      this.$toast("相机启动失败，请检查权限");
    },
    async startVideo() {
      const ok = await this.ensureCameraAuth();
      if (!ok)
        return;
      if (!this.cameraCtx)
        this.cameraCtx = common_vendor.index.createCameraContext();
      if (!this.cameraCtx) {
        this.$toast("相机初始化失败");
        return;
      }
      this.videoSeconds = 0;
      this.videoAborted = false;
      this.videoState = "recording";
      this.cameraCtx.startRecord({
        success: () => {
          this.videoState = "recording";
          this.videoTimer = setInterval(() => {
            this.videoSeconds++;
            if (this.videoSeconds >= VIDEO_MAX)
              this.stopVideo();
          }, 1e3);
          this.videoAutoStop = setTimeout(() => this.stopVideo(), VIDEO_MAX * 1e3);
        },
        fail: (err) => {
          clearInterval(this.videoTimer);
          clearTimeout(this.videoAutoStop);
          this.videoState = "idle";
          this.$toast("录像启动失败：" + (err && err.errMsg ? err.errMsg : ""));
        }
      });
    },
    stopVideo(aborted = false) {
      this.videoAborted = aborted === true;
      if (this.videoState !== "recording" || !this.cameraCtx)
        return;
      clearInterval(this.videoTimer);
      clearTimeout(this.videoAutoStop);
      this.cameraCtx.stopRecord({
        success: (res) => {
          if (this.videoAborted)
            return;
          const path = res.tempVideoPath || res.tempFilePath;
          this.videoPath = path;
          this.videoDuration = Math.max(1, Math.round((res.duration || 0) / 1e3));
          this.videoState = "recorded";
        },
        fail: () => {
          if (this.videoAborted)
            return;
          this.videoState = "idle";
          this.$toast("录像保存失败");
        }
      });
    },
    resetVideo() {
      this.videoState = "idle";
      this.videoPath = "";
      this.videoDuration = 0;
      this.videoSeconds = 0;
    },
    // 压缩视频（减小上传体积，主要是视频）。失败则退回原文件
    compressVideo(src) {
      return new Promise((resolve) => {
        if (typeof common_vendor.index.compressVideo !== "function") {
          resolve(src);
          return;
        }
        common_vendor.index.compressVideo({
          src,
          quality: "low",
          success: (res) => resolve(res.tempFilePath || src),
          fail: () => resolve(src)
        });
      });
    },
    /* ---------------- 通用 ---------------- */
    switchTab(t) {
      if (this.todayRecorded)
        return;
      if (t === this.tab)
        return;
      this.endLeavingTab();
      this.tab = t;
      if (t === "video")
        this.ensureCamera();
    },
    // 结束并清理「当前所在 tab」的会话：录制中自动停止 + 丢弃已录残留
    endLeavingTab() {
      if (this.tab === "audio") {
        if (this.audioState === "recording") {
          this.audioAborted = true;
          this.recorder.stop();
        }
        this.stopPlay();
        this.audioState = "idle";
        this.tempFilePath = "";
        this.recSeconds = 0;
      } else if (this.tab === "video") {
        this.stopVideo(true);
        this.videoState = "idle";
        this.videoPath = "";
        this.videoDuration = 0;
        this.videoSeconds = 0;
      }
    },
    async onSubmit() {
      this.$showLoading("封存中");
      try {
        const user = utils_auth.getUserInfo();
        if (this.tab === "audio") {
          const cloudPath = `audio/${user._id || user.openid}_${Date.now()}.mp3`;
          const upRes = await common_vendor.wr.uploadFile({
            filePath: this.tempFilePath,
            cloudPath
          });
          await utils_api.callCloud("message-create", {
            type: "audio",
            audioFileId: upRes.fileID,
            audioDuration: this.recSeconds
          });
        } else if (this.tab === "video") {
          const compressed = await this.compressVideo(this.videoPath);
          const cloudPath = `video/${user._id || user.openid}_${Date.now()}.mp4`;
          const upRes = await common_vendor.wr.uploadFile({
            filePath: compressed,
            cloudPath
          });
          await utils_api.callCloud("message-create", {
            type: "video",
            videoFileId: upRes.fileID,
            videoDuration: this.videoDuration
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
      clearInterval(this.videoTimer);
      clearTimeout(this.videoAutoStop);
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
    c: $data.tab === "video" ? 1 : "",
    d: common_vendor.o(($event) => $options.switchTab("video"), "c3"),
    e: $data.tab === "text" ? 1 : "",
    f: common_vendor.o(($event) => $options.switchTab("text"), "94"),
    g: $data.todayRecorded
  }, $data.todayRecorded ? {} : common_vendor.e({
    h: $data.tab === "audio"
  }, $data.tab === "audio" ? common_vendor.e({
    i: $data.audioState === "idle"
  }, $data.audioState === "idle" ? {
    j: common_vendor.o((...args) => $options.startRecord && $options.startRecord(...args), "e4")
  } : $data.audioState === "recording" ? {
    l: common_vendor.t($data.recSeconds),
    m: common_vendor.o((...args) => $options.stopRecord && $options.stopRecord(...args), "aa")
  } : {
    n: common_vendor.t($data.playing ? "❚❚" : "▶"),
    o: common_vendor.o((...args) => $options.togglePlay && $options.togglePlay(...args), "47"),
    p: common_vendor.t($data.recSeconds),
    q: common_vendor.o((...args) => $options.resetRecord && $options.resetRecord(...args), "1a")
  }, {
    k: $data.audioState === "recording"
  }) : $data.tab === "video" ? common_vendor.e({
    s: $data.videoState !== "recorded"
  }, $data.videoState !== "recorded" ? {
    t: common_vendor.o((...args) => $options.onCameraError && $options.onCameraError(...args), "ee")
  } : {
    v: $data.videoPath
  }, {
    w: $data.videoState === "idle"
  }, $data.videoState === "idle" ? {
    x: common_vendor.o((...args) => $options.startVideo && $options.startVideo(...args), "98")
  } : $data.videoState === "recording" ? {
    z: common_vendor.t($data.videoSeconds),
    A: common_vendor.o(($event) => $options.stopVideo(), "2b")
  } : {
    B: common_vendor.o((...args) => $options.resetVideo && $options.resetVideo(...args), "f1")
  }, {
    y: $data.videoState === "recording"
  }) : common_vendor.e({
    C: !$data.todayRecorded
  }, !$data.todayRecorded ? {
    D: $data.textContent,
    E: common_vendor.o(($event) => $data.textContent = $event.detail.value, "1c")
  } : {}, {
    F: !$data.todayRecorded
  }, !$data.todayRecorded ? {
    G: common_vendor.t($data.textContent.length)
  } : {}), {
    r: $data.tab === "video"
  }), {
    H: !$data.todayRecorded
  }, !$data.todayRecorded ? {
    I: common_vendor.t($data.lockYears),
    J: !$options.canSubmit ? 1 : "",
    K: !$options.canSubmit,
    L: common_vendor.o((...args) => $options.onSubmit && $options.onSubmit(...args), "fa")
  } : {});
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-98f0e4ec"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/create/create.js.map
