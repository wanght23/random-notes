<template>
  <view class="page" :class="skinClass">
    <view v-if="!s.ready" class="center">
      <text class="loading">正在加载本地账本…</text>
    </view>

    <scroll-view v-else scroll-y class="scroll" :show-scrollbar="false">
      <view class="scroll-inner">
        <!-- 头部 -->
        <view class="head">
          <view class="head-main">
            <text class="title">随手记</text>
            <text class="sub">{{ monthLabel(s.currentMonth) }} · 全家账本</text>
          </view>
          <view class="avatar" hover-class="pressed" @click="goProfile">
            <text class="avatar-icon" :style="{ color: s.profile.avatarColor }">{{ s.profile.avatarChar }}</text>
          </view>
        </view>

        <!-- 结余卡片 -->
        <view class="balance">
          <view class="balance-shine" />
          <text class="b-label">本月结余 (元)</text>
          <text class="b-amount">¥{{ fmtMoney(s.stats.balance) }}</text>
          <view class="b-row">
            <view class="b-item">
              <text class="b-item-label">本月收入</text>
              <text class="b-item-val">+¥{{ fmtMoney(s.stats.income) }}</text>
            </view>
            <view class="b-item">
              <text class="b-item-label">本月支出</text>
              <text class="b-item-val">-¥{{ fmtMoney(s.stats.expense) }}</text>
            </view>
            <view class="b-item">
              <text class="b-item-label">预算使用</text>
              <text class="b-item-val">{{ budgetPct }}%</text>
            </view>
          </view>
        </view>

        <!-- 快捷操作 -->
        <view class="quick">
          <view v-for="q in quicks" :key="q.label" class="q-item" hover-class="q-item-pressed" @click="q.onPress()">
            <view class="q-ico" :style="{ background: `linear-gradient(135deg, ${q.bg[0]}, ${q.bg[1]})` }">
              <text class="q-ico-char">{{ q.char }}</text>
            </view>
            <text class="q-label">{{ q.label }}</text>
          </view>
        </view>

        <!-- 预算进度 -->
        <Card class="budget-mini" @click="goBudget">
          <view class="bm-row">
            <text class="bm-label">{{ monthLabel(s.currentMonth) }}支出预算</text>
            <text class="bm-val">¥{{ fmtMoney(s.stats.expense) }} / ¥{{ fmtMoney(budgetTotal) }}</text>
          </view>
          <view class="bar">
            <view
              class="bar-fill"
              :style="{
                width: Math.min(budgetPct, 100) + '%',
                backgroundColor: budgetPct > 100 ? 'var(--c-danger)' : budgetPct > 80 ? 'var(--c-warn)' : 'var(--c-b1)',
              }"
            />
          </view>
        </Card>

        <!-- 最近账单 -->
        <view class="sec-title">
          <text class="sec-title-text">最近账单</text>
          <text class="sec-title-link" @click="goBills">查看全部</text>
        </view>

        <Card v-if="groups.length === 0">
          <text class="empty">本月还没有账单，点右下角 + 记一笔</text>
        </Card>

        <view v-for="g in groups" :key="g.date" class="entry-group">
          <view class="eg-date">
            <text class="eg-date-text">{{ formatDateCN(g.date) }}</text>
            <text class="eg-date-sum">{{ groupSum(g.rows) }}</text>
          </view>
          <view
            v-for="e in g.rows"
            :key="e.id"
            class="entry"
            hover-class="entry-active"
            @click="openEdit(e)"
          >
            <GradientIcon :icon-key="catOf(e.categoryId) ? catOf(e.categoryId).icon : 'other'" :size="76" :radius="24" />
            <view class="e-main">
              <view class="e-name-row">
                <text class="e-name">{{ e.note || (catOf(e.categoryId) ? catOf(e.categoryId).name : "") }}</text>
                <view v-if="famOf(e.familyId)" class="e-owner" :style="{ backgroundColor: famOf(e.familyId).color }">
                  <text class="e-owner-text">{{ famOf(e.familyId).name }}</text>
                </view>
              </view>
              <text class="e-sub">
                {{ catOf(e.categoryId) ? catOf(e.categoryId).name : "" }} · {{ accOf(e.accountId) ? accOf(e.accountId).name : "" }}
              </text>
            </view>
            <text class="e-amount" :class="e.type === 'expense' ? 'exp' : 'inc'">
              {{ e.type === "expense" ? "-" : "+" }}¥{{ fmtMoney(e.amount) }}
            </text>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 悬浮按钮 -->
    <view class="fab" hover-class="fab-pressed" @click="openAdd">
      <text class="fab-icon">＋</text>
    </view>

    <TransferSheet :visible="transferOpen" @close="transferOpen = false" />

    <AddEntrySheet :visible="sheetOpen" :editing="editing" @close="sheetOpen = false" />
  </view>
