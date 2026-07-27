const { wxAppId, wxAppSecret } = require('config')
const { createToken } = require('token')
const db = uniCloud.database()

// 微信登录 + 首次自动注册（每个 openid 仅一个账号，不可注销）
exports.main = async (event) => {
  const { code } = event
  if (!code) {
    return { code: -1, message: '缺少登录 code' }
  }
  if (!wxAppSecret) {
    return { code: -1, message: '服务端未配置 wxAppSecret，请联系管理员' }
  }

  // 用 code 换取 openid
  let session
  try {
    const res = await uniCloud.httpclient.request(
      `https://api.weixin.qq.com/sns/jscode2session?appid=${wxAppId}&secret=${wxAppSecret}&js_code=${code}&grant_type=authorization_code`,
      { method: 'GET', dataType: 'json' }
    )
    session = res.data
  } catch (e) {
    return { code: -1, message: '微信登录接口请求失败' }
  }

  if (!session || session.errcode) {
    return { code: -1, message: '微信登录失败：' + (session && session.errmsg || '未知错误') }
  }

  const { openid } = session
  const users = db.collection('users')

  let userRes = await users.where({ openid }).get()
  let user
  if (userRes.data.length === 0) {
    const addRes = await users.add({
      openid,
      is_initialized: false,
      lock_years: 1,
      create_date: Date.now()
    })
    const newId = addRes.id || addRes._id
    userRes = await users.doc(newId).get()
    user = userRes.data[0]
  } else {
    user = userRes.data[0]
  }

  const token = createToken(openid, user._id)
  return {
    code: 0,
    data: { token, user }
  }
}
