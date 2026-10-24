<template>
  <view v-if="visible" class="overlay">
    <view class="backdrop" @click="emit('close')" />
    <view class="sheet">
      <view class="sheet-head">
        <view class="close-btn" hover-class="close-btn-pressed" @click="emit('close')">
          <text class="close-icon">×</text>
        </view>
        <text class="title">{{ editing ? "编辑账单" : "记一笔" }}</text>
        <view class="nav-spacer" />
      </view>

      <!-- 支出/收入切换 -->
      <view class="type-switch">
        <view class="type-btn" :class="{ 'type-btn-exp': type === 'expense' }" @click="switchType('expense')">
          <text class="type-text" :class="{ 'type-text-exp': type === 'expense' }">支出</text>
        </view>
        <view class="type-btn" :class="{ 'type-btn-inc': type === 'income' }" @click="switchType('income')">
          <text class="type-text" :class="{ 'type-text-inc': type === 'income' }">收入</text>
        </view>
      </view>

      <!-- 金额 -->
      <view class="amount-box">
        <text class="amount" :class="{ 'amount-inc': type === 'income' }">¥{{ amountShow }}</text>
        <text v-if="pending !== null" class="amount-formula">{{ formulaText }}</text>
      </view>

      <!-- 分类网格 -->
      <view class="cat-grid">
        <view
          v-for="c in cats"
          :key="c.id"
          class="cat-item"
          :class="{ 'cat-item-sel': catId === c.id }"
          @click="catId = c.id"
        >
          <GradientIcon :icon-key="c.icon" :size="80" :radius="26" />
          <text class="cat-name" :class="{ 'cat-name-sel': catId === c.id }">{{ c.name }}</text>
        </view>
      </view>

      <!-- 删除（编辑模式） -->
      <view v-if="editing" class="delete-btn" @click="confirmDelete">
        <text class="delete-text">删除这条账单</text>
      </view>

      <!-- 键盘（左侧 3*3 数字 + 右栏动作） -->
      <view class="keypad">
        <view class="keypad-left">
          <view class="key" hover-class="key-pressed" @click="pressKey('7')"><text class="key-text">7</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('8')"><text class="key-text">8</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('9')"><text class="key-text">9</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('4')"><text class="key-text">4</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('5')"><text class="key-text">5</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('6')"><text class="key-text">6</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('1')"><text class="key-text">1</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('2')"><text class="key-text">2</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('3')"><text class="key-text">3</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('.')"><text class="key-text">.</text></view>
          <view class="key" hover-class="key-pressed" @click="pressKey('0')"><text class="key-text">0</text></view>
          <view class="key" hover-class="key-pressed" @click="backspace"><text class="key-text">⌫</text></view>
        </view>
        <view class="keypad-right">
          <picker mode="date" :value="entryDate" @change="onPickDate">
            <view class="key right-key"><text class="key-text-today">{{ dateBtnLabel }}</text></view>
          </picker>
          <view class="key right-key" hover-class="key-pressed" @click="applyOp('-')"><text class="key-text-op">−</text></view>
          <view class="key right-key" hover-class="key-pressed" @click="applyOp('+')"><text class="key-text-op">＋</text></view>
          <view class="key save-key" :style="{ opacity: canSave ? 1 : 0.35 }" @click="save">
            <text class="save-text">确定</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import GradientIcon from "./GradientIcon.vue";
import { useBookkeeping } from "@/common/store";
import { fmtMoney, today } from "@/common/format";
import { logError } from "@/common/logger";

const props = defineProps({
  visible: { type: Boolean, default: false },
  editing: { type: Object, default: null },
});
const emit = defineEmits(["close"]);

const s = useBookkeeping();

const type = ref("expense");
const catId = ref(null);
const amountStr = ref("");
const pending = ref(null); // 累加：按 ＋/− 后暂存的第一个操作数
const op = ref(null); // 当前运算符 "+" | "-"
const entryDate = ref(today());

const cats = computed(() => s.categories.filter((c) => c.type === type.value));

// 实收金额：无暂存时为输入值；有暂存时为累加/相减结果
const amount = computed(() => {
  const cur = parseFloat(amountStr.value || "0") || 0;
  const raw = pending.value === null ? cur : op.value === "-" ? pending.value - cur : pending.value + cur;
  return Math.round(raw * 100) / 100; // 消除浮点误差（0.1+0.2=0.3）
});
const canSave = computed(() => amount.value > 0 && catId.value !== null);

// 实时结果展示：累加时大数字直接显示结果，算式放一行小字
const amountShow = computed(() => {
  if (pending.value === null) return amountStr.value === "" ? "0.00" : amountStr.value;
  const v = amount.value;
  return v % 1 === 0 ? String(v) : String(Math.round(v * 100) / 100);
});
const formulaText = computed(() =>
  pending.value === null ? "" : `${pending.value} ${op.value} ${amountStr.value}`
);

