# 项目长期记忆 - 余生小程序

## 项目概述
- 名称：余生（lastDaySay）—— 原称「人生倒计时」
- 类型：微信小程序
- 主题：假设100岁寿命，倒计剩余天数，每日留一条带时间锁的语音或文字消息
- 技术栈：uniapp + Vue3 + uniCloud（支付宝云 uniCloud-alipay）
- 工作目录：E:\WorkerPlace\DEMO\lastDaySay

## 核心规则
- 微信账号唯一、不可注销、仅一次初始化机会
- 生日仅能设置一次
- 每天只能创建一条消息（录音或文字）
- 消息时间锁默认1年，可在设置中调整（1-10年）
- 修改锁年数仅影响新消息

## 页面结构
login → setup → index(首页倒计时) → create(录音/文字) → timeline(时光轴) → detail(详情) → settings(设置)

## 已确认事项
- 微信小程序名称：余生
- 微信小程序 AppID：wxda7e4b5544733790
- uniCloud 云厂商：支付宝云（目录 uniCloud-alipay）
- 注：支付宝云作后端跑微信小程序可行，云厂商与客户端平台解耦

## 关键实现要点（交接用）
- token 自签名无状态（common/token，HMAC-SHA256，含 openid+uid+exp）
- 微信登录用 code2Session，需填 wxAppSecret（common/config）
- 每日一条：uid_date 唯一索引 + 云函数查询双保险
- 时间锁：unlock_time 动态判断，列表不返回锁定内容
- 倒计口径：北京时间(UTC+8)，100岁=setFullYear(+100)
- tabBar 为纯文字（无图标），符合简约要求
- ⚠️ 样式坑：运行时 CSS 变量(--bg/--accent/--text 等)必须写在 App.vue 全局 `<style>` 的 `page` 上；uni.scss 只会被 `<style lang="scss">` 引入，普通 `<style>` 页面读不到，会导致背景全黑、按钮透明等"变量未定义"问题
- 状态：代码已全部写完（27源码文件），待用户自建支付宝云服务空间+上传schema+部署云函数+填密钥
