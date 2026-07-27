<script>
import { isLoggedIn, getUserInfo } from '@/utils/auth'

export default {
  onLaunch() {
    // 应用启动：仅做全局初始化，路由守卫在各页面 onLoad 中处理
    console.log('余生 · onLaunch')
  },
  onShow() {
    // 可选：刷新登录态
  },
  globalData: {}
}
</script>

<style>
/* 余生 · 全局主题（运行时 CSS 变量定义在 page 上，所有页面继承）
 * 注意：之前变量写在 uni.scss，但 uni.scss 只会被 <style lang="scss"> 自动引入，
 * 本项目页面全是普通 <style>，导致 --bg/--accent 等从未加载、按钮背景透明、文字发暗。
 * 现统一在 App.vue 全局定义，彻底修复。 */
page {
  /* —— 色彩（整体调亮一档：保持高级暗色质感，但不再「一片死黑」）—— */
  --bg: #17171F;
  --bg-2: #1F1F2B;
  --surface: #22222E;
  --surface-2: #2B2B3A;
  --text: #F5F5F8;
  --text-2: #B0B0BC;
  --text-3: #70707E;
  --accent: #E2B86A;
  --accent-2: #F0CE8C;
  --accent-soft: rgba(226, 184, 106, 0.16);
  --danger: #E88080;
  --border: rgba(255, 255, 255, 0.12);
  --radius: 16px;
  --radius-sm: 10px;

  /* —— 背景层次（环境光 + 渐变深度，整体提亮）—— */
  --bg-gradient:
    radial-gradient(70% 50% at 85% -5%, rgba(226, 184, 106, 0.18), transparent 55%),
    radial-gradient(60% 50% at 0% 100%, rgba(110, 122, 210, 0.13), transparent 60%),
    linear-gradient(180deg, #1C1C28 0%, #17171F 60%);

  background-color: var(--bg);
  background-image: var(--bg-gradient);
  color: var(--text);
  font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC", sans-serif;
  -webkit-font-smoothing: antialiased;
}

view, text, button {
  box-sizing: border-box;
}

button::after {
  border: none;
}
</style>
