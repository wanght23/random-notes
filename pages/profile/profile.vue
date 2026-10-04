<template>
  <view class="page" :class="skinClass">
    <NavBar title="我的资料" />
    <scroll-view scroll-y class="scroll" :show-scrollbar="false">
      <view class="scroll-inner">
        <!-- 头像预览 -->
        <Card class="preview-card">
          <view class="preview-avatar" :style="{ backgroundColor: form.avatarColor }">
            <text class="preview-avatar-text">{{ form.avatarChar }}</text>
          </view>
          <text class="preview-name">{{ form.nickname || "未设置昵称" }}</text>
        </Card>

        <text class="field-label">昵称</text>
        <input
          class="input"
          placeholder="如：小账、爸爸"
          placeholder-style="color:var(--c-ink3)"
          :value="form.nickname"
          @input="form.nickname = $event.detail.value"
          :maxlength="10"
        />

        <text class="field-label">头像颜色</text>
        <view class="color-row">
          <view
            v-for="c in FAMILY_COLORS"
            :key="c"
            class="color-dot"
            :class="{ 'color-dot-sel': form.avatarColor === c }"
            :style="{ backgroundColor: c }"
            @click="form.avatarColor = c"
          />
        </view>

        <text class="field-label">默认记账人</text>
        <text class="field-tip">记一笔时默认选中的家庭成员</text>
        <view class="chips">
          <view
            v-for="f in s.families"
            :key="f.id"
            class="chip"
            :class="{ 'chip-sel': form.defaultFamilyId === f.id }"
            @click="form.defaultFamilyId = f.id"
          >
            <view class="chip-dot" :style="{ backgroundColor: f.color }" />
            <text class="chip-text" :class="{ 'chip-text-sel': form.defaultFamilyId === f.id }">{{ f.name }}</text>
          </view>
        </view>

        <view class="save-btn" hover-class="btn-pressed" @click="save">
          <text class="save-btn-text">保存</text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup>
import { reactive } from "vue";
import Card from "@/components/Card.vue";
import NavBar from "@/components/NavBar.vue";
import { useBookkeeping } from "@/common/store";
import { FAMILY_COLORS, skinClass } from "@/common/theme";

const s = useBookkeeping();

const form = reactive({
  nickname: s.profile.nickname,
  avatarChar: s.profile.avatarChar,
  avatarColor: s.profile.avatarColor,
  defaultFamilyId: s.profile.defaultFamilyId,
});

function save() {
  if (!form.nickname.trim()) {
    uni.showModal({ title: "提示", content: "请输入昵称", showCancel: false });
    return;
  }
  s.updateProfile({
    nickname: form.nickname.trim(),
    avatarChar: form.avatarChar,
    avatarColor: form.avatarColor,
    defaultFamilyId: form.defaultFamilyId,
  });
  uni.showToast({ title: "已保存", icon: "success" });
  setTimeout(() => uni.navigateBack(), 600);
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
.preview-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
  padding: 40rpx;
}
.preview-avatar {
  width: 140rpx;
  height: 140rpx;
  border-radius: 70rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.preview-avatar-text {
  font-size: 56rpx;
  font-weight: 800;
  color: #ffffff;
}
.preview-name {
  font-size: 32rpx;
  font-weight: 700;
}
.field-label {
  font-size: 24rpx;
  color: var(--c-ink3);
  margin: 12rpx 0 14rpx;
  font-weight: 600;
  display: block;
}
.field-tip {
  font-size: 22rpx;
  color: var(--c-ink3);
  margin: -8rpx 0 14rpx;
  display: block;
}
.input {
  border: 3rpx solid var(--c-input-line);
  border-radius: 26rpx;
  background: var(--c-input);
  padding: 24rpx;
  font-size: 28rpx;
  margin-bottom: 16rpx;
  color: var(--c-ink);
}
.color-row {
  display: flex;
  flex-direction: row;
  gap: 18rpx;
  margin-bottom: 24rpx;
}
.color-dot {
  width: 60rpx;
  height: 60rpx;
  border-radius: 30rpx;
  border: 6rpx solid transparent;
}
.color-dot-sel {
  border-color: var(--c-ink);
  transform: scale(1.1);
}
.chips {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-bottom: 40rpx;
}
.chip {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10rpx;
  padding: 16rpx 28rpx;
  border-radius: 99rpx;
  background: var(--c-pill);
  border: 3rpx solid transparent;
}
.chip-sel {
  background: var(--c-pill);
  border-color: var(--c-pill-line);
}
.chip-dot {
  width: 20rpx;
  height: 20rpx;
  border-radius: 6rpx;
}
.chip-text {
  font-size: 26rpx;
  color: var(--c-ink2);
}
.chip-text-sel {
  color: var(--c-primary);
  font-weight: 700;
}
.save-btn {
  background: linear-gradient(135deg, var(--c-b1), var(--c-b2));
  border-radius: 30rpx;
  padding: 28rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 16rpx 40rpx var(--c-shadow-brand);
}
.btn-pressed {
  opacity: 0.9;
}
.save-btn-text {
  font-size: 30rpx;
  font-weight: 700;
  color: #ffffff;
}
</style>
