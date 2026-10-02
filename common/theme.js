// 配色与视觉常量（多巴胺亮色风 · 与 Penpot 设计稿一致）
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
