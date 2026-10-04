// 配色与视觉常量（多巴胺亮色风 · 与 Penpot 设计稿一致）
//
// 换肤说明：界面颜色统一走 CSS 变量 --c-*，变量值按皮肤定义在 App.vue 全局样式里；
// 页面根节点绑定 skinClass，切皮肤即改变量作用域，全页面即时生效。
// 本文件中的 colors / GRADIENTS / FAMILY_COLORS 等属于「数据色」
// （分类、家庭、账户颜色，存在账本数据里），不随皮肤变化。
import { computed, reactive } from "vue";

export const colors = {
  bg: "#FAF6FF",        // 淡紫白底
  card: "#FFFFFF",
  ink: "#241E3C",       // 主文字（深紫黑）
  ink2: "#8A84A3",      // 次要文字
  ink3: "#B3ABC9",      // 弱化文字
  line: "#EEE9F7",      // 分割线/轨道
  primary: "#7C5CFC",   // 品牌主色（紫）
  primaryDark: "#6A48F0",
  brand1: "#8A63FF",    // 品牌渐变三色
  brand2: "#C86DFF",
  brand3: "#FF8FB2",
  pill: "#F1EBFF",      // 淡紫底（选中/提示）
  income: "#FF8A3D",    // 收入（暖橙）
  expense: "#4E7CFF",   // 支出（蓝紫）
  danger: "#FF5C7A",    // 危险/超支（粉红）
  warn: "#FF9F43",
  ok: "#4ADE80",
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

// 渐变对（图标方块 / 卡片背景用）——糖果色系
export const GRADIENTS = {
  food: ["#FFB347", "#FF7E5F"],
  traffic: ["#4ECDC4", "#2BB3A3"],
  car: ["#5B8DEF", "#3EC5FF"],
  shopping: ["#FF8FB2", "#C86DFF"],
  housing: ["#A78BFA", "#7C5CFC"],
  fun: ["#FF6FB5", "#FF9F43"],
  health: ["#FF7E8A", "#FF5C7A"],
  edu: ["#3EC5FF", "#5B8DEF"],
  salary: ["#4ADE80", "#16A34A"],
  gift: ["#FFD166", "#FF9F43"],
  other: ["#B3ABC9", "#8A84A3"],
  cash: ["#FFB347", "#FF7E5F"],
  bank: ["#5B8DEF", "#3EC5FF"],
  wechat: ["#4ADE80", "#16A34A"],
  alipay: ["#6BB3FF", "#0B6DE0"],
  credit: ["#A78BFA", "#7C5CF0"],
};

// 品牌渐变（结余卡 / 主按钮）
export const BRAND_GRADIENT = ["#8A63FF", "#C86DFF", "#FF8FB2"];

export const FAMILY_COLORS = [
  "#FF6FB5",
  "#7C5CFC",
  "#4ECDC4",
  "#FF9F43",
  "#5B8DEF",
  "#FF7E8A",
  "#4ADE80",
  "#C86DFF",
];

export const RELATIONS = ["配偶", "子女", "父母", "兄弟", "姐妹", "其他"];

export const ACCOUNT_TYPES = [
  { key: "cash", name: "现金" },
  { key: "bank", name: "银行卡" },
  { key: "wechat", name: "微信" },
  { key: "alipay", name: "支付宝" },
  { key: "credit", name: "信用卡" },
];

// 新建账户时按类型取默认色（与默认种子账户配色一致）
export const ACCOUNT_TYPE_COLORS = {
  cash: "#FFB347",
  bank: "#5B8DEF",
  wechat: "#4ADE80",
  alipay: "#6BB3FF",
  credit: "#A78BFA",
};

// ===================== 换肤 =====================
// 皮肤只改外观（App.vue 里的 --c-* 变量 + tabBar 配色/图标），不动账本数据。
const SKIN_KEY = "suishouji-skin";
const TAB_ICONS = ["home", "stats", "budget", "account", "mine"];

export const SKINS = [
  {
    key: "dopamine",
    name: "多巴胺",
    desc: "紫粉糖果 · 明亮轻快（默认）",
    dark: false,
    bg: "#FAF6FF",
    swatch: ["#8A63FF", "#C86DFF", "#FF8FB2", "#7C5CFC"],
    tabbar: { color: "#B3ABC9", selectedColor: "#7C5CFC", bg: "#FFFFFF" },
    statusBarFront: "black",
  },
  {
    key: "dark",
    name: "暗夜黑",
    desc: "深色夜览 · 护眼省电",
    dark: true,
    bg: "#12101C",
    swatch: ["#7B5CFF", "#B15CFF", "#FF7FA8", "#9B7BFF"],
    tabbar: { color: "#6E668B", selectedColor: "#9B7BFF", bg: "#191624" },
    statusBarFront: "white",
  },
  {
    key: "fresh",
    name: "清新绿",
    desc: "初代原版 · 清爽自然",
    dark: false,
    bg: "#F1F7F4",
    swatch: ["#0D9E6D", "#12B981", "#4ED0A0", "#0EA371"],
    tabbar: { color: "#A6BAB1", selectedColor: "#12B981", bg: "#FFFFFF" },
    statusBarFront: "black",
  },
  {
    key: "sakura",
    name: "樱花粉",
    desc: "粉色温柔 · 甜而不腻",
    dark: false,
    bg: "#FFF5F9",
    swatch: ["#FF9BC8", "#FF6FB5", "#FFB37A", "#F0559F"],
    tabbar: { color: "#C9AEBE", selectedColor: "#FF6FB5", bg: "#FFFFFF" },
    statusBarFront: "black",
  },
];

function readSkinKey() {
  try {
    if (typeof uni === "undefined") return SKINS[0].key;
    const k = uni.getStorageSync(SKIN_KEY);
    return SKINS.some((s) => s.key === k) ? k : SKINS[0].key;
  } catch (e) {
    return SKINS[0].key;
  }
}

export const skinState = reactive({ key: readSkinKey() });
export const skinClass = computed(() => "skin-" + skinState.key);
export const currentSkin = computed(
  () => SKINS.find((s) => s.key === skinState.key) || SKINS[0]
);
export const skinName = computed(() => currentSkin.value.name);

// 平台侧生效（tabBar 配色/图标、状态栏、窗口底色）
// App 端走原生 API；H5 端运行时未实现 setTabBarItem/setTabBarStyle，改用
// 「__uniConfig 配置改写（保证重渲染后仍正确）+ 当前 DOM 直改（立即生效）」兜底。
function applyPlatformSkin(skin) {
  const tb = skin.tabbar;
  const hasApi = (fn) => typeof fn === "function";
  try {
    if (hasApi(uni.setTabBarStyle)) {
      uni.setTabBarStyle({
        color: tb.color,
        selectedColor: tb.selectedColor,
        backgroundColor: tb.bg,
        borderStyle: skin.dark ? "black" : "white",
      });
    }
  } catch (e) {}
  if (hasApi(uni.setTabBarItem)) {
    TAB_ICONS.forEach((name, index) => {
      try {
        uni.setTabBarItem({
          index,
          iconPath: `/static/tabbar/${skin.key}/${name}.png`,
          selectedIconPath: `/static/tabbar/${skin.key}/${name}-active.png`,
        });
      } catch (e) {}
    });
  }
  try {
    uni.setNavigationBarColor({
      frontColor: skin.statusBarFront === "white" ? "#ffffff" : "#000000",
      backgroundColor: skin.bg,
    });
  } catch (e) {}
  try {
    if (typeof uni.setBackgroundColor === "function") {
      uni.setBackgroundColor({
        backgroundColor: skin.bg,
        backgroundColorTop: skin.bg,
        backgroundColorBottom: skin.bg,
      });
    }
  } catch (e) {}
  // 浏览器环境（H5）：body 皮肤类 + 主题色 + tabBar 兜底
  try {
    if (typeof document !== "undefined" && document.body) {
      const keep = (document.body.className || "")
        .split(" ")
        .filter((c) => c && c.indexOf("skin-") !== 0);
      keep.push(skinClass.value);
      document.body.className = keep.join(" ");
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", skin.bg);
      applyH5TabBar(skin);
    }
  } catch (e) {}
}

function applyH5TabBar(skin) {
  // 1) 改写运行时配置：tab 切换重渲染后仍用当前皮肤
  try {
    const cfg = typeof window !== "undefined" && window.__uniConfig && window.__uniConfig.tabBar;
    if (cfg && Array.isArray(cfg.list)) {
      cfg.color = skin.tabbar.color;
      cfg.selectedColor = skin.tabbar.selectedColor;
      cfg.backgroundColor = skin.tabbar.bg;
      cfg.list.forEach((item, i) => {
        if (TAB_ICONS[i]) {
          item.iconPath = `/static/tabbar/${skin.key}/${TAB_ICONS[i]}.png`;
          item.selectedIconPath = `/static/tabbar/${skin.key}/${TAB_ICONS[i]}-active.png`;
        }
      });
    }
  } catch (e) {}
  // 2) 直改当前 DOM：立即生效（H5 容器样式不会被配置改写触发重算）
  try {
    const bar = document.querySelector("uni-tabbar .uni-tabbar");
    if (bar) bar.style.backgroundColor = skin.tabbar.bg;
    const border = document.querySelector("uni-tabbar .uni-tabbar-border");
    if (border) {
      border.style.backgroundColor = skin.dark ? "rgba(255, 255, 255, 0.12)" : "rgba(255, 255, 255, 0.33)";
    }
    document.querySelectorAll("uni-tabbar .uni-tabbar__item").forEach((item, i) => {
      if (!TAB_ICONS[i]) return;
      const img = item.querySelector("img");
      const isActive = !!img && (img.getAttribute("src") || "").indexOf("-active") >= 0;
      if (img) {
        img.setAttribute("src", `/static/tabbar/${skin.key}/${TAB_ICONS[i]}${isActive ? "-active" : ""}.png`);
      }
      const label = item.querySelector(".uni-tabbar__label");
      if (label) {
        label.style.color = isActive ? skin.tabbar.selectedColor : skin.tabbar.color;
      }
    });
  } catch (e) {}
}

// 切换皮肤：立即更新响应式类（页面首帧/下一帧即变色），平台侧稍后生效
export function applySkin(key) {
  const skin = SKINS.find((s) => s.key === key) || SKINS[0];
  skinState.key = skin.key;
  try {
    uni.setStorageSync(SKIN_KEY, skin.key);
  } catch (e) {}
  setTimeout(() => applyPlatformSkin(skin), 30);
  return skin;
}

// 供 App 生命周期调用（安卓 WebView 重建/回前台后重新对齐 tabBar 等）
export function reapplyPlatformSkin() {
  applyPlatformSkin(currentSkin.value);
}

export function getSkinKey() {
  return skinState.key;
}
