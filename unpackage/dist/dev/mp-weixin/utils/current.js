"use strict";
let _current = null;
function setCurrentMessage(m) {
  _current = m;
}
function getCurrentMessage() {
  return _current;
}
exports.getCurrentMessage = getCurrentMessage;
exports.setCurrentMessage = setCurrentMessage;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/current.js.map
