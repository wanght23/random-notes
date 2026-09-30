<template>
  <view
    class="box"
    :style="{
      width: size + 'rpx',
      height: size + 'rpx',
      borderRadius: radius + 'rpx',
      background: `linear-gradient(135deg, ${grad[0]}, ${grad[1]})`,
    }"
  >
    <text class="char" :style="{ fontSize: size * 0.42 + 'rpx' }">{{ iconChar(iconKey) }}</text>
  </view>
</template>

<script>
import { GRADIENTS } from "../common/theme";

// 渐变图标方块（支付宝/淘宝风格），iconKey 同原版
export default {
  name: "GradientIcon",
  props: {
    iconKey: { type: String, default: "other" },
    size: { type: Number, default: 84 }, // rpx
    radius: { type: Number, default: 28 }, // rpx
  },
  computed: {
    grad() {
      return GRADIENTS[this.iconKey] || GRADIENTS.other;
    },
  },
  methods: {
    iconChar(key) {
      switch (key) {
        case "food": return "餐";
        case "traffic": return "行";
        case "car": return "车";
        case "shopping": return "购";
        case "housing": return "居";
        case "fun": return "乐";
        case "health": return "医";
        case "edu": return "学";
        case "salary": return "薪";
        case "gift": return "奖";
        case "other": return "其";
        case "cash": return "现";
        case "bank": return "卡";
        case "wechat": return "微";
        case "alipay": return "支";
        case "credit": return "信";
        default: return "其";
      }
    },
  },
};
</script>

<style scoped>
.box {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
}
.char {
  color: #ffffff;
  font-weight: 800;
}
</style>
