// 页面间传递当前选中的消息对象（时光轴 -> 详情）
let _current = null

export function setCurrentMessage(m) {
  _current = m
}

export function getCurrentMessage() {
  return _current
}
