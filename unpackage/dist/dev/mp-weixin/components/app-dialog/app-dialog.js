"use strict";
const utils_dialog = require("../../utils/dialog.js");
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  name: "AppDialog",
  data() {
    return { s: utils_dialog.dialogState };
  },
  methods: {
    onConfirm() {
      utils_dialog.resolveModal(true);
    },
    onCancel() {
      utils_dialog.resolveModal(false);
    },
    onMask() {
      if (this.s.modal.showCancel)
        utils_dialog.resolveModal(false);
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: $data.s.loading.visible
  }, $data.s.loading.visible ? {
    b: common_vendor.t($data.s.loading.text)
  } : {}, {
    c: $data.s.modal.visible
  }, $data.s.modal.visible ? common_vendor.e({
    d: $data.s.modal.title
  }, $data.s.modal.title ? {
    e: common_vendor.t($data.s.modal.title)
  } : {}, {
    f: common_vendor.t($data.s.modal.content),
    g: $data.s.modal.showCancel
  }, $data.s.modal.showCancel ? {
    h: common_vendor.t($data.s.modal.cancelText),
    i: common_vendor.o((...args) => $options.onCancel && $options.onCancel(...args), "b8")
  } : {}, {
    j: common_vendor.t($data.s.modal.confirmText),
    k: common_vendor.o((...args) => $options.onConfirm && $options.onConfirm(...args), "c6"),
    l: !$data.s.modal.showCancel ? 1 : "",
    m: common_vendor.o(() => {
    }, "2b"),
    n: common_vendor.o((...args) => $options.onMask && $options.onMask(...args), "f9")
  }) : {}, {
    o: $data.s.toast.visible
  }, $data.s.toast.visible ? common_vendor.e({
    p: $data.s.toast.type === "success"
  }, $data.s.toast.type === "success" ? {} : $data.s.toast.type === "error" ? {} : {}, {
    q: $data.s.toast.type === "error",
    r: common_vendor.t($data.s.toast.text),
    s: common_vendor.n("toast-" + $data.s.toast.type)
  }) : {});
}
const Component = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-19ea14e5"]]);
wx.createComponent(Component);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/components/app-dialog/app-dialog.js.map
