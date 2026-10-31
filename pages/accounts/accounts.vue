<template>
  <view class="page" :class="skinClass">
    <scroll-view scroll-y class="scroll" :show-scrollbar="false">
      <view class="scroll-inner">
        <view class="head">
          <view class="head-main">
            <text class="title">账户</text>
            <text class="sub">资产与账户管理</text>
          </view>
          <view class="eye-btn" hover-class="pressed" @click="eyeHidden = !eyeHidden">
            <text class="eye-icon">{{ eyeHidden ? "隐" : "显" }}</text>
          </view>
        </view>

        <!-- 总资产 -->
        <view class="asset-card">
          <view class="a-label-row">
            <text class="a-label">总资产 (元)</text>
            <view class="a-chip">
              <text class="a-chip-text">净资产</text>
            </view>
          </view>
          <text class="a-amount">¥{{ eyeHidden ? "****" : fmtMoney(total) }}</text>
          <view class="a-row">
            <view class="a-item">
              <text class="a-item-label">账户数</text>
              <text class="a-item-val">{{ s.accounts.length }}</text>
            </view>
            <view class="a-item">
              <text class="a-item-label">负债</text>
              <text class="a-item-val a-item-val-red">¥0.00</text>
            </view>
            <view class="a-item">
              <text class="a-item-label">本月结余</text>
              <text class="a-item-val">¥{{ eyeHidden ? "****" : fmtMoney(s.stats.balance) }}</text>
            </view>
          </view>
        </view>

        <!-- 账户列表 -->
        <view
          v-for="a in s.accounts"
          :key="a.id"
          class="acct"
          hover-class="acct-pressed"
          @click="startEditAccount(a)"
        >
          <GradientIcon :icon-key="a.type" :size="88" :radius="28" />
          <view class="ac-main">
            <text class="ac-name">{{ a.name }}</text>
            <text class="ac-sub">余额 · 实时更新</text>
          </view>
          <text class="ac-amt">¥{{ eyeHidden ? "****" : fmtMoney(a.balance) }}</text>
        </view>

        <view class="add-btn" hover-class="add-btn-pressed" @click="startAddAccount">
          <text class="add-btn-text">＋ 添加账户</text>
        </view>
        <view class="add-btn add-btn-gap" hover-class="add-btn-pressed" @click="transferOpen = true">
          <text class="add-btn-text">⇄ 账户间转账</text>
        </view>
      </view>
    </scroll-view>

    <!-- 账户编辑弹层 -->
    <view v-if="editAccountOpen" class="overlay">
      <view class="backdrop" @click="editAccountOpen = false" />
      <view class="sheet">
        <view class="handle" />
        <text class="sheet-title">{{ editForm.id ? "编辑账户" : "添加账户" }}</text>

        <text class="field-label">账户名称</text>
        <input
          class="input"
          placeholder="如：招商银行卡"
          placeholder-style="color:var(--c-ink3)"
          :value="editForm.name"
          @input="editForm.name = $event.detail.value"
          :maxlength="10"
        />

        <text class="field-label">类型图标</text>
        <view class="type-grid">
          <view
            v-for="t in ACCT_TYPE_KEYS"
            :key="t.key"
            class="type-item"
            :class="{ 'type-item-sel': editForm.type === t.key }"
            @click="editForm.type = t.key"
          >
            <GradientIcon :icon-key="t.key" :size="68" :radius="22" />
            <text class="type-name" :class="{ 'type-name-sel': editForm.type === t.key }">{{ t.name }}</text>
          </view>
        </view>

        <text class="field-label">余额 (元)</text>
        <input
          class="input"
          type="digit"
          placeholder="0.00"
          placeholder-style="color:var(--c-ink3)"
          :value="editForm.balance"
          @input="editForm.balance = $event.detail.value"
        />

        <view class="save-btn" hover-class="btn-pressed" @click="saveAccount">
          <text class="save-btn-text">保存</text>
        </view>
        <view v-if="editForm.id" class="del-btn" hover-class="btn-pressed" @click="removeAccountForm">
          <text class="del-btn-text">删除该账户</text>
        </view>
      </view>
    </view>

    <!-- 转账弹层（共享组件） -->
    <TransferSheet :visible="transferOpen" @close="transferOpen = false" />
  </view>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import GradientIcon from "@/components/GradientIcon.vue";
import TransferSheet from "@/components/TransferSheet.vue";
import { useBookkeeping } from "@/common/store";
import { fmtMoney, round2 } from "@/common/format";
import { ACCOUNT_TYPE_COLORS, skinClass } from "@/common/theme";

const s = useBookkeeping();

const ACCT_TYPE_KEYS = [
  { key: "cash", name: "现金" },
  { key: "bank", name: "银行卡" },
  { key: "wechat", name: "微信" },
  { key: "alipay", name: "支付宝" },
  { key: "credit", name: "信用卡" },
];

const eyeHidden = ref(false);
const total = computed(() => s.accounts.reduce((sum, a) => sum + a.balance, 0));

/* ---------- 账户编辑 ---------- */
const editAccountOpen = ref(false);
const editForm = reactive({ id: null, name: "", type: "cash", balance: "" });

function startEditAccount(a) {
  editForm.id = a.id;
  editForm.name = a.name;
  editForm.type = a.type;
  editForm.balance = String(a.balance);
  editAccountOpen.value = true;
}

