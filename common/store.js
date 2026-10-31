// 全局记账 store（Vue3 reactive 单例，数据持久化到本地存储）
// 替代 Expo 版的 zustand + expo-sqlite：数据结构一致，API 保持同名
import { reactive } from "vue";
import { today } from "./format";
import { logError } from "./logger";

const DATA_KEY = "suishouji-data";

function nowISO() {
  return new Date().toISOString();
}

function nextId(arr) {
  return arr.reduce((m, x) => Math.max(m, x.id), 0) + 1;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

// 按日期倒序（同日按 id 倒序），保证"连续相同日期"分组正确
function sortEntriesDesc(arr) {
  arr.sort((a, b) =>
    a.entryDate === b.entryDate ? b.id - a.id : a.entryDate < b.entryDate ? 1 : -1
  );
  return arr;
}

// 统计口径：按"分"做整数累加再转回元，避免 86 笔浮点累加出现
// 6374.700000000001 这类尾数（显示层 fmtMoney 已兜底，这里从源头保证准确）
function calcStats(entries) {
  let expenseCents = 0;
  let incomeCents = 0;
  for (const e of entries) {
    const cents = Math.round(e.amount * 100);
    if (e.type === "expense") expenseCents += cents;
    else incomeCents += cents;
  }
  const expense = expenseCents / 100;
  const income = incomeCents / 100;
  return { expense, income, balance: Math.round((income - expense) * 100) / 100 };
}

// 默认种子数据：家庭成员、分类、账户（与 Expo 版 schema.ts 一致）
const SEED = {
  families: [
    { name: "我", relation: "本人", color: "#8A63FF", isSelf: true },
    { name: "老婆", relation: "配偶", color: "#FF6FB5", isSelf: false },
  ],
  categories: [
    // 支出（默认仅四类）
    { name: "餐饮", type: "expense", icon: "food", color: "#FFB347", sortOrder: 1, isCustom: false },
    { name: "购物", type: "expense", icon: "shopping", color: "#FF8FB2", sortOrder: 2, isCustom: false },
    { name: "车辆", type: "expense", icon: "car", color: "#5B8DEF", sortOrder: 3, isCustom: false },
    { name: "其他", type: "expense", icon: "other", color: "#8A84A3", sortOrder: 4, isCustom: false },
    // 收入
    { name: "工资", type: "income", icon: "salary", color: "#4ADE80", sortOrder: 1, isCustom: false },
    { name: "奖金", type: "income", icon: "gift", color: "#FFD166", sortOrder: 2, isCustom: false },
    { name: "其他收入", type: "income", icon: "other", color: "#8A84A3", sortOrder: 3, isCustom: false },
  ],
  accounts: [
    { name: "现金", type: "cash", color: "#FFB347", balance: 0 },
    { name: "银行卡", type: "bank", color: "#5B8DEF", balance: 0 },
    { name: "微信", type: "wechat", color: "#4ADE80", balance: 0 },
    { name: "支付宝", type: "alipay", color: "#6BB3FF", balance: 0 },
  ],
};

export const store = reactive({
  ready: false,
  // 数据结构版本：v2 起迁移（分类精简/默认分类补齐）只在升级时执行一次
  schemaVersion: 2,
  // 我的资料（首页头像、我的页展示、"记一笔"默认记账人）
  profile: {
    nickname: "小账",
    avatarChar: "账",
    avatarColor: "#8A63FF",
    defaultFamilyId: 1,
  },
  families: [],
  categories: [],
  accounts: [],
  budgets: [],
  totalBudgets: {},
  entries: [],
  currentMonth: today().slice(0, 7),
  lastSyncAt: null,

  // 当月账单（entries 为全量，所有"本月"口径统一走这里）
  get monthEntries() {
    return this.entries.filter((e) => e.entryDate.startsWith(this.currentMonth));
  },

  // 本月统计（computed getter，自动缓存）
  get stats() {
    return calcStats(this.monthEntries);
  },

  // 本月总预算（按月份记录）
  get totalBudget() {
    return this.totalBudgets[this.currentMonth] || 0;
  },

  /* ---------- 初始化 / 持久化 ---------- */
  init() {
    try {
    const saved = uni.getStorageSync(DATA_KEY);
    if (saved && saved.families && saved.families.length) {
      this.families = saved.families || [];
      this.categories = saved.categories || [];
      this.accounts = saved.accounts || [];
      this.budgets = saved.budgets || [];
      this.totalBudgets = saved.totalBudgets || {};
      // 旧版分类预算：归并为本月总预算
      if (!this.totalBudgets[this.currentMonth] && this.budgets.length) {
        this.totalBudgets[this.currentMonth] = this.budgets.reduce((sum, b) => sum + b.amount, 0);
      }
      this.budgets = [];
      this.entries = saved.entries || [];
      sortEntriesDesc(this.entries);
      // currentMonth 不持久化：跨月启动必须回到当月，否则首页/统计/预算停留在旧月份
      this.currentMonth = today().slice(0, 7);
      // 兼容旧数据：补默认 profile
      this.profile = Object.assign(
        { nickname: "小账", avatarChar: "账", avatarColor: "#8A63FF", defaultFamilyId: 1 },
        saved.profile || {}
      );
      const me = this.families.find((f) => f.isSelf);
      if (me && !this.families.some((f) => f.id === this.profile.defaultFamilyId)) {
        this.profile.defaultFamilyId = me.id;
      }
      this.lastSyncAt = saved.lastSyncAt || null;
      this.schemaVersion = saved.schemaVersion || 1;
      // 账户种子数据修正（必须放在 entries 加载之后：其内部 save() 不能在账单未装载时落盘）
      this.zeroSeedAccountBalances();
      // 分类精简：只在 v1 → v2 升级时执行一次；每次启动都跑会把用户删除的默认分类"复活"
      if (this.schemaVersion < 2) {
        this.schemaVersion = 2;
        this.migrateDefaultCategories(); // 内部会 save()
      }
      // v2 -> v3：多巴胺配色刷新（仅默认分类；用户自建分类与自选颜色不动）
      if (this.schemaVersion < 3) {
        const CAT_COLORS = { 餐饮: "#FFB347", 购物: "#FF8FB2", 车辆: "#5B8DEF", 其他: "#8A84A3", 工资: "#4ADE80", 奖金: "#FFD166", 其他收入: "#8A84A3" };
        for (const c of this.categories) {
          if (!c.isCustom && CAT_COLORS[c.name]) c.color = CAT_COLORS[c.name];
        }
        if (this.profile.avatarColor === "#12B981") this.profile.avatarColor = "#8A63FF";
        this.schemaVersion = 3;
        this.save();
      }
    } else {
      this.families = SEED.families.map((f, i) => ({ id: i + 1, createdAt: nowISO(), ...f }));
      this.categories = SEED.categories.map((c, i) => ({ id: i + 1, createdAt: nowISO(), ...c }));
      this.accounts = SEED.accounts.map((a, i) => ({ id: i + 1, createdAt: nowISO(), ...a }));
      this.budgets = [];
      this.totalBudgets = {};
      this.entries = [];
      this.schemaVersion = 2;
      this.profile.defaultFamilyId = this.families.find((f) => f.isSelf).id;
      this.save();
    }
    this.ready = true;
    } catch (err) {
      logError("store.init", err);
      this.ready = true;
    }
  },

  save() {
    try {
      uni.setStorageSync(DATA_KEY, {
        profile: this.profile,
        lastSyncAt: this.lastSyncAt,
        schemaVersion: this.schemaVersion,
        families: this.families,
        categories: this.categories,
        accounts: this.accounts,
        budgets: this.budgets,
        totalBudgets: this.totalBudgets,
        entries: this.entries,
      });
    } catch (e) {
      console.error("[store] 保存失败:", e);
      logError("store.save", e);
      throw e; // 持久化失败必须上抛（WRITE_ACTIONS 记录并向上抛，避免静默丢数据）
    }
  },

  // 把旧版系统分类归并到新版默认分类，并补齐缺失的默认分类（保留自建分类与用户数据）
  migrateDefaultCategories() {
    const DEF = [
      { name: "餐饮", type: "expense", icon: "food", color: "#FFB347" },
      { name: "购物", type: "expense", icon: "shopping", color: "#FF8FB2" },
      { name: "车辆", type: "expense", icon: "car", color: "#5B8DEF" },
      { name: "其他", type: "expense", icon: "other", color: "#8A84A3" },
      { name: "工资", type: "income", icon: "salary", color: "#4ADE80" },
      { name: "奖金", type: "income", icon: "gift", color: "#FFD166" },
      { name: "其他收入", type: "income", icon: "other", color: "#8A84A3" },
    ];
    const validExpense = new Set(["餐饮", "购物", "车辆", "其他"]);
    const validIncome = new Set(["工资", "奖金", "其他收入"]);

    // 1) 先补齐缺失的默认分类（保证"其他"/"其他收入"存在，供下一步归并兜底），并按默认顺序重排非自建分类
    const byName = new Map(this.categories.map((c) => [c.name, c]));
    const defaults = [];
    let nextCatId = nextId(this.categories); // 循环内 this.categories 不变，id 需本地自增避免重复
    for (const d of DEF) {
      let cat = byName.get(d.name);
      if (!cat) {
        cat = { id: nextCatId++, ...d, sortOrder: defaults.length + 1, isCustom: false, createdAt: nowISO() };
      } else {
        cat.icon = cat.icon || d.icon;
        cat.color = cat.color || d.color;
      }
      defaults.push(cat);
    }
    const defaultIds = new Set(defaults.map((c) => c.id));
    const custom = this.categories.filter((c) => c.isCustom);
    const otherNonCustom = this.categories.filter((c) => !c.isCustom && !defaultIds.has(c.id));
    this.categories = [...defaults, ...custom, ...otherNonCustom];

    // 2) 移除旧版系统分类，账单归并到其他/其他收入
    const removed = this.categories.filter(
      (c) => !c.isCustom && !(c.type === "expense" ? validExpense.has(c.name) : validIncome.has(c.name))
    );
    for (const c of removed) {
      const fallback = this.categories.find(
        (x) => x.type === c.type && (c.type === "expense" ? x.name === "其他" : x.name === "其他收入") && x.id !== c.id
      );
      if (fallback) {
        this.entries.forEach((e) => {
          if (e.categoryId === c.id) e.categoryId = fallback.id;
        });
      }
      this.budgets = this.budgets.filter((b) => b.categoryId !== c.id);
    }
    const removedIds = new Set(removed.map((c) => c.id));
    this.categories = this.categories.filter((c) => !removedIds.has(c.id));

    this.save();
  },

  // 账户默认项修正：去掉特定银行名，并把旧版种子随机余额清为 0（自定义余额不动）
  zeroSeedAccountBalances() {
    let changed = false;
    // 1) 名称修正：工商银行卡 → 银行卡
    for (const a of this.accounts) {
      if (a.name === "工商银行卡") {
        a.name = "银行卡";
        changed = true;
      }
    }
    // 2) 旧版种子余额清 0（仅命中旧值才清）
    const OLD = { 现金: 4562.8, 银行卡: 15324.5, 微信: 3986.2, 支付宝: 5103.9 };
    for (const a of this.accounts) {
      if (OLD[a.name] !== undefined && a.balance === OLD[a.name]) {
        a.balance = 0;
        changed = true;
      }
    }
    if (changed) this.save();
  },

  setMonth(month) {
    this.currentMonth = month;
    this.save();
  },

  updateProfile(patch) {
    Object.assign(this.profile, patch);
    this.save();
  },

  // 导出全部数据（云同步数据包格式，common/sync.js 使用）
  serialize() {
    return {
      app: "suishouji",
      version: 1,
      exportedAt: nowISO(),
      profile: this.profile,
      families: this.families,
      categories: this.categories,
      accounts: this.accounts,
      budgets: this.budgets,
      totalBudgets: this.totalBudgets,
      entries: this.entries,
    };
  },

  // 合并远端数据包（云同步/多设备合并）
  // 策略：成员/分类/账户先按 名称(+类型) 匹配本机项（视为同一项，保留本机内容）；
  //      匹配不到时若 id 未占用直接并入，id 冲突则给远端项重新分配 id，并把远端账单的
  //      categoryId/accountId/familyId 一并重映射——两台设备的种子 id 相同但指向的项可能
  //      不同，直接按 id 并集会让合并后的账单挂到错误的分类/账户上。账单按自然键去重。
  mergeRemote(remote) {
    const remap = { families: new Map(), categories: new Map(), accounts: new Map() };
    const matchers = {
      families: (l, r) => l.name === r.name,
      categories: (l, r) => l.name === r.name && l.type === r.type,
      accounts: (l, r) => l.name === r.name && l.type === r.type,
    };
    for (const key of ["families", "categories", "accounts"]) {
      for (const r of remote[key] || []) {
        const same = this[key].find((l) => matchers[key](l, r));
        if (same) {
          remap[key].set(r.id, same.id);
        } else if (!this[key].some((l) => l.id === r.id)) {
          this[key].push(r);
          remap[key].set(r.id, r.id);
        } else {
          const nid = nextId(this[key]);
          this[key].push({ ...r, id: nid });
          remap[key].set(r.id, nid);
        }
      }
    }
    // 总预算：远端有而本机没设的月份，补上（远端值统一按两位精度归一）
    for (const m of Object.keys(remote.totalBudgets || {})) {
      if (!this.totalBudgets[m]) this.totalBudgets[m] = round2(remote.totalBudgets[m]);
    }
    // 旧版分类预算：重映射分类 id 后并入
    for (const b of remote.budgets || []) {
      const cid = remap.categories.get(b.categoryId);
      if (cid !== undefined && !this.budgets.some((l) => l.id === b.id)) {
        this.budgets.push({ ...b, amount: round2(b.amount), categoryId: cid });
      }
    }
    let addedEntries = 0;
    for (const r of remote.entries || []) {
      // 防御：跳过缺字段/非法的远端账单
      if (!r || !["expense", "income"].includes(r.type) || !(r.amount > 0) || !r.entryDate) continue;
      const dup = this.entries.find(
        (e) =>
          e.type === r.type &&
          e.amount === r.amount &&
          e.note === r.note &&
          e.entryDate === r.entryDate &&
          (e.familyId || 0) === (r.familyId || 0)
      );
      if (dup) continue;
      const ent = {
        ...r,
        amount: round2(r.amount),
        categoryId: remap.categories.has(r.categoryId) ? remap.categories.get(r.categoryId) : r.categoryId,
        accountId: remap.accounts.has(r.accountId) ? remap.accounts.get(r.accountId) : r.accountId,
        familyId: remap.families.has(r.familyId) ? remap.families.get(r.familyId) : r.familyId,
      };
      // 跨设备合并：远端 id 与本机冲突时重新分配，避免重复 id 引起误删
      if (this.entries.some((e) => e.id === ent.id)) ent.id = nextId(this.entries);
      this.entries.push(ent);
      addedEntries++;
    }
    sortEntriesDesc(this.entries);
    this.save();
    return { addedEntries };
  },

  /* ---------- 家庭成员 ---------- */
  addFamily(name, relation, color) {
    this.families.push({ id: nextId(this.families), name, relation, color, isSelf: false, createdAt: nowISO() });
    this.save();
  },

  removeFamily(id) {
    const me = this.families.find((f) => f.isSelf);
    if (me && id === me.id) return false; // 本人不可删除
    // 该成员账单归入本人
    if (me) {
      this.entries.forEach((e) => {
        if (e.familyId === id) e.familyId = me.id;
      });
    }
    this.families = this.families.filter((f) => f.id !== id);
    // 被删除的是默认记账人时，回落到"我"
    if (this.profile.defaultFamilyId === id) {
      const me = this.families.find((f) => f.isSelf);
      this.profile.defaultFamilyId = me ? me.id : this.families.length ? this.families[0].id : 1;
    }
    this.save();
    return true;
  },

  /* ---------- 分类 ---------- */
  createCategory(name, type, icon, color) {
    const count = this.categories.filter((c) => c.type === type).length;
    this.categories.push({
      id: nextId(this.categories),
      name,
      type,
      icon,
      color,
      sortOrder: count + 1,
      isCustom: true,
      createdAt: nowISO(),
    });
    this.save();
  },

  removeCategory(id) {
    const cat = this.categories.find((c) => c.id === id);
    if (!cat) return;
    // 该分类账单归入同类型分类（优先"其他"，否则任一同类型，避免悬空引用）
    const fallback =
      this.categories.find((c) => c.type === cat.type && c.name === "其他" && c.id !== id) ||
      this.categories.find((c) => c.type === cat.type && c.id !== id);
    if (fallback) {
      this.entries.forEach((e) => {
        if (e.categoryId === id) e.categoryId = fallback.id;
      });
    }
    // 相关预算删除
    this.budgets = this.budgets.filter((b) => b.categoryId !== id);
    this.categories = this.categories.filter((c) => c.id !== id);
    this.save();
  },

  /* ---------- 账户 ---------- */
  createAccount(name, type, color, balance) {
    this.accounts.push({ id: nextId(this.accounts), name, type, color, balance, createdAt: nowISO() });
    this.save();
  },

  editAccount(id, name, type, color, balance) {
    const acc = this.accounts.find((a) => a.id === id);
    if (!acc) return;
    Object.assign(acc, { name, type, color, balance });
    this.save();
  },

  removeAccount(id) {
    if (this.accounts.length <= 1) return false; // 至少保留一个账户，避免账单失去账户归属
    // 账单归入其余第一个账户
    const fallback = this.accounts.find((a) => a.id !== id);
    if (fallback) {
      this.entries.forEach((e) => {
        if (e.accountId === id) e.accountId = fallback.id;
      });
    }
    this.accounts = this.accounts.filter((a) => a.id !== id);
    this.save();
    return true;
  },

  transfer(fromId, toId, amount) {
    const from = this.accounts.find((a) => a.id === fromId);
    const to = this.accounts.find((a) => a.id === toId);
    if (!from || !to || !(amount > 0)) return;
    // 与 adjustAccount 同样保留两位精度，避免浮点误差在余额上累积
    from.balance = round2(from.balance - amount);
    to.balance = round2(to.balance + amount);
    this.save();
  },

  /* ---------- 预算 ---------- */
  saveBudget(categoryId, amount) {
    const amt = round2(amount);
    const existing = this.budgets.find((b) => b.categoryId === categoryId && b.month === this.currentMonth);
    if (existing) {
      existing.amount = amt;
    } else {
      this.budgets.push({ id: nextId(this.budgets), categoryId, amount: amt, month: this.currentMonth });
    }
    this.save();
  },

  removeBudget(id) {
    this.budgets = this.budgets.filter((b) => b.id !== id);
    this.save();
  },

  setTotalBudget(amount) {
    this.totalBudgets[this.currentMonth] = round2(amount);
    this.save();
  },

  /* ---------- 账单 ---------- */
  // 记账对账户余额的影响（支出减、收入增；保留两位精度）
  adjustAccount(accountId, delta) {
    const acc = this.accounts.find((a) => a.id === accountId);
    if (acc) acc.balance = round2(acc.balance + delta);
  },

  addEntry(e) {
    const entry = { id: nextId(this.entries), createdAt: nowISO(), ...e, amount: round2(e.amount) };
    this.entries.push(entry);
    this.adjustAccount(entry.accountId, entry.type === "expense" ? -entry.amount : entry.amount);
    sortEntriesDesc(this.entries);
    this.save();
  },

  editEntry(id, e) {
    const entry = this.entries.find((x) => x.id === id);
    if (!entry) return;
    // 先回滚旧账对余额的影响，再应用新账
    this.adjustAccount(entry.accountId, entry.type === "expense" ? entry.amount : -entry.amount);
    Object.assign(entry, e);
    this.adjustAccount(e.accountId, e.type === "expense" ? -e.amount : e.amount);
    sortEntriesDesc(this.entries);
    this.save();
  },

  removeEntry(id) {
    const entry = this.entries.find((x) => x.id === id);
    if (entry) this.adjustAccount(entry.accountId, entry.type === "expense" ? entry.amount : -entry.amount);
    this.entries = this.entries.filter((e) => e.id !== id);
    this.save();
  },

  // 导入家人账本（去重键：类型+金额+备注+日期+记账人）
  // 含记账人：同一天、同金额、同备注的两笔不同成员的账单不会被误判为重复（月底合账关键）
  importEntries(rows) {
    let inserted = 0;
    let duplicates = 0;
    for (const raw of rows) {
      if (!raw || !["expense", "income"].includes(raw.type) || !(raw.amount > 0) || !raw.entryDate) continue;
      const r = { ...raw, amount: round2(raw.amount) };
      const dup = this.entries.find(
        (e) =>
          e.type === r.type &&
          e.amount === r.amount &&
          e.note === r.note &&
          e.entryDate === r.entryDate &&
          (e.familyId || 0) === (r.familyId || 0)
      );
      if (dup) {
        duplicates++;
        continue;
      }
      this.entries.push({ id: nextId(this.entries), createdAt: nowISO(), ...r });
      inserted++;
    }
    sortEntriesDesc(this.entries);
    this.save();
    return { inserted, duplicates };
  },
});

// 对数据写入动作统一加 try/catch：异常写入错误日志并继续抛出（上层可捕获提示）
const WRITE_ACTIONS = [
  "addFamily", "removeFamily",
  "createCategory", "removeCategory",
  "createAccount", "editAccount", "removeAccount", "transfer",
  "saveBudget", "removeBudget", "setTotalBudget",
  "addEntry", "editEntry", "removeEntry", "importEntries",
  "setMonth", "updateProfile", "mergeRemote",
];
for (const name of WRITE_ACTIONS) {
  const original = store[name];
  if (typeof original !== "function") continue;
  // 保持同步返回（importEntries/mergeRemote 的统计对象、removeFamily/removeAccount 的布尔），只做错误记录
  store[name] = (...args) => {
    try {
      return original.apply(store, args);
    } catch (err) {
      logError(name, err);
      throw err;
    }
  };
}

export function useBookkeeping() {
  return store;
}
