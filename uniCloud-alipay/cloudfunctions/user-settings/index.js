const { verify } = require('token')
const db = uniCloud.database()

// 更新时间锁年数（1-10 年）。仅影响后续新消息，已创建消息的 unlock_time 不变
exports.main = async (event) => {
  const payload = verify(event.token)
  if (!payload) {
    return { code: 401, message: '登录态失效，请重新登录' }
  }

  const lockYears = parseInt(event.lockYears)
  if (isNaN(lockYears) || lockYears < 1 || lockYears > 10) {
    return { code: -1, message: '时间锁年数需在 1-10 之间' }
  }

  const users = db.collection('users')
  await users.doc(payload.uid).update({
    lock_years: lockYears,
    update_date: Date.now()
  })

  return { code: 0, data: { lockYears } }
}