</template>

<script setup>
import { skinClass } from "@/common/theme";
import { computed, ref } from "vue";
import Card from "@/components/Card.vue";
import GradientIcon from "@/components/GradientIcon.vue";
import AddEntrySheet from "@/components/AddEntrySheet.vue";
import TransferSheet from "@/components/TransferSheet.vue";
import { useBookkeeping } from "@/common/store";
import { fmtMoney, formatDateCN, monthLabel } from "@/common/format";

const s = useBookkeeping();
const sheetOpen = ref(false);
const editing = ref(null);
const transferOpen = ref(false);

// 打开"记一笔"（新增模式）
function openAdd() {
  editing.value = null;
  sheetOpen.value = true;
}
// 单击账单行 → 编辑
function openEdit(entry) {
  editing.value = entry;
  sheetOpen.value = true;
}

function goBudget() {
  uni.switchTab({ url: "/pages/budget/budget" });
}
function goBills() {
  uni.navigateTo({ url: "/pages/bills/bills" });
}
function goProfile() {
  uni.navigateTo({ url: "/pages/profile/profile" });
}

const quicks = [
  { char: "＋", label: "记一笔", bg: ["var(--c-b1)", "var(--c-b2)"], onPress: openAdd },
  { char: "⇄", label: "转账", bg: ["#5B8DEF", "#3EC5FF"], onPress: () => (transferOpen.value = true) },
  { char: "日", label: "日历", bg: ["#FFB347", "#FF7E5F"], onPress: () => uni.navigateTo({ url: "/pages/calendar/calendar" }) },
  { char: "单", label: "账单", bg: ["#A78BFA", "#7C5CF0"], onPress: () => uni.navigateTo({ url: "/pages/bills/bills" }) },
];

const budgetTotal = computed(() => s.totalBudget);
const budgetPct = computed(() =>
  budgetTotal.value > 0 ? Math.round((s.stats.expense / budgetTotal.value) * 100) : 0
);

// 按日期倒序分组的账单列表（最近的在最上面）
const groups = computed(() => {
  const list = [...s.monthEntries].sort((a, b) =>
    a.entryDate === b.entryDate ? b.id - a.id : a.entryDate < b.entryDate ? 1 : -1
  );
  const g = [];
  for (const e of list) {
    const last = g[g.length - 1];
    if (last && last.date === e.entryDate) last.rows.push(e);
    else g.push({ date: e.entryDate, rows: [e] });
  }
  return g;
});

function groupSum(rows) {
  const sum = rows.reduce((acc, e) => acc + (e.type === "expense" ? -e.amount : e.amount), 0);
  return `${sum >= 0 ? "+" : "-"}¥${fmtMoney(Math.abs(sum))}`;
}

function catOf(id) {
  return s.categories.find((c) => c.id === id);
}
function accOf(id) {
  return s.accounts.find((a) => a.id === id);
}
function famOf(id) {
  return s.families.find((f) => f.id === id);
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
.center {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--c-bg);
}
.loading {
  color: var(--c-ink3);
  font-size: 28rpx;
}
.scroll {
  flex: 1;
  min-height: 0;
}
.scroll-inner {
  padding: 36rpx 36rpx 220rpx;
}
.head {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 0;
}
.head-main {
  display: flex;
  flex-direction: column;
}
.title {
  font-size: 44rpx;
  font-weight: 800;
  letter-spacing: -0.6rpx;
}
.sub {
  font-size: 24rpx;
  color: var(--c-ink3);
  margin-top: 4rpx;
}
.avatar {
  width: 76rpx;
  height: 76rpx;
  border-radius: 38rpx;
  background: var(--c-card);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 16rpx var(--c-shadow-card);
}
.avatar-icon {
  font-size: 28rpx;
  color: var(--c-primary);
  font-weight: 700;
}
.pressed {
  opacity: 0.8;
}
.balance {
  position: relative;
  overflow: hidden;
  background: linear-gradient(140deg, var(--c-b1) 0%, var(--c-b2) 45%, var(--c-b3) 100%);
  border-radius: 44rpx;
  padding: 44rpx 40rpx;
  margin-bottom: 32rpx;
  display: flex;
  flex-direction: column;
  box-shadow: 0 30rpx 64rpx var(--c-shadow-brand);
  animation: fade-up 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
}
/* 右上柔光斑 */
.balance::before {
  content: "";
  position: absolute;
  width: 340rpx;
  height: 340rpx;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.16) 0%, transparent 68%);
  top: -130rpx;
  right: -70rpx;
}
/* 左下绿色光斑 */
.balance::after {
  content: "";
  position: absolute;
  width: 300rpx;
  height: 300rpx;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(52, 211, 153, 0.35) 0%, transparent 70%);
  bottom: -120rpx;
  left: -70rpx;
}
/* 顶部高光线 */
.balance-shine {
  position: absolute;
  left: 44rpx;
  right: 44rpx;
  top: 0;
  height: 2rpx;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent);
}
.b-label {
  font-size: 24rpx;
  opacity: 0.85;
  color: #ffffff;
}
.b-amount {
  font-size: 72rpx;
  font-weight: 800;
  color: #ffffff;
  margin: 12rpx 0;
  letter-spacing: -1rpx;
  text-shadow: 0 6rpx 24rpx rgba(0, 0, 0, 0.22);
  position: relative;
  z-index: 1;
}
.b-label {
  position: relative;
  z-index: 1;
}
.b-row {
  display: flex;
  flex-direction: row;
  gap: 56rpx;
  margin-top: 8rpx;
  position: relative;
  z-index: 1;
}
.b-item {
  display: flex;
  flex-direction: column;
}
.b-item-label {
  font-size: 22rpx;
  opacity: 0.85;
  color: #ffffff;
}
.b-item-val {
  font-size: 28rpx;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.85);
  margin-top: 4rpx;
}
.quick {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  margin-bottom: 32rpx;
}
.q-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14rpx;
  padding: 24rpx 0;
  background: var(--c-card);
  border-radius: 32rpx;
  box-shadow: 0 4rpx 16rpx var(--c-shadow-card);
  animation: pop-in 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.q-item:nth-child(1) { animation-delay: 0.06s; }