// 打开时重置状态（编辑模式预填当前账单）
watch(
  () => props.visible,
  (v) => {
    if (!v) return;
    if (props.editing) {
      const ed = props.editing;
      type.value = ed.type;
      // 分类可能已被删除（账单被归并到"其他"等）：失效时回落到该类型的兜底分类
      const list = s.categories.filter((c) => c.type === ed.type);
      const fallback = list.find((c) => c.name === (ed.type === "expense" ? "其他" : "其他收入")) || list[0];
      catId.value = list.some((c) => c.id === ed.categoryId) ? ed.categoryId : fallback ? fallback.id : null;
      amountStr.value = String(Math.round(ed.amount * 100) / 100);
      pending.value = null;
      op.value = null;
      entryDate.value = ed.entryDate;
    } else {
      type.value = "expense";
      catId.value = null;
      amountStr.value = "";
      pending.value = null;
      op.value = null;
      entryDate.value = today();
    }
  }
);

function switchType(t) {
  type.value = t;
  catId.value = null;
}

function pressKey(k) {
  if (k === ".") {
    if (amountStr.value.includes(".")) return;
    amountStr.value = amountStr.value === "" ? "0." : amountStr.value + ".";
    return;
  }
  if (amountStr.value.includes(".") && amountStr.value.split(".")[1].length >= 2) return;
  amountStr.value = amountStr.value === "0" && k !== "." ? k : amountStr.value + k;
}

function backspace() {
  if (amountStr.value !== "") {
    amountStr.value = amountStr.value.slice(0, -1);
    return;
  }
  // 输入区为空时按 ⌫：清空整个累加（回到 0），可撤销误按的 ＋/−
  if (pending.value !== null) {
    pending.value = null;
    op.value = null;
  }
}

// 右栏"今天"按钮：显示当前选择的日期并触发选择
const dateBtnLabel = computed(() => {
  if (entryDate.value === today()) return "今天";
  const parts = entryDate.value.split("-");
  return `${Number(parts[1])}/${Number(parts[2])}`;
});

function onPickDate(e) {
  entryDate.value = e.detail.value;
}

// ＋/− 作为运算符：暂存当前金额，再输入下一个数即累加/相减
function applyOp(o) {
  const cur = parseFloat(amountStr.value || "0") || 0;
  if (pending.value === null) {
    pending.value = cur;
  } else if (amountStr.value !== "") {
    pending.value = op.value === "-" ? pending.value - cur : pending.value + cur;
  }
  op.value = o;
  amountStr.value = "";
}

async function save() {
  if (!canSave.value) return;
  try {
    const cat = s.categories.find((c) => c.id === catId.value);
    const defaultFam = s.families.find((f) => f.id === s.profile.defaultFamilyId) ?? s.families[0];
    const src = props.editing || {};
    // 编辑时继承原账单的记账人/账户：导入的家人账单不被"洗白"，保住合账去重键
    const keepFam = src.familyId != null && s.families.some((f) => f.id === src.familyId);
    const keepAcc = src.accountId != null && s.accounts.some((a) => a.id === src.accountId);
    // 备注：原本就是自动填的"分类名"（App 内记的账）则跟随新分类；导入的真实备注原样保留
    const oldCat = s.categories.find((c) => c.id === src.categoryId);
    const noteWasAuto = props.editing && oldCat && src.note === oldCat.name;
    const payload = {
      type: type.value,
      amount: amount.value,
      categoryId: catId.value,
      accountId: keepAcc ? src.accountId : (s.accounts[0] || {}).id,
      familyId: keepFam ? src.familyId : defaultFam ? defaultFam.id : 1,
      note: noteWasAuto ? (cat ? cat.name : src.note) : src.note != null ? src.note : cat ? cat.name : "",
      entryDate: entryDate.value,
    };
    if (props.editing) {
      s.editEntry(props.editing.id, payload);
    } else {
      s.addEntry(payload);
    }
    emit("close");
  } catch (err) {
    // 兜底：报错时写入错误日志、提示真实信息并强制关闭弹层，避免卡死
    logError("saveEntry", err);
    console.error("[AddEntrySheet] 保存失败:", err);
    uni.showModal({
      title: "保存失败",
      content: String((err && err.message) || err),
      showCancel: false,
    });
    emit("close");
  }
}

function confirmDelete() {
  if (!props.editing) return;
  uni.showModal({
    title: "删除账单",
    content: `¥${fmtMoney(props.editing.amount)}，删除后不可恢复`,
    confirmText: "删除",
    confirmColor: "#FF5C7A",
    success: (res) => {
      if (res.confirm) {
        s.removeEntry(props.editing.id);
        emit("close");
      }
    },
  });
}
</script>

