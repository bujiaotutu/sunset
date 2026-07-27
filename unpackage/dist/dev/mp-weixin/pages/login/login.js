"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_auth = require("../../utils/auth.js");
const _sfc_main = {
  onLoad() {
    const user = utils_auth.getUserInfo();
    if (user) {
      if (!user.is_initialized) {
        common_vendor.index.reLaunch({ url: "/pages/setup/setup" });
      } else {
        common_vendor.index.reLaunch({ url: "/pages/index/index" });
      }
    }
  },
  methods: {
    async onLogin() {
      this.$showLoading("登录中");
      try {
        const user = await utils_auth.wechatLogin();
        this.$hideLoading();
        if (!user.is_initialized) {
          common_vendor.index.reLaunch({ url: "/pages/setup/setup" });
        } else {
          common_vendor.index.reLaunch({ url: "/pages/index/index" });
        }
      } catch (e) {
        this.$hideLoading();
        this.$toast(e.message || "登录失败");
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
    a: common_vendor.o((...args) => $options.onLogin && $options.onLogin(...args), "e4")
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-e4e4508d"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/login/login.js.map
