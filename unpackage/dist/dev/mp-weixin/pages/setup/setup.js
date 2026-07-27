"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_api = require("../../utils/api.js");
const utils_auth = require("../../utils/auth.js");
const utils_date = require("../../utils/date.js");
const _sfc_main = {
  data() {
    return {
      today: utils_date.getBeijingDateStr(),
      birthDate: ""
    };
  },
  onLoad() {
    const user = utils_auth.getUserInfo();
    if (!user) {
      common_vendor.index.reLaunch({ url: "/pages/login/login" });
      return;
    }
    if (user.is_initialized) {
      common_vendor.index.reLaunch({ url: "/pages/index/index" });
    }
  },
  methods: {
    onDateChange(e) {
      this.birthDate = e.detail.value;
    },
    async onConfirm() {
      if (!this.birthDate)
        return;
      const ts = new Date(this.birthDate.replace(/-/g, "/")).getTime();
      this.$showLoading("保存中");
      try {
        const user = await utils_api.callCloud("user-setup", { birthDate: ts });
        utils_auth.setUserInfo(user);
        this.$hideLoading();
        common_vendor.index.reLaunch({ url: "/pages/index/index" });
      } catch (e) {
        this.$hideLoading();
        this.$toast(e.message || "设置失败");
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
    a: common_vendor.t($data.birthDate ? $data.birthDate : "请选择年月日"),
    b: !$data.birthDate ? 1 : "",
    c: $data.birthDate || $data.today,
    d: $data.today,
    e: common_vendor.o((...args) => $options.onDateChange && $options.onDateChange(...args), "58"),
    f: !$data.birthDate ? 1 : "",
    g: !$data.birthDate,
    h: common_vendor.o((...args) => $options.onConfirm && $options.onConfirm(...args), "f2")
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-2c0595d1"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/setup/setup.js.map
