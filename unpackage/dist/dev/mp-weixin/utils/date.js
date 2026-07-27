"use strict";
function pad(n) {
  return String(n).padStart(2, "0");
}
function getBeijingDateStr(date = /* @__PURE__ */ new Date()) {
  const utc8 = new Date(date.getTime() + 8 * 3600 * 1e3);
  return `${utc8.getUTCFullYear()}-${pad(utc8.getUTCMonth() + 1)}-${pad(utc8.getUTCDate())}`;
}
function formatDateCn(str) {
  const [y, m, d] = str.split("-");
  return `${y}年${parseInt(m, 10)}月${parseInt(d, 10)}日`;
}
exports.formatDateCn = formatDateCn;
exports.getBeijingDateStr = getBeijingDateStr;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/date.js.map
