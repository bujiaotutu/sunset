"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_api = require("../../utils/api.js");
const utils_auth = require("../../utils/auth.js");
const _sfc_main = {
  data() {
    return {
      loggedIn: false,
      home: {
        remainingDays: "—",
        livedDays: 0,
        totalDays: 0,
        percent: 0,
        lockYears: 1,
        todayRecorded: false
      },
      totalCount: 0
    };
  },
  onShow() {
    this.loggedIn = utils_auth.isLoggedIn();
    if (!this.loggedIn) {
      return;
    }
    const user = utils_auth.getUserInfo();
    if (user && !user.is_initialized) {
      common_vendor.index.reLaunch({ url: "/pages/setup/setup" });
      return;
    }
    this.loadHome();
  },
  methods: {
    async loadHome() {
      try {
        const data = await utils_api.callCloud("get-home-data");
        if (data.isInitialized === false) {
          common_vendor.index.reLaunch({ url: "/pages/setup/setup" });
          return;
        }
        this.home = data;
        this.totalCount = data.messageCount || 0;
      } catch (e) {
        if (e.message)
          this.$toast(e.message);
      }
    },
    goCreate() {
      if (!utils_auth.requireLogin())
        return;
      if (this.home.todayRecorded) {
        this.$toast("今天已经留过声了");
        return;
      }
      common_vendor.index.navigateTo({ url: "/pages/create/create" });
    },
    goTimeline() {
      if (!utils_auth.requireLogin())
        return;
      common_vendor.index.switchTab({ url: "/pages/timeline/timeline" });
    },
    goSettings() {
      if (!utils_auth.requireLogin())
        return;
      common_vendor.index.switchTab({ url: "/pages/settings/settings" });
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
    a: common_vendor.t($data.home.remainingDays),
    b: common_vendor.t($data.home.livedDays),
    c: common_vendor.t($data.home.totalDays),
    d: $data.home.percent + "%",
    e: common_vendor.t($data.home.percent),
    f: !$data.loggedIn
  }, !$data.loggedIn ? {} : !$data.home.todayRecorded ? {} : {
    h: common_vendor.t($data.home.lockYears)
  }, {
    g: !$data.home.todayRecorded,
    i: common_vendor.o((...args) => $options.goCreate && $options.goCreate(...args), "a8"),
    j: common_vendor.t($data.loggedIn ? $data.totalCount : "—"),
    k: common_vendor.o((...args) => $options.goTimeline && $options.goTimeline(...args), "cf"),
    l: common_vendor.t($data.loggedIn ? $data.home.lockYears : "—"),
    m: common_vendor.o((...args) => $options.goSettings && $options.goSettings(...args), "ec")
  });
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-1cf27b2a"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/index/index.js.map
