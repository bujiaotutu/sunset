"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_api = require("../../utils/api.js");
const utils_auth = require("../../utils/auth.js");
const _sfc_main = {
  data() {
    return {
      lockYears: 1,
      bypassLock: false,
      about: "假设人有一百岁。从你绑定微信、填入生日那刻起，尽薪开始倒数。\n\n每天，你可以留一句话，或一段声音，或一段视频，交给时间保管。它们会在你设定的年限后，回到你面前。\n\n每个微信账号仅有一次开启的机会，生日不可更改——因为时间，从不为谁重来。"
    };
  },
  onShow() {
    if (!utils_auth.requireLogin({ onCancel: () => common_vendor.index.switchTab({ url: "/pages/index/index" }) }))
      return;
    this.loadSettings();
  },
  methods: {
    async loadSettings() {
      try {
        const data = await utils_api.callCloud("get-home-data");
        if (data.lockYears)
          this.lockYears = data.lockYears;
        if (typeof data.bypassLock === "boolean")
          this.bypassLock = data.bypassLock;
      } catch (e) {
      }
    },
    onSlide(e) {
      this.lockYears = e.detail.value;
    },
    async onSave() {
      this.$showLoading("保存中");
      try {
        await utils_api.callCloud("user-settings", { lockYears: this.lockYears });
        this.$hideLoading();
        this.$toast("已保存", { type: "success" });
      } catch (e) {
        this.$hideLoading();
        this.$toast(e.message || "保存失败");
      }
    },
    async onToggleBypass(e) {
      const val = e.detail.value;
      this.bypassLock = val;
      this.$showLoading("");
      try {
        await utils_api.callCloud("user-settings", { bypassLock: val });
        this.$hideLoading();
        this.$toast(val ? "已开启：可查看锁定消息" : "已关闭：恢复时间锁", { type: "success" });
      } catch (err) {
        this.bypassLock = !val;
        this.$hideLoading();
        this.$toast(err.message || "操作失败");
      }
    },
    async onLogout() {
      const res = await this.$modal({
        title: "退出登录",
        content: "账号将保留，下次登录仍是同一个你。"
      });
      if (res.confirm) {
        utils_auth.logout();
        common_vendor.index.reLaunch({ url: "/pages/login/login" });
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
  return {
    a: common_vendor.t($data.lockYears),
    b: common_vendor.t($data.lockYears),
    c: $data.lockYears,
    d: common_vendor.o((...args) => $options.onSlide && $options.onSlide(...args), "40"),
    e: common_vendor.o((...args) => $options.onSlide && $options.onSlide(...args), "ef"),
    f: common_vendor.o((...args) => $options.onSave && $options.onSave(...args), "ae"),
    g: common_vendor.t($data.about),
    h: common_vendor.o((...args) => $options.onLogout && $options.onLogout(...args), "0f")
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-7fad0a1c"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/settings/settings.js.map
