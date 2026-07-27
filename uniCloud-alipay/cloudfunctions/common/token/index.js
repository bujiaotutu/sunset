// 轻量 token：HMAC-SHA256 签名，无状态，含 openid + uid + 过期时间
const crypto = require('crypto')
const { tokenSecret } = require('config')

function b64url(buf) {
  return Buffer.from(buf).toString('base64url')
}

function createToken(openid, uid) {
  const payload = {
    openid,
    uid,
    iat: Date.now(),
    exp: Date.now() + 30 * 24 * 3600 * 1000 // 30 天
  }
  const data = b64url(JSON.stringify(payload))
  const sig = crypto
    .createHmac('sha256', tokenSecret)
    .update(data)
    .digest('base64url')
  return `${data}.${sig}`
}

// 校验成功返回 payload，失败返回 null
function verify(token) {
  if (!token || typeof token !== 'string') return null
  try {
    const parts = token.split('.')
    if (parts.length !== 2) return null
    const [data, sig] = parts
    const expected = crypto
      .createHmac('sha256', tokenSecret)
      .update(data)
      .digest('base64url')
    if (sig !== expected) return null
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString())
    if (payload.exp && payload.exp < Date.now()) return null
    return payload
  } catch (e) {
    return null
  }
}

module.exports = { createToken, verify }
