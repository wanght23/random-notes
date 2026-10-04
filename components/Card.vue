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
  background-color: var(--c-card);
  border-radius: 36rpx;
  padding: 32rpx;
  margin-bottom: 32rpx;
  box-shadow: 0 4rpx 20rpx var(--c-shadow-card);
}
</style>
