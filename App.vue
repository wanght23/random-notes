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
  background-color: #f4f6f8;
  color: #1a1d1f;
  font-size: 28rpx;
}
</style>
