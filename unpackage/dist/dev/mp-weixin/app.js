"use strict";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const common_vendor = require("./common/vendor.js");
const utils_dialog = require("./utils/dialog.js");
if (!Math) {
  "./pages/index/index.js";
  "./pages/login/login.js";
  "./pages/setup/setup.js";
  "./pages/create/create.js";
  "./pages/timeline/timeline.js";
  "./pages/detail/detail.js";
  "./pages/settings/settings.js";
}
const _sfc_main = {
  onLaunch() {
    common_vendor.index.__f__("log", "at App.vue:7", "尽薪 · onLaunch");
  },
  onShow() {
  },
  globalData: {}
};
function createApp() {
  const app = common_vendor.createSSRApp(_sfc_main);
  app.config.globalProperties.$toast = utils_dialog.toast;
  app.config.globalProperties.$modal = utils_dialog.modal;
  app.config.globalProperties.$showLoading = utils_dialog.showLoading;
  app.config.globalProperties.$hideLoading = utils_dialog.hideLoading;
  return {
    app
  };
}
createApp().app.mount("#app");
exports.createApp = createApp;
//# sourceMappingURL=../.sourcemap/mp-weixin/app.js.map
