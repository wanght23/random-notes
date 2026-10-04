<template>
  <view class="donut-area">
    <view class="donut-row">
      <view
        class="donut"
        :style="{ backgroundImage: gradientCss, width: size + 'rpx', height: size + 'rpx' }"
      >
        <view class="donut-hole">
          <text class="donut-total">¥{{ fmtMoney(total) }}</text>
          <text class="donut-label">总支出</text>
        </view>
      </view>
    </view>
    <!-- 图例 -->
    <view class="legend">
      <view v-for="d in data" :key="d.label" class="legend-row">
        <view class="legend-dot" :style="{ backgroundColor: d.color }" />
        <text class="legend-name">{{ d.label }}</text>
        <text class="legend-pct">{{ pct(d.value) }}%</text>
        <text class="legend-amt">¥{{ fmtMoney(d.value) }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
// 甜甜圈饼图（CSS conic-gradient 实现，零依赖）
// data: [{ label, value, color }]
import { computed } from "vue";
import { fmtMoney } from "@/common/format";

const props = defineProps({
  data: { type: Array, default: () => [] },
  size: { type: Number, default: 320 }, // rpx
});

const total = computed(() => props.data.reduce((sum, d) => sum + d.value, 0));

const gradientCss = computed(() => {
  if (total.value <= 0) return "conic-gradient(var(--c-line) 0% 100%)";
  let acc = 0;
  const stops = [];
  for (const d of props.data) {
    const from = (acc / total.value) * 100;
    acc += d.value;
    const to = (acc / total.value) * 100;
    stops.push(`${d.color} ${from.toFixed(2)}% ${to.toFixed(2)}%`);
  }
  // 浮点兜底：末段补到 100%
  stops.push(`${props.data[props.data.length - 1].color} ${((acc / total.value) * 100).toFixed(2)}% 100%`);
  return `conic-gradient(${stops.join(", ")})`;
});

function pct(value) {
  return total.value > 0 ? Math.round((value / total.value) * 100) : 0;
}
</script>

<style scoped>
.donut-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24rpx;
  padding: 8rpx 0;
}
.donut-row {
  display: flex;
  justify-content: center;
}
.donut {
  border-radius: 50%;
  background-color: var(--c-line); /* 低版本 WebView 不支持 conic-gradient 时的降级底色 */
  display: flex;
  align-items: center;
  justify-content: center;
  animation: spin-in 0.75s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.donut-hole {
  width: 62%;
  height: 62%;
  border-radius: 50%;
  background: var(--c-card);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.donut-total {
  font-size: 30rpx;
  font-weight: 800;
}
.donut-label {
  font-size: 20rpx;
  color: var(--c-ink3);
  margin-top: 2rpx;
}
.legend {
  width: 100%;
  display: flex;
  flex-direction: column;
}
.legend-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12rpx;
  padding: 8rpx 8rpx;
}
.legend-dot {
  width: 18rpx;
  height: 18rpx;
  border-radius: 6rpx;
}
.legend-name {
  flex: 1;
  font-size: 24rpx;
  color: var(--c-ink);
}
.legend-pct {
  font-size: 22rpx;
  color: var(--c-ink2);
  width: 70rpx;
  text-align: right;
}
.legend-amt {
  font-size: 22rpx;
  color: var(--c-ink3);
  width: 150rpx;
  text-align: right;
}
</style>