function startAddAccount() {
  editForm.id = null;
  editForm.name = "";
  editForm.type = "cash";
  editForm.balance = "";
  editAccountOpen.value = true;
}

function saveAccount() {
  if (!editForm.name.trim()) {
    uni.showModal({ title: "提示", content: "请输入账户名称", showCancel: false });
    return;
  }
  const bal = round2(parseFloat(editForm.balance) || 0);
  if (editForm.id) {
    // 编辑：保留原颜色（图标样式由类型决定，颜色仅作存档）
    const acc = s.accounts.find((a) => a.id === editForm.id);
    s.editAccount(editForm.id, editForm.name.trim(), editForm.type, acc ? acc.color : ACCOUNT_TYPE_COLORS[editForm.type], bal);
  } else {
    s.createAccount(editForm.name.trim(), editForm.type, ACCOUNT_TYPE_COLORS[editForm.type] || "#FF9F43", bal);
  }
  editAccountOpen.value = false;
}

function removeAccountForm() {
  if (!editForm.id) return;
  const ok = s.removeAccount(editForm.id);
  if (!ok) {
    uni.showModal({ title: "无法删除", content: "至少保留一个账户", showCancel: false });
    return;
  }
  editAccountOpen.value = false;
}

/* ---------- 转账（共享 TransferSheet 组件） ---------- */
const transferOpen = ref(false);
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
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx 0;
}
.head-main {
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
.eye-btn {
  width: 76rpx;
  height: 76rpx;
  border-radius: 38rpx;
  background: var(--c-card);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 16rpx var(--c-shadow-card);
}
.eye-icon {
  font-size: 26rpx;
  color: var(--c-primary);
  font-weight: 700;
}
.pressed {
  opacity: 0.8;
}
.asset-card {
  background: linear-gradient(140deg, var(--c-a1) 0%, var(--c-b1) 50%, var(--c-b2) 100%);
  border-radius: 44rpx;
  padding: 40rpx;
  margin-bottom: 32rpx;
  display: flex;
  flex-direction: column;
  box-shadow: 0 28rpx 60rpx var(--c-shadow-brand);
}
.a-label-row {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
}
.a-label {
  font-size: 24rpx;
  color: #ffffff;
  opacity: 0.7;
}
.a-chip {
  background: rgba(255, 255, 255, 0.15);
  border-radius: 99rpx;
  padding: 6rpx 20rpx;
}
.a-chip-text {
  font-size: 20rpx;
  color: #ffffff;
}
.a-amount {
  font-size: 60rpx;
  font-weight: 800;
  color: #ffffff;
  margin: 12rpx 0;
  letter-spacing: -1rpx;
}
.a-row {
  display: flex;
  flex-direction: row;
  gap: 48rpx;
  margin-top: 12rpx;
}
.a-item {
  display: flex;
  flex-direction: column;
}
.a-item-label {
  font-size: 22rpx;
  color: #ffffff;
  opacity: 0.75;
}
.a-item-val {
  font-size: 28rpx;
  font-weight: 700;
  color: #ffffff;
  margin-top: 4rpx;
}
.a-item-val-red {
  color: #fca5a5;
}
.acct {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 26rpx;
  background: var(--c-card);
  border-radius: 36rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 4rpx 16rpx var(--c-shadow-card);
}
.acct-pressed {
  transform: scale(0.98);
}
.ac-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.ac-name {
  font-size: 28rpx;
  font-weight: 600;
}
.ac-sub {
  font-size: 22rpx;
  color: var(--c-ink3);
  margin-top: 4rpx;
}
.ac-amt {
  font-size: 30rpx;
  font-weight: 700;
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
  max-height: 94%;
  overflow-y: auto;
}
.handle {
  width: 80rpx;
  height: 8rpx;
  border-radius: 8rpx;
  background: var(--c-input-line);
  align-self: center;
  margin-bottom: 24rpx;
}
.sheet-title {
  font-size: 32rpx;
  font-weight: 700;
  text-align: center;
  margin-bottom: 32rpx;
  display: block;
}
.field-label {
  font-size: 24rpx;
  color: var(--c-ink3);
  margin-bottom: 14rpx;
  font-weight: 600;
}
.input {
  border: 3rpx solid var(--c-input-line);
  border-radius: 26rpx;
  background: var(--c-input);
  padding: 24rpx;
  font-size: 28rpx;
  margin-bottom: 32rpx;
  color: var(--c-ink);
}
.type-grid {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  margin-bottom: 32rpx;
}
.type-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  padding: 18rpx 0;
  border-radius: 24rpx;
  border: 3rpx solid transparent;
  box-sizing: border-box;
}
.type-item-sel {
  background: var(--c-pill);
  border-color: var(--c-pill-line);
}
.type-name {
  font-size: 20rpx;
  color: var(--c-ink2);
}
.type-name-sel {
  color: var(--c-primary);
  font-weight: 700;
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
.del-btn {
  margin-top: 20rpx;
  background: var(--c-danger-bg);
  border-radius: 30rpx;
  padding: 26rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.del-btn-text {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--c-danger);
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
  align-items: center;
  justify-content: center;
  margin: 32rpx 0;
}
.amount {
  font-size: 68rpx;
  font-weight: 800;
}
.keypad {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 16rpx;
}
.key {
  width: 23%;
  height: 100rpx;
  border-radius: 28rpx;
  background: var(--c-bg);
  display: flex;
  align-items: center;
  justify-content: center;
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
  width: 23%;
  height: 216rpx;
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
