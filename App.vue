<script>
import { useBookkeeping } from "./common/store";
import { extractPayload, setPendingPayload } from "./common/qrshare";
import { applySkin, getSkinKey, reapplyPlatformSkin } from "./common/theme";

export default {
  onLaunch() {
    useBookkeeping().init();
    // 应用上次选择的皮肤（同步读存储，首帧即正确）
    applySkin(getSkinKey());
    // 冷启动时 tabBar 可能晚于皮肤应用渲染，稍后再对齐一次
    setTimeout(reapplyPlatformSkin, 900);
    // #ifdef APP-PLUS
    // 安卓 App 直达码（suishouji://import?d=...）：冷启动
    setTimeout(handleSchemeLaunch, 600);
    // 应用已在运行时被再次唤起
    plus.globalEvent.addEventListener("newintent", () => setTimeout(handleSchemeLaunch, 600));
    // #endif
  },
  onShow() {
    // #ifdef APP-PLUS
    // 部分机型 newintent 不触发，回到前台时补一次检查（内部有去重）
    handleSchemeLaunch();
    // 安卓 WebView 可能被系统回收重建，回前台重新对齐 tabBar 皮肤
    setTimeout(reapplyPlatformSkin, 100);
    // #endif
  },
};

// #ifdef APP-PLUS
let lastSchemeRaw = "";
function handleSchemeLaunch() {
  try {
    if (!plus.runtime || plus.runtime.launcher !== "scheme") return;
    const raw = plus.runtime.arguments || "";
    if (!raw || raw === lastSchemeRaw) return; // 去重：同一码不重复弹
    lastSchemeRaw = raw;
    const payload = extractPayload(raw);
    if (!payload) return;
    setPendingPayload(payload);
    uni.switchTab({ url: "/pages/mine/mine" });
  } catch (e) {
    // 忽略：API 不可用等异常不影响启动
  }
}
// #endif
</script>

<style>
/* ================= 皮肤变量 =================
   默认值 = 多巴胺（同时兼任兜底）；各皮肤用 body.skin-x / .skin-x 覆盖。
   页面根节点绑定 skinClass（.skin-x），变量沿 DOM 继承到全部子元素。 */
page,
body {
  --c-bg: #FAF6FF;
  --c-card: #FFFFFF;
  --c-ink: #241E3C;
  --c-ink2: #8A84A3;
  --c-ink3: #B3ABC9;
  --c-line: #EEE9F7;
  --c-primary: #7C5CFC;
  --c-primary-dk: #6A48F0;
  --c-b1: #8A63FF;
  --c-b2: #C86DFF;
  --c-b3: #FF8FB2;
  --c-fab1: #9B7BFF;
  --c-fab2: #7C5CFC;
  --c-a1: #5B3FD4;
  --c-a2: #8A63FF;
  --c-a3: #C86DFF;
  --c-pill: #F1EBFF;
  --c-pill-line: #D9CBFF;
  --c-key-press: #EAE3FA;
  --c-input: #F7F4FF;
  --c-input-line: #E8E2F4;
  --c-income: #FF8A3D;
  --c-danger: #FF5C7A;
  --c-danger-bg: #FFE9EF;
  --c-warn: #FF9F43;
  --c-brand-deep: #5B3FD4;
  --c-backdrop: rgba(36, 30, 60, 0.45);
  --c-shadow-card: rgba(124, 92, 252, 0.06);
  --c-shadow-brand: rgba(124, 92, 252, 0.35);
  --c-qr-bg: #FFFFFF;
}

/* 暗夜黑 */
body.skin-dark,
body.skin-dark uni-page-body,
.skin-dark {
  --c-bg: #12101C;
  --c-card: #1F1C2E;
  --c-ink: #F2EEFF;
  --c-ink2: #A79FBF;
  --c-ink3: #6E668B;
  --c-line: #2C2840;
  --c-primary: #9B7BFF;
  --c-primary-dk: #8A66F5;
  --c-b1: #7B5CFF;
  --c-b2: #B15CFF;
  --c-b3: #FF7FA8;
  --c-fab1: #8A66FF;
  --c-fab2: #6E4BF0;
  --c-a1: #3D2A9E;
  --c-a2: #6E4BF0;
  --c-a3: #A64BD6;
  --c-pill: #2A2440;
  --c-pill-line: #3D3560;
  --c-key-press: #33304A;
  --c-input: #262038;
  --c-input-line: #33304A;
  --c-income: #FFA05C;
  --c-danger: #FF6B86;
  --c-danger-bg: #3A1F2B;
  --c-warn: #FFB067;
  --c-brand-deep: #C9B6FF;
  --c-backdrop: rgba(0, 0, 0, 0.65);
  --c-shadow-card: rgba(0, 0, 0, 0.4);
  --c-shadow-brand: rgba(80, 50, 200, 0.5);
}

