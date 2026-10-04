<template>
  <view class="page" :class="skinClass">
    <scroll-view scroll-y class="scroll" :show-scrollbar="false">
      <view class="scroll-inner">
        <view class="head">
          <text class="title">预算</text>
          <text class="sub">{{ monthLabel(s.currentMonth) }} · 月度总预算</text>
        </view>

        <!-- 总预算 -->
        <Card>
          <view class="ring-wrap">
            <view class="ring" :style="{ background: ringBg }">
              <view class="ring-hole">
                <text class="ring-pct" :style="over ? 'color:var(--c-danger)' : ''">{{ pct }}%</text>
                <text class="ring-label">已使用</text>
              </view>
            </view>
            <view class="ring-info">
              <text class="ring-title">本月总预算</text>
              <text class="ring-amount">¥{{ fmtMoney(s.stats.expense) }} / ¥{{ fmtMoney(budgetTotal) }}</text>
              <text class="ring-status" :style="over ? 'color:var(--c-danger);font-weight:700' : ''">{{ statusText }}</text>
            </view>
          </view>
        </Card>

        <view class="add-btn" hover-class="add-btn-pressed" @click="openEdit">
          <text class="add-btn-text">＋ 设置本月预算</text>
        </view>
        <view v-if="budgetTotal > 0" class="add-btn add-btn-gap" hover-class="add-btn-pressed" @click="clearBudget">
          <text class="add-btn-text">✕ 清空本月预算</text>
        </view>
      </view>
    </scroll-view>

    <!-- 预算编辑弹层 -->
    <view v-if="editOpen" class="overlay">
      <view class="backdrop" @click="editOpen = false" />
      <view class="sheet">
        <view class="sheet-head">
          <view class="close-btn" hover-class="close-btn-pressed" @click="editOpen = false">
            <text class="close-icon">×</text>
          </view>
          <text class="sheet-title">设置月度总预算</text>
          <view class="nav-spacer" />
        </view>

        <text class="field-label">本月总预算 (元)</text>
        <input
          class="input"
          type="digit"
          placeholder="如：5000"
          placeholder-style="color:var(--c-ink3)"
          :value="amountStr"
          @input="amountStr = $event.detail.value"
        />
        <text class="field-tip">建议设置略高于近月支出，便于控制消费</text>

        <view class="save-btn" hover-class="btn-pressed" @click="saveBudget">
          <text class="save-btn-text">保存</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { skinClass } from "@/common/theme";
import { computed, ref } from "vue";
import Card from "@/components/Card.vue";
import { useBookkeeping } from "@/common/store";
import { fmtMoney, monthLabel } from "@/common/format";

const s = useBookkeeping();
const editOpen = ref(false);
const amountStr = ref("");

const budgetTotal = computed(() => s.totalBudget);
const over = computed(() => budgetTotal.value > 0 && s.stats.expense > budgetTotal.value);
const pct = computed(() =>
  budgetTotal.value > 0 ? Math.round((s.stats.expense / budgetTotal.value) * 100) : 0
);
const ringBg = computed(() => {
  const p = Math.min(Math.max(pct.value, 0), 100);
  return over.value
    ? `conic-gradient(var(--c-danger) 0%, var(--c-warn) ${p / 2}%, var(--c-danger) ${p}%, var(--c-line) ${p}% 100%)`
    : `conic-gradient(var(--c-b1) 0%, var(--c-b2) ${p / 2}%, var(--c-b3) ${p}%, var(--c-line) ${p}% 100%)`;
});

const statusText = computed(() => {
  if (budgetTotal.value === 0) return "还未设置预算，点击下方设置";
  if (over.value) return `已超支 ¥${fmtMoney(s.stats.expense - budgetTotal.value)}，建议控制消费`;
  return s.stats.expense / budgetTotal.value > 0.8 ? "预算即将用完，注意控制" : "预算充足，继续保持";
});

function openEdit() {
  amountStr.value = budgetTotal.value > 0 ? String(budgetTotal.value) : "";
  editOpen.value = true;
}

function saveBudget() {
  const n = parseFloat(amountStr.value);
  if (isNaN(n) || n < 0) {
    uni.showModal({ title: "提示", content: "请输入有效金额", showCancel: false });
    return;
  }
  s.setTotalBudget(n);
  editOpen.value = false;
}

function clearBudget() {
  uni.showModal({
    title: "清空预算",
    content: "确定清空本月总预算？",
    confirmText: "清空",
    confirmColor: "#FF5C7A",
    success: (res) => {
      if (res.confirm) s.setTotalBudget(0);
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
.ring-wrap {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 36rpx;
}
.ring {
  width: 240rpx;
  height: 240rpx;
  border-radius: 50%;
  background-color: var(--c-line);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.ring-hole {
  width: 196rpx;
  height: 196rpx;
  border-radius: 50%;
  background: var(--c-card);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.ring-pct {
  font-size: 40rpx;
  font-weight: 800;
  color: var(--c-ink);
}
.ring-label {
  font-size: 20rpx;
  color: var(--c-ink3);
  margin-top: 4rpx;
}
.ring-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.ring-title {
  font-size: 28rpx;
  font-weight: 700;
}
.ring-amount {
  font-size: 26rpx;
  color: var(--c-ink2);
  margin-top: 8rpx;
}
.ring-status {
  font-size: 24rpx;
  color: var(--c-ink2);
  margin-top: 8rpx;
  line-height: 36rpx;
}
.add-btn {
  border: 3rpx dashed var(--c-pill-line);
  border-radius: 28rpx;
  padding: 26rpx;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
}
.add-btn-pressed {
  background: var(--c-input);
}
.add-btn-gap {
  margin-top: 16rpx;
}
.add-btn-text {
  font-size: 26rpx;
  font-weight: 600;
  color: var(--c-ink2);
}
.overlay {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 999;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}
.backdrop {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: var(--c-backdrop);
}
.sheet {
  position: relative;
  background: var(--c-card);
  border-radius: 52rpx 52rpx 0 0;
  padding: 20rpx 40rpx 48rpx;
}
.sheet-head {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}
.sheet-title {
  flex: 1;
  text-align: center;
  font-size: 34rpx;
  font-weight: 700;
}
.close-btn {
  width: 76rpx;
  height: 76rpx;
  border-radius: 38rpx;
  background: var(--c-pill);
  display: flex;
  align-items: center;
  justify-content: center;
}
.close-btn-pressed {
  background: var(--c-key-press);
}
.close-icon {
  font-size: 52rpx;
  color: var(--c-ink2);
  line-height: 52rpx;
  margin-top: -4rpx;
}
.nav-spacer {
  width: 76rpx;
  height: 76rpx;
}
.field-label {
  font-size: 24rpx;
  color: var(--c-ink3);
  margin-bottom: 14rpx;
  font-weight: 600;
}
.field-tip {
  font-size: 22rpx;
  color: var(--c-ink3);
  margin-top: -16rpx;
  margin-bottom: 24rpx;
  display: block;
}
.input {
  border: 3rpx solid var(--c-input-line);
  border-radius: 26rpx;
  background: var(--c-input);
  padding: 24rpx;
  font-size: 28rpx;
  margin-bottom: 24rpx;
  color: var(--c-ink);
}
.save-btn {
  background: linear-gradient(135deg, var(--c-b1), var(--c-b2));
  border-radius: 30rpx;
  padding: 28rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 16rpx 40rpx var(--c-shadow-brand);
}
.btn-pressed {
  opacity: 0.9;
}
.save-btn-text {
  font-size: 30rpx;
  font-weight: 700;
  color: #ffffff;
}
</style>
