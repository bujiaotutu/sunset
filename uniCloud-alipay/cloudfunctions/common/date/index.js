// 日期工具 —— 统一使用北京时间（UTC+8）作为「今天」的标准
function pad(n) {
  return String(n).padStart(2, '0')
}

// 返回北京时间 YYYY-MM-DD（不依赖运行环境时区）
function getBeijingDateStr(date = new Date()) {
  const utc8 = new Date(date.getTime() + 8 * 3600 * 1000)
  return `${utc8.getUTCFullYear()}-${pad(utc8.getUTCMonth() + 1)}-${pad(utc8.getUTCDate())}`
}

// 计算 100 岁人生倒计时的核心数据
function calcLife(birthDate) {
  const birth = new Date(birthDate)
  const end = new Date(birth.getTime())
  end.setFullYear(end.getFullYear() + 100)
  const now = Date.now()

  const totalMs = end.getTime() - birth.getTime()
  const livedMs = now - birth.getTime()
  const remainingMs = end.getTime() - now

  const totalDays = Math.floor(totalMs / 86400000)
  const livedDays = Math.max(0, Math.floor(livedMs / 86400000))
  const remainingDays = Math.max(0, Math.floor(remainingMs / 86400000))
  const percent = totalDays > 0 ? Math.min(100, (livedDays / totalDays) * 100) : 0

  return {
    totalDays,
    livedDays,
    remainingDays,
    percent,
    deathDate: end.getTime()
  }
}

module.exports = { getBeijingDateStr, calcLife }
