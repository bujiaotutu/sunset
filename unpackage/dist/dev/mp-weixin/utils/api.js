"use strict";
const common_vendor = require("../common/vendor.js");
async function callCloud(name, data = {}) {
  const token = common_vendor.index.getStorageSync("token");
  let res;
  common_vendor.index.__f__("log", "at utils/api.js:5", "token:", token);
  try {
    res = await common_vendor.wr.callFunction({ name, data: { ...data, token } });
    common_vendor.index.__f__("log", "at utils/api.js:8", "res:", res);
  } catch (e) {
    common_vendor.index.__f__("error", "at utils/api.js:11", "[callCloud] 云函数调用失败:", name, e);
    const msg = e && (e.message || e.errMsg) || "请检查网络";
    throw new Error("网络请求失败：" + msg);
  }
  const result = res.result;
  if (!result) {
    throw new Error("服务异常");
  }
  if (result.code === 401) {
    common_vendor.index.removeStorageSync("token");
    common_vendor.index.removeStorageSync("userInfo");
    common_vendor.index.reLaunch({ url: "/pages/login/login" });
    throw new Error(result.message || "登录已过期");
  }
  if (result.code === -1 && result.message === "用户不存在") {
    common_vendor.index.removeStorageSync("token");
    common_vendor.index.removeStorageSync("userInfo");
    common_vendor.index.reLaunch({ url: "/pages/login/login" });
    throw new Error(result.message || "账户不存在，请重新登录");
  }
  if (result.code === 0) {
    return result.data;
  }
  throw new Error(result.message || "请求失败");
}
exports.callCloud = callCloud;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/api.js.map
