<template>
  <view v-if="visible" class="overlay">
    <view class="backdrop" @click="emit('close')" />
    <view class="sheet">
      <view class="sheet-head">
        <view class="close-btn" hover-class="close-btn-pressed" @click="emit('close')">
          <text class="close-icon">×</text>
        </view>
        <text class="sheet-title">账户转账</text>
        <view class="nav-spacer" />
      </view>

      <view class="meta-row" @click="fromIdx = (fromIdx + 1) % Math.max(s.accounts.length, 1)">
        <text class="meta-label">转出</text>
        <view class="meta-val-row">
          <GradientIcon v-if="fromAcc" :icon-key="fromAcc.type" :size="44" :radius="14" />
          <text class="meta-value">{{ fromAcc ? fromAcc.name : "" }}</text>
        </view>
        <text class="chevron">›</text>
      </view>
      <view class="meta-row" @click="toIdx = (toIdx + 1) % Math.max(s.accounts.length, 1)">
        <text class="meta-label">转入</text>
        <view class="meta-val-row">
          <GradientIcon v-if="toAcc" :icon-key="toAcc.type" :size="44" :radius="14" />
          <text class="meta-value">{{ toAcc ? toAcc.name : "" }}</text>
        </view>
        <text class="chevron">›</text>
      </view>

      <view class="amount-box">
        <text class="amount">¥{{ amountShow }}</text>
        <text v-if="pending !== null" class="amount-formula">{{ formulaText }}</text>
      </view>

      <view class="keypad">
        <view class="keypad-left">
          <view class="key" hover-class="key-pressed" @click="pressKey('7')"><text class="key-text">7</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('8')"><text class="key-text">8</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('9')"><text class="key-text">9</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('4')"><text class="key-text">4</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('5')"><text class="key-text">5</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('6')"><text class="key-text">6</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('1')"><text class="key-text">1</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('2')"><text class="key-text">2</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('3')"><text class="key-text">3</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('.')"><text class="key-text">.</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('0')"><text class="key-text">0</text></view>
          <view class="key" hover-class="key-pressed" @click="backspace"><text class="key-text">⌫</text></view>
        </view>
        <view class="keypad-right">
          <view class="key right-key" hover-class="key-pressed" @click="applyOp('-')"><text class="key-text-op">−</text></view>
          <view class="key right-key" hover-class="key-pressed" @click="applyOp('+')"><text class="key-text-op">＋</text></view>
          <view class="key save-key" :style="{ opacity: amount > 0 ? 1 : 0.35 }" @click="doTransfer">
            <text class="save-text">确定</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
// 账户间转账弹层（首页与账户页共用）
import { computed, ref, watch } from "vue";
import GradientIcon from "./GradientIcon.vue";
import { useBookkeeping } from "@/common/store";

const props = defineProps({
  visible: { type: Boolean, default: false },
});
const emit = defineEmits(["close"]);

const s = useBookkeeping();

const fromIdx = ref(0);
const toIdx = ref(1);
const amountStr = ref("");
const pending = ref(null);
const op = ref(null);

const fromAcc = computed(() => s.accounts[fromIdx.value]);
const toAcc = computed(() => s.accounts[toIdx.value]);
const amount = computed(() => {
  const cur = parseFloat(amountStr.value || "0") || 0;
  const raw = pending.value === null ? cur : op.value === "-" ? pending.value - cur : pending.value + cur;
  return Math.round(raw * 100) / 100; // 消除浮点误差
});
const amountShow = computed(() => {
  if (pending.value === null) return amountStr.value === "" ? "0.00" : amountStr.value;
  const v = amount.value;
  return v % 1 === 0 ? String(v) : String(Math.round(v * 100) / 100);
});
const formulaText = computed(() =>
  pending.value === null ? "" : `${pending.value} ${op.value} ${amountStr.value}`
);

// 打开时重置
watch(
  () => props.visible,
  (v) => {
    if (!v) return;
    fromIdx.value = 0;
    toIdx.value = Math.min(1, s.accounts.length - 1);
    amountStr.value = "";
    pending.value = null;
    op.value = null;
  }
);

function pressKey(k) {
  if (k === ".") {
    if (amountStr.value.includes(".")) return;
    amountStr.value = amountStr.value === "" ? "0." : amountStr.value + ".";
    return;
  }
  if (amountStr.value.includes(".") && amountStr.value.split(".")[1].length >= 2) return;
  amountStr.value = amountStr.value === "0" && k !== "." ? k : amountStr.value + k;
}

// ⌫：输入区为空时清空整个累加（撤销误按的 ＋/−）
function backspace() {
  if (amountStr.value !== "") {
    amountStr.value = amountStr.value.slice(0, -1);
    return;
  }
  if (pending.value !== null) {
    pending.value = null;
    op.value = null;
  }
}

// ＋/− 作为运算符：暂存当前金额，再输入下一个数即累加/相减
function applyOp(o) {
  const cur = parseFloat(amountStr.value || "0") || 0;
  if (pending.value === null) {
    pending.value = cur;
  } else if (amountStr.value !== "") {
    pending.value = op.value === "-" ? pending.value - cur : pending.value + cur;
  }
  op.value = o;
  amountStr.value = "";
}

function doTransfer() {
  if (!(amount.value > 0) || !fromAcc.value || !toAcc.value) return;
  if (fromAcc.value.id === toAcc.value.id) {
    uni.showModal({ title: "提示", content: "转出与转入账户不能相同", showCancel: false });
    return;
  }
  s.transfer(fromAcc.value.id, toAcc.value.id, amount.value);
  emit("close");
}
</script>

<style scoped>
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
  animation: fade-in 0.25s ease both;
}
.sheet {
  position: relative;
  background: var(--c-card);
  border-radius: 52rpx 52rpx 0 0;
  padding: 20rpx 40rpx 48rpx;
  animation: sheet-up 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.sheet-head {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 32rpx;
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
.meta-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 20rpx;
  background: var(--c-input);
  border-radius: 26rpx;
  padding: 24rpx 28rpx;
  margin-bottom: 16rpx;
}
.meta-label {
  font-size: 26rpx;
  color: var(--c-ink3);
  width: 104rpx;
}
.meta-val-row {
  flex: 1;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
}
.meta-value {
  font-size: 26rpx;
  font-weight: 600;
}
.chevron {
  font-size: 28rpx;
  color: var(--c-ink3);
}
.amount-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin: 32rpx 0;
}
.amount-formula {
  font-size: 22rpx;
  color: var(--c-ink3);
  margin-top: 4rpx;
}
.amount {
  font-size: 68rpx;
  font-weight: 800;
}
.keypad {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
}
.keypad-left {
  flex: 3;
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}
.keypad-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}
.key {
  height: 100rpx;
  border-radius: 28rpx;
  background: var(--c-bg);
  display: flex;
  align-items: center;
  justify-content: center;
}
.keypad-left .key {
  width: calc((100% - 32rpx) / 3);
}
.keypad-right .key {
  width: 100%;
}
.key-text-op {
  font-size: 36rpx;
  color: var(--c-ink);
  font-weight: 600;
}
.key-pressed {
  background: var(--c-key-press);
}
.key-text {
  font-size: 40rpx;
  font-weight: 600;
  color: var(--c-ink);
}
.save-key {
  width: 100%;
  flex: 1;
  min-height: 200rpx;
  border-radius: 28rpx;
  background: linear-gradient(135deg, var(--c-b1), var(--c-b2));
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 16rpx 40rpx var(--c-shadow-brand);
}
.save-text {
  font-size: 30rpx;
  font-weight: 700;
  color: #ffffff;
}
</style>
