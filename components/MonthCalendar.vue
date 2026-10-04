<template>
  <view class="cal">
    <!-- 星期表头 -->
    <view class="cal-head">
      <text v-for="w in WEEKDAYS" :key="w" class="cal-week">{{ w }}</text>
    </view>
    <!-- 日期网格 -->
    <view class="cal-grid">
      <view v-for="c in cells" :key="c.key" class="cal-cell">
        <view v-if="c.day" class="cal-day" :class="{ 'cal-day-sel': c.date === selected }" @click="emit('select', c.date)">
          <text class="cal-day-text" :class="{ 'cal-day-text-sel': c.date === selected }">{{ c.day }}</text>
          <view v-if="marks[c.date]" class="cal-dot" :class="{ 'cal-dot-exp': marks[c.date].expense > marks[c.date].income }" />
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
// 轻量月历组件（零依赖）：支持日期选中与账单圆点标记
import { computed } from "vue";

const props = defineProps({
  month: { type: String, required: true }, // "2026-09"
  selected: { type: String, default: "" }, // 选中的日期 "2026-09-05"
  // marks: { "2026-09-05": { expense, income } }
  marks: { type: Object, default: () => ({}) },
});
const emit = defineEmits(["select"]);

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

const cells = computed(() => {
  const [y, m] = props.month.split("-").map(Number);
  const lead = new Date(y, m - 1, 1).getDay(); // 首日是周几（0=周日）
  const daysInMonth = new Date(y, m, 0).getDate();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push({ key: `blank-${i}`, day: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const date = `${props.month}-${String(d).padStart(2, "0")}`;
    cells.push({ key: date, day: d, date });
  }
  return cells;
});
</script>

<style scoped>
.cal {
  display: flex;
  flex-direction: column;
}
.cal-head {
  display: flex;
  flex-direction: row;
  margin-bottom: 8rpx;
}
.cal-week {
  flex: 1;
  text-align: center;
  font-size: 22rpx;
  color: var(--c-ink3);
  font-weight: 600;
}
.cal-grid {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
}
.cal-cell {
  width: 14.28%;
  display: flex;
  justify-content: center;
  padding: 6rpx 0;
  box-sizing: border-box;
}
.cal-day {
  width: 68rpx;
  height: 68rpx;
  border-radius: 34rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 3rpx solid transparent;
  box-sizing: border-box;
}
.cal-day-sel {
  background: var(--c-pill);
  border-color: var(--c-pill-line);
}
.cal-day-text {
  font-size: 26rpx;
  color: var(--c-ink);
  font-weight: 600;
}
.cal-day-text-sel {
  color: var(--c-primary);
}
.cal-dot {
  width: 10rpx;
  height: 10rpx;
  border-radius: 5rpx;
  background: var(--c-primary);
  margin-top: 2rpx;
}
.cal-dot-exp {
  background: var(--c-danger);
}
</style>
