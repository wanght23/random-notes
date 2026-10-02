<template>
  <view class="card">
    <slot />
  </view>
</template>

<script>
export default {
  name: "Card",
};
</script>

<style scoped>
.card {
  background-color: #ffffff;
  border-radius: 36rpx;
  padding: 32rpx;
  margin-bottom: 32rpx;
  box-shadow: 0 4rpx 20rpx rgba(124, 92, 252, 0.05);
}
</style>
