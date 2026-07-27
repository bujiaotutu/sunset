const { verify } = require('token')

// 设置出生日期（仅一次，设置后不可修改）
exports.main = async (event) => {
  console.log('[user-setup] event=', JSON.stringify(event))
  try {
    const db = uniCloud.database()
    const payload = verify(event.token)
    if (!payload) {
      return { code: 401, message: '登录态失效，请重新登录' }
    }

    const { birthDate } = event // 时间戳（毫秒）
    if (!birthDate || typeof birthDate !== 'number') {
      return { code: -1, message: '缺少出生日期' }
    }

    const bd = new Date(birthDate)
    if (isNaN(bd.getTime())) {
      return { code: -1, message: '出生日期格式错误' }
    }
    if (bd.getTime() > Date.now()) {
      return { code: -1, message: '出生日期不能晚于今天' }
    }
    // 年龄上限保护：不超过 100 岁
    if (Date.now() - bd.getTime() > 100 * 365.25 * 86400000) {
      return { code: -1, message: '出生日期超出范围' }
    }

    const users = db.collection('users')
    console.log('[user-setup] uid=', payload.uid, 'birthDate=', birthDate)
    const userRes = await users.doc(payload.uid).get()
    if (userRes.data.length === 0) {
      return { code: -1, message: '用户不存在' }
    }
    if (userRes.data[0].is_initialized) {
      return { code: -1, message: '生日已设置，不可修改' }
    }

    await users.doc(payload.uid).update({
      birth_date: bd.getTime(),
      is_initialized: true,
      update_date: Date.now()
    })

    const updated = await users.doc(payload.uid).get()
    return { code: 0, data: updated.data[0] }
  } catch (e) {
    console.error('[user-setup] 异常:', e)
    return { code: -1, message: 'user-setup 异常: ' + (e && e.message), stack: e && e.stack }
  }
}
