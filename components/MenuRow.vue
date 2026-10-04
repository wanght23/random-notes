<template>
  <view class="menu-row" hover-class="menu-row-active" @click="$emit('click')">
    <view class="menu-ico" :style="{ backgroundColor: color }">
      <text class="menu-ico-char">{{ char }}</text>
    </view>
    <view class="menu-main">
      <text class="menu-title">{{ title }}</text>
      <text class="menu-sub">{{ sub }}</text>
    </view>
    <text class="menu-arrow">›</text>
  </view>
</template>

<script>
// 我的页菜单行（原版 Ionicons 图标改为汉字圆块）
export default {
  name: "MenuRow",
  emits: ["click"],
  props: {
    char: { type: String, default: "其" },
    color: { type: String, default: "#7C5CFC" },
    title: { type: String, default: "" },
    sub: { type: String, default: "" },
  },
};
</script>

<style scoped>
.menu-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 26rpx;
  padding: 26rpx;
  border-bottom-width: 1rpx;
  border-bottom-style: solid;
  border-bottom-color: var(--c-line);
}
.menu-row-active {
  background-color: var(--c-input);
  border-radius: 24rpx;
}
.menu-ico {
  width: 68rpx;
  height: 68rpx;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.menu-ico-char {
  color: #ffffff;
  font-size: 28rpx;
  font-weight: 700;
}
.menu-main {
  flex: 1;
}
.menu-title {
  font-size: 28rpx;
  font-weight: 500;
}
.menu-sub {
  font-size: 22rpx;
  color: var(--c-ink3);
  margin-top: 2rpx;
}
.menu-arrow {
  font-size: 36rpx;
  color: var(--c-ink3);
}
</style>
