<script>
import { useBookkeeping } from "./common/store";
import { extractPayload, setPendingPayload } from "./common/qrshare";

export default {
  onLaunch() {
    useBookkeeping().init();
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
page {
  background-color: #FAF6FF;
  color: #241E3C;
  font-size: 28rpx;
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
  0%, 100% { box-shadow: 0 20rpx 48rpx rgba(124, 92, 252, 0.38); }
  50% { box-shadow: 0 22rpx 64rpx rgba(124, 92, 252, 0.6); }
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
