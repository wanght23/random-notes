<template>
  <view class="page" :class="skinClass">
    <NavBar title="云同步" />
    <scroll-view scroll-y class="scroll" :show-scrollbar="false">
      <view class="scroll-inner">
        <!-- 同步状态 -->
        <Card>
          <view class="st-row">
            <text class="st-label">当前适配器</text>
            <view class="st-chip">
              <text class="st-chip-text">{{ adapter ? adapter.label : "未注册" }}</text>
            </view>
          </view>
          <view class="st-row">
            <text class="st-label">最近同步</text>
            <text class="st-value">{{ lastSyncText }}</text>
          </view>
          <view class="sync-btn" hover-class="btn-pressed" @click="doSync">
            <text class="sync-btn-text">立即同步</text>
          </view>
          <text class="st-tip">同步动作：拉取云端 → 合并（账单去重）→ 推送全量。当前为"本机快照"示例适配器，接入真实云端只需注册新适配器。</text>
        </Card>

        <!-- 数据包导出/导入（跨设备合并） -->
        <Card>
          <view class="chart-title">
            <text class="chart-title-text">数据包（跨设备合并）</text>
            <text class="chart-title-sub">JSON 全量数据</text>
          </view>
          <view class="mini-btn" hover-class="btn-pressed" @click="exportBlob">
            <text class="mini-btn-text">导出数据包到剪贴板</text>
          </view>
          <view class="mini-btn mini-btn-gap" hover-class="btn-pressed" @click="importBlob">
            <text class="mini-btn-text">从剪贴板导入合并</text>
          </view>
          <text class="st-tip">把导出的文本通过微信/QQ 发到另一台设备，粘贴导入即可完成多设备合并；与 CSV 导入不同，数据包包含全部月份与全部设置。</text>
        </Card>

        <!-- 接入真实云端的说明 -->
        <Card>
          <view class="chart-title">
            <text class="chart-title-text">接入真实云端</text>
            <text class="chart-title-sub">开发者</text>
          </view>
          <text class="doc-text">在 common/sync.js 里实现适配器 { label, pull(), push(blob) }，并调用 registerSyncAdapter(adapter) 注册即可，页面无需改动。</text>
        </Card>
      </view>
    </scroll-view>
  </view>
</template>

<script setup>
import { skinClass } from "@/common/theme";
import { computed } from "vue";
import Card from "@/components/Card.vue";
import NavBar from "@/components/NavBar.vue";
import { useBookkeeping } from "@/common/store";
import { getAdapter, syncNow, isValidBlob } from "@/common/sync";

const s = useBookkeeping();

const adapter = getAdapter();

const lastSyncText = computed(() => {
  if (!s.lastSyncAt) return "从未同步";
  const d = new Date(s.lastSyncAt);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
});

function doSync() {
  const r = syncNow();
  if (r.ok) {
    uni.showModal({
      title: "同步完成",
      content: r.hadRemote ? `合并云端 ${r.addedEntries} 笔新账单` : "云端无快照，已首次上传",
      showCancel: false,
    });
  } else {
    uni.showModal({ title: "同步失败", content: r.message || "未知错误", showCancel: false });
  }
}

function exportBlob() {
  const json = JSON.stringify(s.serialize());
  uni.setClipboardData({
    data: json,
    success: () => uni.showToast({ title: "数据包已复制", icon: "none" }),
  });
}

function importBlob() {
  uni.showModal({
    title: "粘贴数据包",
    editable: true,
    placeholderText: "粘贴「导出数据包」生成的 JSON 文本",
    success: (res) => {
      if (!res.confirm || !res.content) return;
      try {
        const blob = JSON.parse(res.content.trim());
        if (!isValidBlob(blob)) {
          uni.showModal({ title: "导入失败", content: "不是有效的随手记数据包", showCancel: false });
          return;
        }
        const r = s.mergeRemote(blob);
        uni.showModal({
          title: "导入完成",
          content: `合并 ${r.addedEntries} 笔账单（分类/账户/成员自动并集）`,
          showCancel: false,
        });
      } catch (e) {
        uni.showModal({ title: "导入失败", content: "JSON 解析失败，请确认粘贴完整文本", showCancel: false });
      }
    },
  });
}
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--c-bg);
  padding-top: var(--status-bar-height);
}
.scroll {
  flex: 1;
  min-height: 0;
}
.scroll-inner {
  padding: 36rpx 36rpx 60rpx;
}
.head {
  padding: 24rpx 0;
  display: flex;
  flex-direction: column;
}
.title {
  font-size: 44rpx;
  font-weight: 800;
}
.sub {
  font-size: 24rpx;
  color: var(--c-ink3);
  margin-top: 4rpx;
}
.st-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
}
.st-label {
  font-size: 26rpx;
  color: var(--c-ink2);
}
.st-chip {
  background: var(--c-pill);
  border: 2rpx solid var(--c-pill-line);
  border-radius: 99rpx;
  padding: 6rpx 20rpx;
}
.st-chip-text {
  font-size: 22rpx;
  color: var(--c-primary);
  font-weight: 600;
}
.st-value {
  font-size: 26rpx;
  font-weight: 600;
}
.st-tip {
  font-size: 22rpx;
  color: var(--c-ink3);
  line-height: 34rpx;
  margin-top: 16rpx;
  display: block;
}
.sync-btn {
  background: linear-gradient(135deg, var(--c-b1), var(--c-b2));
  border-radius: 30rpx;
  padding: 26rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 12rpx 0 8rpx;
  box-shadow: 0 16rpx 40rpx var(--c-shadow-brand);
}
.sync-btn-text {
  font-size: 30rpx;
  font-weight: 700;
  color: #ffffff;
}
.chart-title {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
}
.chart-title-text {
  font-size: 26rpx;
  font-weight: 700;
}
.chart-title-sub {
  font-size: 22rpx;
  color: var(--c-ink3);
}
.mini-btn {
  border: 3rpx solid var(--c-pill-line);
  background: var(--c-pill);
  border-radius: 26rpx;
  padding: 22rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.mini-btn-gap {
  margin-top: 16rpx;
}
.mini-btn-text {
  font-size: 26rpx;
  font-weight: 600;
  color: var(--c-primary);
}
.doc-text {
  font-size: 24rpx;
  color: var(--c-ink2);
  line-height: 38rpx;
  display: block;
}
.btn-pressed {
  opacity: 0.9;
}
</style>
