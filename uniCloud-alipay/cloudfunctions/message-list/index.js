const { verify } = require('token')
const { getBeijingDateStr } = require('date')
const db = uniCloud.database()

// 消息列表：按日期倒序，动态判断锁定状态，锁定消息不返回内容
exports.main = async (event) => {
  const payload = verify(event.token)
  if (!payload) {
    return { code: 401, message: '登录态失效，请重新登录' }
  }

  const page = Math.max(1, parseInt(event.page) || 1)
  const pageSize = Math.min(50, Math.max(1, parseInt(event.pageSize) || 20))
  const now = Date.now()

  // 测试模式：跳过时间锁（bypass_lock 为 true 时所有消息立即可查看）
  const userRes = await db.collection('users').doc(payload.uid).get()
  const bypassLock = !!(userRes.data[0] && userRes.data[0].bypass_lock)

  const msgCol = db.collection('messages')
  const res = await msgCol
    .where({ uid: payload.uid })
    .orderBy('date', 'desc')
    .orderBy('create_time', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get()
  const countRes = await msgCol.where({ uid: payload.uid }).count()

  const list = res.data.map((m) => {
    const isLocked = bypassLock ? false : (m.unlock_time > now)
    return {
      id: m._id,
      date: m.date,
      type: m.type,
      createTime: m.create_time,
      unlockTime: m.unlock_time,
      isLocked,
      unlockDateStr: getBeijingDateStr(new Date(m.unlock_time)),
      // 解锁后才返回内容，保护「时间胶囊」
      content: isLocked ? '' : (m.content || ''),
      audioFileId: isLocked ? '' : (m.audio_file_id || ''),
      audioDuration: isLocked ? 0 : (m.audio_duration || 0),
      videoFileId: isLocked ? '' : (m.video_file_id || ''),
      videoDuration: isLocked ? 0 : (m.video_duration || 0)
    }
  })

  return {
    code: 0,
    data: { list, page, pageSize, hasMore: res.data.length === pageSize, total: countRes.total || 0 }
  }
}
