<template>
  <view class="page" :class="skinClass">
    <NavBar title="账单" />
    <!-- 月份切换 + 类型筛选 -->
    <view class="toolbar">
      <view class="month-row">
        <text class="month-arrow" @click="shiftMonth(-1)">‹</text>
        <picker mode="date" fields="month" :value="month" @change="onMonthPick">
          <text class="month-text">{{ monthLabel(month) }} {{ year }}</text>
        </picker>
        <text class="month-arrow" @click="shiftMonth(1)">›</text>
      </view>
      <view class="type-tabs">
        <view
          v-for="t in TYPE_TABS"
          :key="t.key"
          class="type-tab"
          :class="{ 'type-tab-sel': filterType === t.key }"
          @click="filterType = t.key"
        >
          <text class="type-tab-text" :class="{ 'type-tab-text-sel': filterType === t.key }">{{ t.name }}</text>
        </view>
      </view>
    </view>

    <scroll-view scroll-y class="scroll" :show-scrollbar="false">
      <view class="scroll-inner">
        <!-- 月合计 -->
        <Card>
          <view class="sum-row">
            <view class="sum-item">
              <text class="sum-label">支出</text>
              <text class="sum-val">¥{{ fmtMoney(monthTotals.expense) }}</text>
            </view>
            <view class="sum-item">
              <text class="sum-label">收入</text>
              <text class="sum-val sum-val-inc">¥{{ fmtMoney(monthTotals.income) }}</text>
            </view>
            <view class="sum-item">
              <text class="sum-label">结余</text>
              <text class="sum-val">¥{{ fmtMoney(monthTotals.balance) }}</text>
            </view>
          </view>
        </Card>

        <Card v-if="groups.length === 0">
          <text class="empty">该月还没有账单，点右下角 + 记一笔</text>
        </Card>

        <view v-for="g in groups" :key="g.date" class="entry-group">
          <view class="eg-date">
            <text class="eg-date-text">{{ formatDateCN(g.date) }} {{ weekdayCN(g.date) }}</text>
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

    <AddEntrySheet :visible="sheetOpen" :editing="editing" @close="sheetOpen = false" />
  </view>
</template>

<script setup>
import { skinClass } from "@/common/theme";
import { computed, ref } from "vue";
import Card from "@/components/Card.vue";
import GradientIcon from "@/components/GradientIcon.vue";
import AddEntrySheet from "@/components/AddEntrySheet.vue";
import NavBar from "@/components/NavBar.vue";
import { useBookkeeping } from "@/common/store";
import { fmtMoney, formatDateCN, monthLabel, weekdayCN, today } from "@/common/format";

const s = useBookkeeping();

const TYPE_TABS = [
  { key: "all", name: "全部" },
  { key: "expense", name: "支出" },
  { key: "income", name: "收入" },
];

const month = ref(today().slice(0, 7));
const filterType = ref("all");
const sheetOpen = ref(false);
const editing = ref(null);

const year = computed(() => month.value.split("-")[0]);

function shiftMonth(delta) {
  const [y, m] = month.value.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  month.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function onMonthPick(e) {
  month.value = e.detail.value;
}

// 该月账单（按筛选）
const monthList = computed(() =>
  s.entries
    .filter((e) => e.entryDate.startsWith(month.value))
    .filter((e) => filterType.value === "all" || e.type === filterType.value)
);

const monthTotals = computed(() => {
  const list = s.entries.filter((e) => e.entryDate.startsWith(month.value));
  let expense = 0;
  let income = 0;
  for (const e of list) {
    if (e.type === "expense") expense += e.amount;
    else income += e.amount;
  }
  return { expense, income, balance: income - expense };
});

// 按日期分组
const groups = computed(() => {
  const g = [];
  for (const e of monthList.value) {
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

function openAdd() {
  editing.value = null;
  sheetOpen.value = true;
}
function openEdit(entry) {
  editing.value = entry;
  sheetOpen.value = true;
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
.toolbar {
  background: var(--c-bg);
  padding: 20rpx 36rpx 8rpx;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}
.month-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 40rpx;
}
.month-arrow {
  font-size: 48rpx;
  color: var(--c-ink);
  padding: 0 24rpx;
}
.month-text {
  font-size: 34rpx;
  font-weight: 800;
}
.type-tabs {
  display: flex;
  flex-direction: row;
  background: var(--c-card);
  border-radius: 99rpx;
  padding: 6rpx;
}
.type-tab {
  flex: 1;
  padding: 14rpx 0;
  border-radius: 99rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.type-tab-sel {
  background: var(--c-primary);
}
.type-tab-text {
  font-size: 26rpx;
  font-weight: 600;
  color: var(--c-ink2);
}
.type-tab-text-sel {
  color: #ffffff;
}
.scroll {
  flex: 1;
  min-height: 0;
}
.scroll-inner {
  padding: 24rpx 36rpx 220rpx;
}
.sum-row {
  display: flex;
  flex-direction: row;
}
.sum-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
}
.sum-label {
  font-size: 24rpx;
  color: var(--c-ink3);
}
.sum-val {
  font-size: 32rpx;
  font-weight: 800;
}
.sum-val-inc {
  color: var(--c-income);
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
  box-shadow: 0 20rpx 48rpx var(--c-shadow-brand);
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
