<template>
  <view class="page" :class="skinClass">
    <NavBar title="换肤" />
    <scroll-view scroll-y class="scroll" :show-scrollbar="false">
      <view class="scroll-inner">
        <view class="head">
          <text class="title">选择皮肤</text>
          <text class="sub">点一下立即全局生效 · 只改外观，不动账本数据</text>
        </view>

        <view
          v-for="(sk, i) in SKINS"
          :key="sk.key"
          class="skin-card"
          :class="{ 'skin-card-on': skinState.key === sk.key }"
          hover-class="skin-card-pressed"
          :style="{ animationDelay: i * 0.06 + 's' }"
          @click="pick(sk)"
        >
          <view class="sk-strip" :style="{ background: strip(sk) }">
            <view class="sk-strip-dots">
              <view
                v-for="(c, ci) in sk.swatch"
                :key="ci"
                class="sk-dot"
                :style="{ backgroundColor: c }"
              />
            </view>
          </view>
          <view class="sk-main">
            <text class="sk-name">{{ sk.name }}</text>
            <text class="sk-desc">{{ sk.desc }}</text>
          </view>
          <view class="sk-check" :class="{ 'sk-check-on': skinState.key === sk.key }">
            <text v-if="skinState.key === sk.key" class="sk-check-char">✓</text>
          </view>
        </view>

        <text class="foot-note">当前：{{ skinName }} · tabBar 图标与配色会一起切换</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup>
import NavBar from "@/components/NavBar.vue";
import { SKINS, applySkin, skinClass, skinName, skinState } from "@/common/theme";

const strip = (sk) => `linear-gradient(135deg, ${sk.swatch[0]}, ${sk.swatch[1]}, ${sk.swatch[2]})`;

function pick(sk) {
  if (sk.key === skinState.key) return;
  applySkin(sk.key);
  uni.showToast({ title: "已切换到「" + sk.name + "」", icon: "none" });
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
  padding: 0 8rpx 28rpx;
}
.title {
  font-size: 44rpx;
  font-weight: 800;
  color: var(--c-ink);
}
.sub {
  display: block;
  margin-top: 10rpx;
  font-size: 24rpx;
  color: var(--c-ink3);
}
.skin-card {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 26rpx;
  background: var(--c-card);
  border: 2rpx solid transparent;
  border-radius: 32rpx;
  padding: 26rpx;
  margin-bottom: 26rpx;
  box-shadow: 0 4rpx 20rpx var(--c-shadow-card);
  animation: fade-up 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.skin-card-on {
  border-color: var(--c-primary);
}
.skin-card-pressed {
  transform: scale(0.985);
  opacity: 0.95;
}
.sk-strip {
  width: 148rpx;
  height: 96rpx;
  border-radius: 24rpx;
  display: flex;
  align-items: flex-end;
  justify-content: flex-start;
  padding: 12rpx;
  box-sizing: border-box;
}
.sk-strip-dots {
  display: flex;
  flex-direction: row;
  gap: 8rpx;
}
.sk-dot {
  width: 20rpx;
  height: 20rpx;
  border-radius: 10rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.7);
}
.sk-main {
  flex: 1;
}
.sk-name {
  font-size: 30rpx;
  font-weight: 700;
  color: var(--c-ink);
}
.sk-desc {
  display: block;
  font-size: 22rpx;
  color: var(--c-ink3);
  margin-top: 6rpx;
}
.sk-check {
  width: 44rpx;
  height: 44rpx;
  border-radius: 22rpx;
  border: 3rpx solid var(--c-input-line);
  display: flex;
  align-items: center;
  justify-content: center;
}
.sk-check-on {
  background: linear-gradient(135deg, var(--c-b1), var(--c-b2));
  border-color: var(--c-primary);
}
.sk-check-char {
  color: #ffffff;
  font-size: 26rpx;
  font-weight: 800;
}
.foot-note {
  display: block;
  text-align: center;
  font-size: 22rpx;
  color: var(--c-ink3);
  margin-top: 12rpx;
}
</style>
