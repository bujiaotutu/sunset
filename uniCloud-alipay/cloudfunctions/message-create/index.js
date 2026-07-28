const { verify } = require('token')
const { getBeijingDateStr } = require('date')
const db = uniCloud.database()

// 创建每日消息（录音 / 视频 / 文字），每日仅一条，自动计算解锁时间
exports.main = async (event) => {
  const payload = verify(event.token)
  if (!payload) {
    return { code: 401, message: '登录态失效，请重新登录' }
  }

  const { type, content, audioFileId, audioDuration, videoFileId, videoDuration } = event
  if (!type || !['text', 'audio', 'video'].includes(type)) {
    return { code: -1, message: '消息类型错误' }
  }
  if (type === 'text' && (!content || !content.trim())) {
    return { code: -1, message: '内容不能为空' }
  }
  if (type === 'audio' && !audioFileId) {
    return { code: -1, message: '音频未上传' }
  }
  if (type === 'video' && !videoFileId) {
    return { code: -1, message: '视频未上传' }
  }

  const users = db.collection('users')
  const userRes = await users.doc(payload.uid).get()
  if (userRes.data.length === 0) {
    return { code: -1, message: '用户不存在' }
  }
  const lockYears = userRes.data[0].lock_years || 1

  const now = Date.now()
  const dateStr = getBeijingDateStr(new Date(now))

  // 每日一条限制（uid_date 唯一索引 + 查询双保险）
  const msgCol = db.collection('messages')
  const existRes = await msgCol.where({ uid: payload.uid, date: dateStr }).get()
  if (existRes.data.length > 0) {
    return { code: -1, message: '今天已经留过了' }
  }

  const unlockTime = new Date(now)
  unlockTime.setFullYear(unlockTime.getFullYear() + lockYears)

  const doc = {
    uid: payload.uid,
    uid_date: `${payload.uid}_${dateStr}`,
    date: dateStr,
    type,
    content: type === 'text' ? content.trim() : '',
    audio_file_id: type === 'audio' ? audioFileId : '',
    audio_duration: type === 'audio' ? Math.max(0, Math.round(audioDuration || 0)) : 0,
    video_file_id: type === 'video' ? videoFileId : '',
    video_duration: type === 'video' ? Math.max(0, Math.round(videoDuration || 0)) : 0,
    create_time: now,
    unlock_time: unlockTime.getTime()
  }

  try {
    const addRes = await msgCol.add(doc)
    return {
      code: 0,
      data: { id: addRes.id || addRes._id, unlockTime: unlockTime.getTime() }
    }
  } catch (e) {
    // 唯一索引冲突兜底
    if (e.message && e.message.indexOf('duplicate') > -1) {
      return { code: -1, message: '今天已经留过了' }
    }
    return { code: -1, message: '保存失败：' + e.message }
  }
}
