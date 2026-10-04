<template>
  <view class="nav-bar">
    <view class="nav-back" hover-class="nav-back-pressed" @click="goBack">
      <text class="nav-back-icon">‹</text>
    </view>
    <text class="nav-title">{{ title }}</text>
    <view class="nav-right" />
  </view>
</template>

<script setup>
// 二级页面通用导航条（自定义导航样式下提供返回按钮）
import { defineProps } from "vue";

defineProps({
  title: { type: String, default: "" },
});

function goBack() {
  uni.navigateBack({
    delta: 1,
    fail: () => uni.reLaunch({ url: "/pages/home/home" }),
  });
}
</script>

<style scoped>
.nav-bar {
  display: flex;
  flex-direction: row;
  align-items: center;
  height: 96rpx;
  padding: 0 24rpx;
}
.nav-back {
  width: 64rpx;
  height: 64rpx;
  border-radius: 32rpx;
  background: var(--c-card);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 16rpx var(--c-shadow-card);
}
.nav-back-pressed {
  opacity: 0.7;
}
.nav-back-icon {
  font-size: 44rpx;
  color: var(--c-ink);
  line-height: 44rpx;
  margin-top: -4rpx;
}
.nav-title {
  flex: 1;
  text-align: center;
  font-size: 32rpx;
  font-weight: 700;
}
.nav-right {
  width: 64rpx;
  height: 64rpx;
}
</style>
