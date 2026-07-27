"use strict";
const common_vendor = require("../common/vendor.js");
const utils_api = require("./api.js");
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
function getUserInfo() {
  return common_vendor.index.getStorageSync("userInfo");
}
function setUserInfo(user) {
  common_vendor.index.setStorageSync("userInfo", user);
}
function logout() {
  common_vendor.index.removeStorageSync("token");
  common_vendor.index.removeStorageSync("userInfo");
}
exports.getUserInfo = getUserInfo;
exports.logout = logout;
exports.setUserInfo = setUserInfo;
exports.wechatLogin = wechatLogin;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/auth.js.map
