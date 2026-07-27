// 前端日期工具 —— 与云函数保持一致的北京时间口径
function pad(n) {
  return String(n).padStart(2, '0')
}

export function getBeijingDateStr(date = new Date()) {
  const utc8 = new Date(date.getTime() + 8 * 3600 * 1000)
  return `${utc8.getUTCFullYear()}-${pad(utc8.getUTCMonth() + 1)}-${pad(utc8.getUTCDate())}`
}

// 100 岁人生倒计时计算
export function calcLife(birthDate) {
  const birth = new Date(birthDate)
  const end = new Date(birth.getTime())
  end.setFullYear(end.getFullYear() + 100)
  const now = Date.now()

  const totalMs = end.getTime() - birth.getTime()
  const livedMs = now - birth.getTime()
  const remainingMs = end.getTime() - now

  return {
    totalDays: Math.floor(totalMs / 86400000),
    livedDays: Math.max(0, Math.floor(livedMs / 86400000)),
    remainingDays: Math.max(0, Math.floor(remainingMs / 86400000)),
    percent: totalMs > 0 ? Math.min(100, (Math.floor(livedMs / 86400000) / Math.floor(totalMs / 86400000)) * 100) : 0,
    deathDate: end.getTime()
  }
}

// 格式化为「2026年7月27日」
export function formatDateCn(str) {
  const [y, m, d] = str.split('-')
  return `${y}年${parseInt(m, 10)}月${parseInt(d, 10)}日`
}

// 距离解锁还有多久（用于详情页）
export function daysUntil(unlockTime) {
  const ms = unlockTime - Date.now()
  if (ms <= 0) return 0
  return Math.ceil(ms / 86400000)
}
