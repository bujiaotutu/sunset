# 项目长期记忆 - 尽薪小程序

## 项目概述
- 名称：尽薪（lastDaySay）—— 原名「余生」，2026-07-27 全量改名；最初概念叫「人生倒计时」
- 类型：微信小程序
- 主题：假设100岁寿命，倒计剩余天数，每日留一条带时间锁的语音/视频/文字消息
- 技术栈：uniapp + Vue3 + uniCloud（支付宝云 uniCloud-alipay）
- 工作目录：E:\WorkerPlace\DEMO\lastDaySay

## 核心规则
- 微信账号唯一、不可注销、仅一次初始化机会
- 生日仅能设置一次
- 每天只能创建一条消息（语音 / 视频 / 文字 三选一）
- 消息时间锁默认1年，可在设置中调整（1-10年）
- 修改锁年数仅影响新消息
- 语音时长上限 30s；视频时长上限 15s（到点自动停止）

## 页面结构
login → setup → index(首页倒计时) → create(语音/视频/文字) → timeline(时光轴) → detail(详情) → settings(设置)

## 导航与登录策略
- 启动页 = index（pages.json 中 `pages` 数组首项决定入口；审核合规：未登录可先浏览，点功能再弹窗登录）
- 未登录访问功能：调用 `requireLogin()`（utils/auth.js）→ 弹自定义登录弹窗（复用 utils/dialog 的 modal/app-dialog 体系，非 uni.showModal），确认→reLaunch 登录页；tab 页取消→switchTab 回首页，navigateTo 页取消→navigateBack
- 已无「一进 app 就强制跳登录」的硬 reLaunch；硬拦截仅保留在「已登录但未初始化生日→setup」

## 已确认事项
- 微信小程序名称：尽薪
- 微信小程序 AppID：wxda7e4b5544733790
- uniCloud 云厂商：支付宝云（目录 uniCloud-alipay）
- 注：支付宝云作后端跑微信小程序可行，云厂商与客户端平台解耦

## 关键实现要点（交接用）
- token 自签名无状态（common/token，HMAC-SHA256，含 openid+uid+exp）
- 微信登录用 code2Session，需填 wxAppSecret（common/config）
- 每日一条：uid_date 唯一索引 + 云函数查询双保险
- 时间锁：unlock_time 动态判断，列表不返回锁定内容；users 表 bypass_lock 开关可在设置页跳过（仅调试用）
- 倒计口径：北京时间(UTC+8)，100岁=setFullYear(+100)
- tabBar 为纯文字（无图标），符合简约要求
- 视频录制：`<camera>` 组件 + `uni.createCameraContext().startRecord/stopRecord`，15s 自动停（setInterval + setTimeout 兜底），需 scope.camera 授权
- 视频压缩：`uni.compressVideo({ quality:'low' })` 后再 `uniCloud.uploadFile`；音频靠录制参数压缩（sampleRate 16000 + encodeBitRate 48000 + 单声道 mp3）
- 消息类型枚举：text / audio / video（messages.schema.json + message-create 校验 + message-list 返回 video_file_id/video_duration）
- ⚠️ 样式坑：运行时 CSS 变量(--bg/--accent/--text 等)必须写在 App.vue 全局 `<style>` 的 `page` 上；uni.scss 只会被 `<style lang="scss">` 引入，普通 `<style>` 页面读不到，会导致背景全黑、按钮透明等"变量未定义"问题
- 状态：代码已全部写完（约30源码文件），待用户自建支付宝云服务空间+上传schema+部署云函数+填密钥
- 改名注意：文案中"余生还有 / 把这段余生 / 余生开始倒数"等语义用法被字面替换成"尽薪"，如不合适需用户手动回改（属品牌名双关，非 bug）
