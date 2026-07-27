import { callCloud } from './api'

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