.q-item:nth-child(2) { animation-delay: 0.12s; }
.q-item:nth-child(3) { animation-delay: 0.18s; }
.q-item:nth-child(4) { animation-delay: 0.24s; }
.q-item-pressed {
  transform: scale(0.94);
}
.q-ico {
  width: 76rpx;
  height: 76rpx;
  border-radius: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.q-ico-char {
  color: #ffffff;
  font-size: 30rpx;
  font-weight: 700;
}
.q-label {
  font-size: 22rpx;
  color: var(--c-ink2);
}
.budget-mini {
  padding-top: 28rpx;
  padding-bottom: 28rpx;
  animation: fade-up 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.1s both;
}
.bm-row {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 16rpx;
}
.bm-label {
  font-size: 24rpx;
  color: var(--c-ink2);
}
.bm-val {
  font-size: 26rpx;
  font-weight: 700;
  color: var(--c-ink);
}
.bar {
  height: 16rpx;
  border-radius: 99rpx;
  background: var(--c-line);
  overflow: hidden;
}
.bar-fill {
  height: 100%;
  border-radius: 99rpx;
}
.sec-title {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  margin: 20rpx 0;
}
.sec-title-text {
  font-size: 30rpx;
  font-weight: 700;
}
.sec-title-link {
  font-size: 24rpx;
  color: var(--c-primary);
  font-weight: 600;
}
.empty {
  font-size: 26rpx;
  color: var(--c-ink3);
  text-align: center;
  padding: 16rpx 0;
  display: block;
}
.entry-group {
  margin-bottom: 24rpx;
  animation: fade-up 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.16s both;
}
.eg-date {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  padding: 12rpx 8rpx;
}
.eg-date-text {
  font-size: 24rpx;
  color: var(--c-ink3);
  font-weight: 600;
}
.eg-date-sum {
  font-size: 24rpx;
  color: var(--c-ink3);
}
.entry {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 24rpx;
  padding: 20rpx 12rpx;
  border-radius: 28rpx;
}
.entry-active {
  background: var(--c-input);
}
.e-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.e-name-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12rpx;
}
.e-name {
  font-size: 28rpx;
  font-weight: 600;
  flex-shrink: 1;
}
.e-owner {
  border-radius: 99rpx;
  padding: 2rpx 14rpx;
}
.e-owner-text {
  font-size: 20rpx;
  font-weight: 600;
  color: #ffffff;
}
.e-sub {
  font-size: 22rpx;
  color: var(--c-ink3);
  margin-top: 4rpx;
}
.e-amount {
  font-size: 30rpx;
  font-weight: 700;
}
.exp {
  color: var(--c-ink);
}
.inc {
  color: var(--c-income);
}
.fab {
  position: absolute;
  right: 40rpx;
  bottom: 48rpx;
  width: 112rpx;
  height: 112rpx;
  border-radius: 56rpx;
  background: linear-gradient(145deg, var(--c-fab1), var(--c-fab2));
  display: flex;
  align-items: center;
  justify-content: center;
  animation: breathe 2.4s ease-in-out infinite;
}
.fab-pressed {
  transform: scale(0.9);
}
.fab-icon {
  color: #ffffff;
  font-size: 52rpx;
  font-weight: 600;
  line-height: 52rpx;
}
</style>
