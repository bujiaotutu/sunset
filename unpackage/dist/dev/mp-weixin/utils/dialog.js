"use strict";
const common_vendor = require("../common/vendor.js");
const dialogState = common_vendor.reactive({
  toast: { visible: false, text: "", type: "none" },
  // none | success | error
  modal: {
    visible: false,
    title: "",
    content: "",
    confirmText: "确定",
    cancelText: "取消",
    showCancel: true
  },
  loading: { visible: false, text: "加载中" }
});
let _toastTimer = null;
let _modalResolve = null;
function toast(text, opts = {}) {
  dialogState.toast.text = text;
  dialogState.toast.type = opts.type || "none";
  dialogState.toast.visible = true;
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => {
    dialogState.toast.visible = false;
  }, opts.duration || 2e3);
}
function showLoading(text = "加载中") {
  dialogState.loading.text = text;
  dialogState.loading.visible = true;
}
function hideLoading() {
  dialogState.loading.visible = false;
}
function modal(opts = {}) {
  return new Promise((resolve) => {
    dialogState.modal.title = opts.title || "";
    dialogState.modal.content = opts.content || "";
    dialogState.modal.confirmText = opts.confirmText || "确定";
    dialogState.modal.cancelText = opts.cancelText || "取消";
    dialogState.modal.showCancel = opts.showCancel !== false;
    dialogState.modal.visible = true;
    _modalResolve = resolve;
  });
}
function resolveModal(confirm) {
  dialogState.modal.visible = false;
  if (_modalResolve) {
    _modalResolve({ confirm, cancel: !confirm });
    _modalResolve = null;
  }
}
exports.dialogState = dialogState;
exports.hideLoading = hideLoading;
exports.modal = modal;
exports.resolveModal = resolveModal;
exports.showLoading = showLoading;
exports.toast = toast;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/dialog.js.map
