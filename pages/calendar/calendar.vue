<template>
  <view class="page" :class="skinClass">
    <NavBar title="日历" />
    <!-- 月份切换 -->
    <view class="month-row">
      <text class="month-arrow" @click="shiftMonth(-1)">‹</text>
      <picker mode="date" fields="month" :value="month" @change="onMonthPick">
        <text class="month-text">{{ monthLabel(month) }} {{ year }}</text>
      </picker>
      <text class="month-arrow" @click="shiftMonth(1)">›</text>
    </view>

    <scroll-view scroll-y class="scroll" :show-scrollbar="false">
      <view class="scroll-inner">
        <!-- 月历 -->
        <Card>
          <MonthCalendar :month="month" :selected="selected" :marks="marks" @select="selected = $event" />
          <view class="cal-legend">
            <view class="legend-item">
              <view class="legend-dot" />
              <text class="legend-text">有记账（绿=收≥支）</text>
            </view>
            <view class="legend-item">
              <view class="legend-dot legend-dot-exp" />
              <text class="legend-text">红=支>收</text>
            </view>
          </view>
        </Card>

        <!-- 当月收支 -->
        <view class="sum-row">
          <view class="sum-item">
            <text class="sum-label">当月支出</text>
            <text class="sum-val">¥{{ fmtMoney(monthTotals.expense) }}</text>
          </view>
          <view class="sum-item">
            <text class="sum-label">当月收入</text>
            <text class="sum-val sum-val-inc">¥{{ fmtMoney(monthTotals.income) }}</text>
          </view>
        </view>

        <!-- 当日账单 -->
        <view class="sec-title">
          <text class="sec-title-text">{{ selectedText }}</text>
        </view>

        <Card v-if="dayEntries.length === 0">
          <text class="empty">这一天还没有账单</text>
        </Card>

        <Card v-else class="day-card">
          <view
            v-for="e in dayEntries"
            :key="e.id"
            class="entry"
            hover-class="entry-active"
            @click="openEdit(e)"
          >
            <GradientIcon :icon-key="catOf(e.categoryId) ? catOf(e.categoryId).icon : 'other'" :size="68" :radius="22" />
            <view class="e-main">
              <text class="e-name">{{ e.note || (catOf(e.categoryId) ? catOf(e.categoryId).name : "") }}</text>
              <text class="e-sub">
                {{ catOf(e.categoryId) ? catOf(e.categoryId).name : "" }} · {{ accOf(e.accountId) ? accOf(e.accountId).name : "" }}
              </text>
            </view>
            <text class="e-amount" :class="e.type === 'expense' ? 'exp' : 'inc'">
              {{ e.type === "expense" ? "-" : "+" }}¥{{ fmtMoney(e.amount) }}
            </text>
          </view>
        </Card>
      </view>
    </scroll-view>

    <AddEntrySheet :visible="sheetOpen" :editing="editing" @close="sheetOpen = false" />
  </view>
</template>

<script setup>
import { skinClass } from "@/common/theme";
import { computed, ref, watch } from "vue";
import Card from "@/components/Card.vue";
import GradientIcon from "@/components/GradientIcon.vue";
import MonthCalendar from "@/components/MonthCalendar.vue";
import AddEntrySheet from "@/components/AddEntrySheet.vue";
import NavBar from "@/components/NavBar.vue";
import { useBookkeeping } from "@/common/store";
import { fmtMoney, monthLabel, today } from "@/common/format";

const s = useBookkeeping();

const month = ref(today().slice(0, 7));
const selected = ref(today());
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

// 切月时选中日跟随到该月 1 号（或今天）
watch(month, (m) => {
  selected.value = m === today().slice(0, 7) ? today() : `${m}-01`;
});

// 圆点标记 + 每日收支
const marks = computed(() => {
  const map = {};
  for (const e of s.entries) {
    if (!e.entryDate.startsWith(month.value)) continue;
    if (!map[e.entryDate]) map[e.entryDate] = { expense: 0, income: 0 };
    if (e.type === "expense") map[e.entryDate].expense += e.amount;
    else map[e.entryDate].income += e.amount;
  }
  return map;
});

const monthTotals = computed(() => {
  let expense = 0;
  let income = 0;
  for (const e of s.entries) {
    if (!e.entryDate.startsWith(month.value)) continue;
    if (e.type === "expense") expense += e.amount;
    else income += e.amount;
  }
  return { expense, income };
});

const selectedText = computed(() => {
  const d = Number(selected.value.split("-")[2]);
  return `${monthLabel(month.value)}${d}日 · ${dayEntries.value.length} 笔账单`;
});

const dayEntries = computed(() => s.entries.filter((e) => e.entryDate === selected.value));

function catOf(id) {
  return s.categories.find((c) => c.id === id);
}
function accOf(id) {
  return s.accounts.find((a) => a.id === id);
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
.month-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 40rpx;
  padding: 20rpx 0 8rpx;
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
.scroll {
  flex: 1;
  min-height: 0;
}
.scroll-inner {
  padding: 24rpx 36rpx 60rpx;
}
.cal-legend {
  display: flex;
  flex-direction: row;
  justify-content: center;
  gap: 40rpx;
  margin-top: 20rpx;
}
.legend-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8rpx;
}
.legend-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 6rpx;
  background: var(--c-primary);
}
.legend-dot-exp {
  background: var(--c-danger);
}
.legend-text {
  font-size: 20rpx;
  color: var(--c-ink3);
}
.sum-row {
  display: flex;
  flex-direction: row;
  gap: 20rpx;
  margin-bottom: 32rpx;
}
.sum-item {
  flex: 1;
  background: var(--c-card);
  border-radius: 36rpx;
  padding: 28rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  box-shadow: 0 4rpx 20rpx var(--c-shadow-card);
}
.sum-label {
  font-size: 24rpx;
  color: var(--c-ink3);
}
.sum-val {
  font-size: 34rpx;
  font-weight: 800;
}
.sum-val-inc {
  color: var(--c-income);
}
.sec-title {
  margin: 0 8rpx 16rpx;
}
.sec-title-text {
  font-size: 28rpx;
  font-weight: 700;
}
.day-card {
  padding: 8rpx 32rpx;
}
.empty {
  font-size: 26rpx;
  color: var(--c-ink3);
  text-align: center;
  padding: 16rpx 0;
  display: block;
}
.entry {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 24rpx;
  padding: 20rpx 0;
}
.entry-active {
  background: var(--c-input);
  border-radius: 24rpx;
}
.e-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.e-name {
  font-size: 28rpx;
  font-weight: 600;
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
</style>
