// 云函数调用封装：自动注入 token，统一返回结构，处理登录过期
export async function callCloud(name, data = {}) {
  const token = uni.getStorageSync('token')
  let res
  console.log('token:',token)
  try {
    res = await uniCloud.callFunction({ name, data: { ...data, token } })
	console.log('res:',res)
  } catch (e) {
    // 把底层真实错误暴露出来，便于定位（原先被统一文案掩盖）
    console.error('[callCloud] 云函数调用失败:', name, e)
    const msg = (e && (e.message || e.errMsg)) || '请检查网络'
    throw new Error('网络请求失败：' + msg)
  }

  const result = res.result
  if (!result) {
    throw new Error('服务异常')
  }

  // 401：token 失效，清理并跳登录
  if (result.code === 401) {
    uni.removeStorageSync('token')
    uni.removeStorageSync('userInfo')
    uni.reLaunch({ url: '/pages/login/login' })
    throw new Error(result.message || '登录已过期')
  }

  if (result.code === 0) {
    return result.data
  }

  throw new Error(result.message || '请求失败')
}