/* 清新绿 */
body.skin-fresh,
body.skin-fresh uni-page-body,
.skin-fresh {
  --c-bg: #F1F7F4;
  --c-card: #FFFFFF;
  --c-ink: #14302A;
  --c-ink2: #6E8F84;
  --c-ink3: #A6BAB1;
  --c-line: #E2EFE8;
  --c-primary: #12B981;
  --c-primary-dk: #0EA371;
  --c-b1: #0D9E6D;
  --c-b2: #12B981;
  --c-b3: #4ED0A0;
  --c-fab1: #22C98C;
  --c-fab2: #12B981;
  --c-a1: #064E38;
  --c-a2: #0D9E6D;
  --c-a3: #22C98C;
  --c-pill: #E1F5EC;
  --c-pill-line: #B9E6D5;
  --c-key-press: #D8EDE3;
  --c-input: #F0F8F4;
  --c-input-line: #DCEBE3;
  --c-income: #FF8A3D;
  --c-danger: #FF5C7A;
  --c-danger-bg: #FFE9EF;
  --c-warn: #FF9F43;
  --c-brand-deep: #0B7A58;
  --c-backdrop: rgba(10, 40, 30, 0.45);
  --c-shadow-card: rgba(18, 185, 129, 0.08);
  --c-shadow-brand: rgba(18, 185, 129, 0.35);
}

/* 樱花粉 */
body.skin-sakura,
body.skin-sakura uni-page-body,
.skin-sakura {
  --c-bg: #FFF5F9;
  --c-card: #FFFFFF;
  --c-ink: #3A1F2E;
  --c-ink2: #9A7F8D;
  --c-ink3: #C9AEBE;
  --c-line: #FBE4EE;
  --c-primary: #FF6FB5;
  --c-primary-dk: #F0559F;
  --c-b1: #FF9BC8;
  --c-b2: #FF6FB5;
  --c-b3: #FFB37A;
  --c-fab1: #FF8FC0;
  --c-fab2: #FF6FB5;
  --c-a1: #C4417E;
  --c-a2: #FF6FB5;
  --c-a3: #FF9BC8;
  --c-pill: #FFE7F2;
  --c-pill-line: #FFCBE2;
  --c-key-press: #FBD9E8;
  --c-input: #FFF0F6;
  --c-input-line: #F8DEE9;
  --c-income: #FF8A3D;
  --c-danger: #FF5C7A;
  --c-danger-bg: #FFE9EF;
  --c-warn: #FF9F43;
  --c-brand-deep: #C4417E;
  --c-backdrop: rgba(58, 31, 46, 0.45);
  --c-shadow-card: rgba(255, 111, 181, 0.1);
  --c-shadow-brand: rgba(255, 111, 181, 0.35);
}

page {
  background-color: var(--c-bg);
  color: var(--c-ink);
  font-size: 28rpx;
}

body {
  background-color: var(--c-bg);
}

/* 页面根视图兜底：H5 下 page(uni-page-body) 自带默认变量会挡住外层皮肤变量，
   这里让根视图显式取当前皮肤的文字色/底色，保证继承链正确 */
.page {
  color: var(--c-ink);
  background-color: var(--c-bg);
}

/* ===== 全局动效（炫酷版） ===== */
@keyframes fade-up {
  from { opacity: 0; transform: translateY(28rpx); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes pop-in {
  0% { opacity: 0; transform: scale(0.9); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes grow-up {
  from { transform: scaleY(0); }
  to { transform: scaleY(1); }
}
@keyframes spin-in {
  from { opacity: 0; transform: rotate(-140deg) scale(0.75); }
  to { opacity: 1; transform: rotate(0deg) scale(1); }
}
@keyframes breathe {
  0%, 100% { box-shadow: 0 20rpx 48rpx var(--c-shadow-brand); }
  50% { box-shadow: 0 22rpx 64rpx var(--c-shadow-brand); }
}
@keyframes sheet-up {
  from { transform: translateY(45%); }
  to { transform: translateY(0); }
}
@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
</style>