<style scoped>
.overlay {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 999;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}
.backdrop {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: var(--c-backdrop);
  animation: fade-in 0.25s ease both;
}
.sheet {
  position: relative;
  background: var(--c-card);
  border-radius: 52rpx 52rpx 0 0;
  padding: 20rpx 40rpx 24rpx;
  padding-top: calc(20rpx + var(--status-bar-height));
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  animation: sheet-up 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.sheet-head {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}
.title {
  flex: 1;
  text-align: center;
  font-size: 34rpx;
  font-weight: 700;
}
.close-btn {
  width: 76rpx;
  height: 76rpx;
  border-radius: 38rpx;
  background: var(--c-pill);
  display: flex;
  align-items: center;
  justify-content: center;
}
.close-btn-pressed {
  background: var(--c-key-press);
}
.close-icon {
  font-size: 52rpx;
  color: var(--c-ink2);
  line-height: 52rpx;
  margin-top: -4rpx;
}
.nav-spacer {
  width: 76rpx;
  height: 76rpx;
}
.type-switch {
  display: flex;
  flex-direction: row;
  background: var(--c-pill);
  border-radius: 24rpx;
  padding: 6rpx;
  margin-bottom: 24rpx;
}
.type-btn {
  flex: 1;
  padding: 18rpx 0;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.type-btn-exp,
.type-btn-inc {
  background: var(--c-card);
  box-shadow: 0 4rpx 12rpx var(--c-shadow-card);
}
.type-text {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--c-ink2);
}
.type-text-exp {
  color: var(--c-ink);
}
.type-text-inc {
  color: var(--c-income);
}
.amount-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-bottom: 24rpx;
}
.amount-formula {
  font-size: 22rpx;
  color: var(--c-ink3);
  margin-top: 4rpx;
}
.amount {
  font-size: 84rpx;
  font-weight: 800;
  letter-spacing: -1rpx;
}
.amount-inc {
  color: var(--c-income);
}
.cat-grid {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 16rpx;
  overflow-y: auto;
  margin-bottom: 16rpx;
}
.cat-item {
  width: 23%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10rpx;
  padding: 18rpx 0;
  border-radius: 28rpx;
  border: 3rpx solid transparent;
  box-sizing: border-box;
}
.cat-item-sel {
  background: var(--c-pill);
  border-color: var(--c-pill-line);
}
.cat-name {
  font-size: 22rpx;
  color: var(--c-ink2);
}
.cat-name-sel {
  color: var(--c-primary);
  font-weight: 700;
}
.meta-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 20rpx;
  background: var(--c-input);
  border-radius: 26rpx;
  padding: 24rpx 28rpx;
  margin-bottom: 16rpx;
}
.meta-row-static {
  cursor: auto;
}
.meta-label {
  font-size: 26rpx;
  color: var(--c-ink3);
  width: 104rpx;
}
.meta-value {
  flex: 1;
  font-size: 26rpx;
  font-weight: 600;
}
.meta-badge {
  flex: 1;
  align-self: flex-start;
  border-radius: 99rpx;
  padding: 6rpx 20rpx;
}
.meta-badge-text {
  font-size: 22rpx;
  font-weight: 700;
  color: #ffffff;
}
.chevron {
  font-size: 28rpx;
  color: var(--c-ink3);
}
.note-input {
  flex: 1;
  font-size: 26rpx;
  text-align: right;
  color: var(--c-ink);
}
.delete-btn {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  padding: 20rpx 0;
  margin-bottom: 8rpx;
}
.delete-text {
  font-size: 26rpx;
  font-weight: 600;
  color: var(--c-danger);
}
.keypad {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  margin-top: 8rpx;
}
.keypad-left {
  flex: 3;
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}
.keypad-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}
.key {
  height: 100rpx;
  border-radius: 28rpx;
  background: var(--c-bg);
  display: flex;
  align-items: center;
  justify-content: center;
}
.keypad-left .key {
  width: calc((100% - 32rpx) / 3);
}
.keypad-right .key {
  width: 100%;
}
.key-pressed {
  background: var(--c-key-press);
}
.key-text {
  font-size: 40rpx;
  font-weight: 600;
  color: var(--c-ink);
}
.key-text-today {
  font-size: 22rpx;
  color: var(--c-ink2);
  font-weight: 600;
}
.key-text-op {
  font-size: 36rpx;
  color: var(--c-ink);
  font-weight: 600;
}
.save-key {
  width: 100%;
  height: 100rpx;
  border-radius: 28rpx;
  background: linear-gradient(135deg, var(--c-b1), var(--c-b2));
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 16rpx 40rpx var(--c-shadow-brand);
}
.save-text {
  font-size: 30rpx;
  font-weight: 700;
  color: #ffffff;
}
</style>
