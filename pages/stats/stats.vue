<template>
  <view class="page" :class="skinClass">
    <scroll-view scroll-y class="scroll" :show-scrollbar="false">
      <view class="scroll-inner">
        <view class="head">
          <text class="title">统计</text>
          <text class="sub">{{ monthLabel(s.currentMonth) }} 消费分析</text>
        </view>

        <view class="sum-row">
          <Card class="sum-card">
            <text class="sum-label">本月支出</text>
            <text class="sum-val">¥{{ fmtMoney(s.stats.expense) }}</text>
          </Card>
          <Card class="sum-card">
            <text class="sum-label">本月收入</text>
            <text class="sum-val sum-val-inc">¥{{ fmtMoney(s.stats.income) }}</text>
          </Card>
        </view>

        <Card>
          <view class="chart-title">
            <text class="chart-title-text">近 7 日支出</text>
            <text class="chart-title-sub">单位：元</text>
          </view>
          <view class="bars">
            <view v-for="(d, i) in week.days" :key="i" class="bar-col">
              <text class="bar-val">{{ d.total > 0 ? (d.total >= 1000 ? (d.total / 1000).toFixed(1) + "k" : Math.round(d.total)) : "" }}</text>
              <view
                class="bar"
                :style="{
                  height: Math.max(12, (d.total / week.max) * 180) + 'rpx',
                  background: i === 6 ? 'linear-gradient(180deg, var(--c-b2), var(--c-b1))' : barColors[i],
                  animationDelay: (i * 70) + 'ms',
                }"
              />
              <text class="bar-label">{{ d.label }}</text>
            </view>
          </view>
        </Card>

        <Card>
          <view class="chart-title">
            <text class="chart-title-text">支出分类占比</text>
            <text class="chart-title-sub">{{ monthLabel(s.currentMonth) }}</text>
          </view>
          <DonutChart v-if="donutData.length > 0" :data="donutData" />
          <text v-else class="empty">本月暂无支出</text>
        </Card>
      </view>
    </scroll-view>
  </view>
</template>

<script setup>
import { skinClass } from "@/common/theme";
import { computed } from "vue";
import Card from "@/components/Card.vue";
import DonutChart from "@/components/DonutChart.vue";
import { useBookkeeping } from "@/common/store";
import { fmtMoney, monthLabel } from "@/common/format";

const s = useBookkeeping();
const barColors = ['#FFB347', '#FF8FB2', '#4ECDC4', '#5B8DEF', '#FF9F43', '#4ADE80'];

// 分类占比（Top5）
const breakdown = computed(() => {
  const byCat = new Map();
  for (const e of s.monthEntries) {
    if (e.type !== "expense") continue;
    byCat.set(e.categoryId, (byCat.get(e.categoryId) ?? 0) + e.amount);
  }
  const total = [...byCat.values()].reduce((sum, v) => sum + v, 0);
  if (total <= 0) return [];
  return [...byCat.entries()]
    .map(([id, amt]) => ({ id, amt, pct: (amt / total) * 100 }))
    .sort((a, b) => b.amt - a.amt)
    .slice(0, 5);
});

// 饼图数据（分类名 + 金额 + 分类色）
const donutData = computed(() =>
  breakdown.value
    .map((b) => {
      const c = catOf(b.id);
      return c ? { label: c.name, value: b.amt, color: c.color } : null;
    })
    .filter(Boolean)
);

// 近 7 日支出（简单柱状）
const week = computed(() => {
  const days = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const total = s.entries
      .filter((e) => e.type === "expense" && e.entryDate === key)
      .reduce((sum, e) => sum + e.amount, 0);
    days.push({ label: ["日", "一", "二", "三", "四", "五", "六"][d.getDay()], total });
  }
  const max = Math.max(...days.map((d) => d.total), 1);
  return { days, max };
});

function catOf(id) {
  return s.categories.find((c) => c.id === id);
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
.sum-row {
  display: flex;
  flex-direction: row;
  gap: 20rpx;
  margin-bottom: 32rpx;
}
.sum-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  animation: fade-up 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.sum-row .sum-card:nth-child(2) {
  animation-delay: 0.08s;
}
.sum-label {
  font-size: 24rpx;
  color: var(--c-ink3);
}
.sum-val {
  font-size: 38rpx;
  font-weight: 800;
  margin-top: 10rpx;
}
.sum-val-inc {
  color: var(--c-income);
}
.chart-title {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}
.chart-title-text {
  font-size: 26rpx;
  font-weight: 700;
}
.chart-title-sub {
  font-size: 22rpx;
  color: var(--c-ink3);
}
.bars {
  display: flex;
  flex-direction: row;
  align-items: flex-end;
  justify-content: space-between;
  height: 260rpx;
}
.bar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  flex: 1;
  gap: 12rpx;
}
.bar-val {
  font-size: 18rpx;
  color: var(--c-ink3);
}
.bar {
  width: 52rpx;
  border-radius: 16rpx;
  transform-origin: bottom;
  animation: grow-up 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.bar-label {
  font-size: 22rpx;
  color: var(--c-ink3);
}
.empty {
  font-size: 26rpx;
  color: var(--c-ink3);
  text-align: center;
  padding: 24rpx 0;
  display: block;
}
.lg-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 24rpx;
  margin-bottom: 28rpx;
}
.lg-main {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.lg-top {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 12rpx;
}
.lg-name {
  font-size: 26rpx;
  font-weight: 600;
}
.lg-pct {
  font-size: 24rpx;
  color: var(--c-ink3);
}
.lg-bar {
  height: 12rpx;
  border-radius: 99rpx;
  background: var(--c-line);
  overflow: hidden;
  margin-bottom: 8rpx;
}
.lg-fill {
  height: 100%;
  border-radius: 99rpx;
}
.lg-amt {
  font-size: 22rpx;
  color: var(--c-ink3);
}
</style>
