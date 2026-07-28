import { callCloud } from './api'
import { modal } from './dialog'

// 微信登录 + 本地登录态管理
export async function wechatLogin() {
  const loginRes = await uni.login({ provider: 'weixin' })
  if (!loginRes || !loginRes.code) {
    throw new Error('获取微信登录凭证失败')
  }
  const result = await callCloud('user-login', { code: loginRes.code })
  uni.setStorageSync('token', result.token)
  uni.setStorageSync('userInfo', result.user)
  return result.user
}

export function getToken() {
  return uni.getStorageSync('token')
}

export function getUserInfo() {
  return uni.getStorageSync('userInfo')
}

export function isLoggedIn() {
  return !!getToken()
}

export function setUserInfo(user) {
  uni.setStorageSync('userInfo', user)
}

export function logout() {
  uni.removeStorageSync('token')
  uni.removeStorageSync('userInfo')
}

// 登录拦截：已登录返回 true；未登录弹出自定义登录提示，确认后跳登录页，返回 false。
// opts.onCancel：用户点击「稍后」时执行的回调（如返回首页 / 返回上一页）。
export function requireLogin(opts = {}) {
  if (isLoggedIn()) return true
  modal({
    title: opts.title || '需要登录',
    content: opts.content || '使用该功能需要先登录，是否前往登录？',
    confirmText: '去登录',
    cancelText: '稍后'
  }).then(({ confirm }) => {
    if (confirm) {
      uni.reLaunch({ url: '/pages/login/login' })
    } else if (typeof opts.onCancel === 'function') {
      opts.onCancel()
    }
  })
  return false
}
