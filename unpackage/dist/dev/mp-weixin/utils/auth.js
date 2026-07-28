"use strict";
const common_vendor = require("../common/vendor.js");
const utils_api = require("./api.js");
const utils_dialog = require("./dialog.js");
async function wechatLogin() {
  const loginRes = await common_vendor.index.login({ provider: "weixin" });
  if (!loginRes || !loginRes.code) {
    throw new Error("获取微信登录凭证失败");
  }
  const result = await utils_api.callCloud("user-login", { code: loginRes.code });
  common_vendor.index.setStorageSync("token", result.token);
  common_vendor.index.setStorageSync("userInfo", result.user);
  return result.user;
}
function getToken() {
  return common_vendor.index.getStorageSync("token");
}
function getUserInfo() {
  return common_vendor.index.getStorageSync("userInfo");
}
function isLoggedIn() {
  return !!getToken();
}
function setUserInfo(user) {
  common_vendor.index.setStorageSync("userInfo", user);
}
function logout() {
  common_vendor.index.removeStorageSync("token");
  common_vendor.index.removeStorageSync("userInfo");
}
function requireLogin(opts = {}) {
  if (isLoggedIn())
    return true;
  utils_dialog.modal({
    title: opts.title || "需要登录",
    content: opts.content || "使用该功能需要先登录，是否前往登录？",
    confirmText: "去登录",
    cancelText: "稍后"
  }).then(({ confirm }) => {
    if (confirm) {
      common_vendor.index.reLaunch({ url: "/pages/login/login" });
    } else if (typeof opts.onCancel === "function") {
      opts.onCancel();
    }
  });
  return false;
}
exports.getUserInfo = getUserInfo;
exports.isLoggedIn = isLoggedIn;
exports.logout = logout;
exports.requireLogin = requireLogin;
exports.setUserInfo = setUserInfo;
exports.wechatLogin = wechatLogin;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/auth.js.map
