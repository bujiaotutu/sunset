const { verify } = require('token')
const db = uniCloud.database()

// 更新时间锁年数（1-10 年）。仅影响后续新消息，已创建消息的 unlock_time 不变
exports.main = async (event) => {
  const payload = verify(event.token)
  if (!payload) {
    return { code: 401, message: '登录态失效，请重新登录' }
  }

  const users = db.collection('users')
  const updateData = { update_date: Date.now() }

  const lockYears = parseInt(event.lockYears)
  if (!isNaN(lockYears) && lockYears >= 1 && lockYears <= 10) {
    updateData.lock_years = lockYears
  }

  // 测试开关：跳过时间锁（仅调试用）
  if (typeof event.bypassLock === 'boolean') {
    updateData.bypass_lock = event.bypassLock
  }

  if (Object.keys(updateData).length === 1) {
    return { code: -1, message: '没有需要更新的设置' }
  }

  await users.doc(payload.uid).update(updateData)

  return { code: 0, data: { lockYears: updateData.lock_years, bypassLock: updateData.bypass_lock } }
}
