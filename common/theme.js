// 配色与视觉常量（与 Expo 原型一致）
export const colors = {
  bg: "#F4F6F8",
  card: "#FFFFFF",
  ink: "#1A1D1F",
  ink2: "#6B7280",
  ink3: "#9CA3AF",
  line: "#EDEFF2",
  primary: "#12B981",
  primaryDark: "#0D9E6D",
  income: "#F97316",
  expense: "#1A1D1F",
  danger: "#E5484D",
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

// 渐变对（图标方块 / 卡片背景用）
export const GRADIENTS = {
  food: ["#FBBF24", "#F97316"],
  traffic: ["#60A5FA", "#2563EB"],
  car: ["#3B82F6", "#1D4ED8"],
  shopping: ["#F472B6", "#DB2777"],
  housing: ["#A78BFA", "#7C3AED"],
  fun: ["#2DD4BF", "#0D9488"],
  health: ["#F87171", "#DC2626"],
  edu: ["#818CF8", "#4F46E5"],
  salary: ["#34D399", "#059669"],
  gift: ["#FBBF24", "#D97706"],
  other: ["#9CA3AF", "#4B5563"],
  cash: ["#FBBF24", "#F97316"],
  bank: ["#60A5FA", "#2563EB"],
  wechat: ["#34D399", "#059669"],
  alipay: ["#6BB3FF", "#0B6DE0"],
  credit: ["#A78BFA", "#7C3AED"],
};

export const FAMILY_COLORS = [
  "#12B981",
  "#EC4899",
  "#3B82F6",
  "#F59E0B",
  "#8B5CF6",
  "#14B8A6",
  "#EF4444",
  "#6366F1",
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
  cash: "#F59E0B",
  bank: "#3B82F6",
  wechat: "#12B981",
  alipay: "#1677FF",
  credit: "#A78BFA",
};
