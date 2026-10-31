// 通用格式化工具（与 Expo 版 utils/format.ts 一致）
// 注意：不能用 toLocaleString(n, {fractionDigits}) —— 部分安卓 WebView 的 Intl
// 实现不完整会忽略小数位参数，把浮点尾数（如 6374.700000000001）原样显示出来。
export function fmtMoney(n) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  const sign = v < 0 ? "-" : "";
  const [int, dec] = Math.abs(v).toFixed(2).split(".");
  return sign + int.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + dec;
}

// 金额统一保留两位小数（输入框/导入/远程数据的落库口径）
export function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function currentMonth() {
  return today().slice(0, 7);
}

export function monthLabel(month) {
  const m = month.split("-")[1];
  return `${Number(m)}月`;
}

export function formatDateCN(date) {
  const parts = date.split("-");
  return `${Number(parts[1])}月${Number(parts[2])}日`;
}

export function weekdayCN(date) {
  const y = Number(date.split("-")[0]);
  const m = Number(date.split("-")[1]);
  const d = Number(date.split("-")[2]);
  const w = ["日", "一", "二", "三", "四", "五", "六"][new Date(y, m - 1, d).getDay()];
  return `周${w}`;
}

// CSV 转义
function csvCell(v) {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// 生成 CSV 文本（含表头，便于家人互相导入）
export function entriesToCSV(rows) {
  const header = ["日期", "类型", "金额", "分类", "账户", "记账人", "备注"];
  const lines = rows.map((r) =>
    [r.date, r.type === "expense" ? "支出" : "收入", r.amount, r.category, r.account, r.member, r.note]
      .map(csvCell)
      .join(",")
  );
  return [header.join(","), ...lines].join("\n");
}

// 解析单行 CSV：支持引号包裹字段、双引号转义、字段内逗号（与 csvCell 的转义规则对应）
function parseCSVLine(line) {
  const cols = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cols.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  cols.push(cur);
  return cols;
}

// 日期规范化：2026/9/1、2026-9-1 → 2026-09-01（与账本存储格式一致，保证去重能命中）
function normalizeDate(s) {
  const m = String(s).trim().match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (!m) return "";
  return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
}

// 解析家人导出的 CSV（与 entriesToCSV 格式对应）
export function parseEntriesCSV(text) {
  const lines = String(text)
    .replace(/^\uFEFF/, "") // 去掉文件导出时写入的 BOM
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const out = [];
  for (const line of lines) {
    const cols = parseCSVLine(line).map((c) => c.trim());
    // 跳过表头（首列"日期"）与列数不足的行
    if (cols.length < 7 || cols[0] === "日期") continue;
    const [dateStr, typeCN, amountStr, category, account, member, note] = cols;
    const entryDate = normalizeDate(dateStr);
    const amount = parseFloat(amountStr);
    if (!entryDate || isNaN(amount) || amount <= 0) continue;
    out.push({
      type: typeCN === "收入" ? "income" : "expense",
      amount,
      category: category || "", // 分类/账户名，由调用方按名称匹配本地项（未匹配归"其他"/第一个账户）
      account: account || "",
      categoryId: 0, // 由调用方映射为本地分类 id
      accountId: 0,
      familyId: 0,
      member: member || "", // 记账人姓名，由调用方按姓名匹配本地家庭成员
      note: note || "",
      entryDate,
    });
  }
  return out;
}
