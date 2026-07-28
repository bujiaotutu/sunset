const { verify } = require('token')
const { getBeijingDateStr, calcLife } = require('date')
const db = uniCloud.database()

// 首页数据：倒计时计算 + 今日是否已记录
exports.main = async (event) => {
  const payload = verify(event.token)
  if (!payload) {
    return { code: 401, message: '登录态失效，请重新登录' }
  }

  const users = db.collection('users')
  const userRes = await users.doc(payload.uid).get()
  if (userRes.data.length === 0) {
    return { code: -1, message: '用户不存在' }
  }
  const user = userRes.data[0]
  const msgCol = db.collection('messages')

  const todayStr = getBeijingDateStr()
  const todayRes = await msgCol.where({ uid: payload.uid, date: todayStr }).get()

  if (!user.is_initialized || !user.birth_date) {
    return {
      code: 0,
      data: {
        isInitialized: false,
        lockYears: user.lock_years || 1,
        bypassLock: user.bypass_lock || false,
        todayRecorded: todayRes.data.length > 0
      }
    }
  }

  const life = calcLife(user.birth_date)
  const countRes = await msgCol.where({ uid: payload.uid }).count()

  return {
    code: 0,
    data: {
      isInitialized: true,
      remainingDays: life.remainingDays,
      livedDays: life.livedDays,
      totalDays: life.totalDays,
      percent: Math.round(life.percent * 100) / 100,
      bornDate: user.birth_date,
      deathDate: life.deathDate,
      lockYears: user.lock_years,
      bypassLock: user.bypass_lock || false,
      todayRecorded: todayRes.data.length > 0,
      messageCount: countRes.total || 0
    }
  }
}
