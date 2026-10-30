// 二维码导入导出：紧凑数据码的编解码（纯 JS，App/H5/小程序通用，无平台 API 依赖）
//
// 数据码结构（UTF-8 文本 → base64url 编码，全 ASCII，便于放进二维码与链接）
// ===================== 换肤说明见 common/theme.js =====================
//
// 单张码（SJQ1）：
//   SJQ1                      ← 格式标识（版本 1）
//   2026-08                   ← 所属月份
//   M:我|老婆                  ← 记账人表（| 分隔，按出现顺序编号）
//   10,e,25,1,餐饮             ← 账单行：日,类型(e支出/i收入),金额,记账人序号,备注
//
// 分片码（SJQ2，账本较大时自动拆分）：
//   SJQ2
//   2026-08
//   1|3                       ← 第 1 张 / 共 3 张
//   M:我|老婆
//   10,e,25,1,餐饮
//
// 扫描端按「月份+总片数」把多张码拼回一份完整账本，再走统一合并流程。

// 生成二维码链接时使用的站点地址（部署到其他域名时改这里）
export const QR_IMPORT_BASE = "https://suishouji-74e.pages.dev/";

// 安卓 App 自定义协议（manifest.json 中 app-plus.distribute.android.schemes 注册同名值）
export const APP_SCHEME = "suishouji";

// 数据码长度阈值：超过 WARN 提示扫码吃力；超过 MAX 二维码装不下，引导改用文件/剪贴板
export const QR_PAYLOAD_WARN = 1500;
export const QR_PAYLOAD_MAX = 2600;

// 单张二维码的最大笔数：实测 25 笔 ≈ 89 模块（手机上每模块 3.5px，好扫）；
// 超过 50 笔模块数 125、每模块不足 2.5px，安卓扫码器会缩小取景框导致扫不动。
// 大账本按此上限自动拆成多张码（分片），逐张扫完自动合并。
export const QR_CHUNK_ROWS = 25;
// 分片编号格式：SJQ2 / 月份 / 分片i / 总数n / 记账人表 / 账单行
const CHUNK_TAG = "SJQ2";

function round2(n) {
  return Math.round(n * 100) / 100;
}

/* ---------- UTF-8 ↔ 字节 ---------- */
function utf8Encode(str) {
  const out = [];
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (c < 0x80) {
      out.push(c);
    } else if (c < 0x800) {
      out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
      const c2 = str.charCodeAt(i + 1);
      if (c2 >= 0xdc00 && c2 <= 0xdfff) {
        const cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
        i++;
        continue;
      }
      out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    } else {
      out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
  }
  return out;
}

function utf8Decode(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i];
    if (b < 0x80) {
      out += String.fromCharCode(b);
      i++;
    } else if (b >= 0xc0 && b < 0xe0 && i + 1 < bytes.length) {
      out += String.fromCharCode(((b & 0x1f) << 6) | (bytes[i + 1] & 63));
      i += 2;
    } else if (b >= 0xe0 && b < 0xf0 && i + 2 < bytes.length) {
      out += String.fromCharCode(((b & 0x0f) << 12) | ((bytes[i + 1] & 63) << 6) | (bytes[i + 2] & 63));
      i += 3;
    } else if (b >= 0xf0 && i + 3 < bytes.length) {
      let cp = ((b & 0x07) << 18) | ((bytes[i + 1] & 63) << 12) | ((bytes[i + 2] & 63) << 6) | (bytes[i + 3] & 63);
      cp -= 0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
      i += 4;
    } else {
      // 非法字节：跳过，避免死循环
      i++;
    }
  }
  return out;
}

/* ---------- base64url（无填充） ---------- */
const B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const B64_MAP = (() => {
  const m = {};
  for (let i = 0; i < B64_CHARS.length; i++) m[B64_CHARS[i]] = i;
  return m;
})();

function bytesToBase64Url(bytes) {
  let out = "";
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out += B64_CHARS[(n >> 18) & 63] + B64_CHARS[(n >> 12) & 63] + B64_CHARS[(n >> 6) & 63] + B64_CHARS[n & 63];
  }
  const rem = bytes.length - i;
  if (rem === 1) {
    const n = bytes[i] << 16;
    out += B64_CHARS[(n >> 18) & 63] + B64_CHARS[(n >> 12) & 63];
  } else if (rem === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8);
    out += B64_CHARS[(n >> 18) & 63] + B64_CHARS[(n >> 12) & 63] + B64_CHARS[(n >> 6) & 63];
  }
  return out;
}

function base64UrlToBytes(s) {
  const clean = String(s).replace(/[^A-Za-z0-9_-]/g, "");
  const out = [];
  let acc = 0;
  let bits = 0;
  for (const ch of clean) {
    const v = B64_MAP[ch];
    if (v === undefined) continue;
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((acc >> bits) & 0xff);
    }
  }
  return out;
}

/* ---------- 数据码编码 / 解码 ---------- */

// rows：与 CSV 导出的行结构一致 { date, type, amount, member, note }
export function encodeMonthPayload(month, rows) {
  const memberNames = [];
  const body = [];
  for (const r of rows) {
    const name = r.member || "";
    let idx = "";
    if (name) {
      let i = memberNames.indexOf(name);
      if (i < 0) {
        memberNames.push(name);
        i = memberNames.length - 1;
      }
      idx = String(i);
    }
    const day = String(r.date || r.entryDate || "").slice(8, 10);
    const type = r.type === "income" ? "i" : "e";
    const amt = String(round2(Number(r.amount) || 0));
    // 备注取行内剩余部分可含逗号；清洗换行与表分隔符（| 仅用于记账人表）
    const note = String(r.note == null ? "" : r.note).replace(/[\r\n|]/g, " ");
    body.push([day, type, amt, idx, note].join(","));
  }
  const lines = ["SJQ1", month, "M:" + memberNames.join("|")].concat(body);
  return bytesToBase64Url(utf8Encode(lines.join("\n")));
}

// 把该月账单编码为若干张数据码（每张 ≤QR_CHUNK_ROWS 笔，保证二维码模块数够少、好扫）
// 返回 [{ index, total, rows, payload }]；单张装得下时 total=1（仍用 SJQ1 格式，兼容旧版导入）
export function encodeMonthChunks(month, rows) {
  const list = Array.isArray(rows) ? rows : [];
  if (!list.length) return [];
  const size = Math.max(1, QR_CHUNK_ROWS);
  const groups = [];
  for (let i = 0; i < list.length; i += size) groups.push(list.slice(i, i + size));
  if (groups.length === 1) {
    return [{ index: 1, total: 1, rows: groups[0], payload: encodeMonthPayload(month, groups[0]) }];
  }
  return groups.map((group, i) => ({
    index: i + 1,
    total: groups.length,
    rows: group,
    payload: encodeChunkPayload(month, i + 1, groups.length, group),
  }));
}

// 分片数据码编码（SJQ2）：单张内容小、二维码版本低
export function encodeChunkPayload(month, index, total, rows) {
  const memberNames = [];
  const body = [];
  for (const r of rows) {
    const name = r.member || "";
    let idx = "";
    if (name) {
      let i = memberNames.indexOf(name);
      if (i < 0) {
        memberNames.push(name);
        i = memberNames.length - 1;
      }
      idx = String(i);
    }
    const day = String(r.date || r.entryDate || "").slice(8, 10);
    const type = r.type === "income" ? "i" : "e";
    // 金额去掉无意义尾零（31.5 而非 31.50），进一步压缩体积
    const amt = String(Number(round2(Number(r.amount) || 0)));
    const note = String(r.note == null ? "" : r.note).replace(/[\r\n|]/g, " ");
    body.push([day, type, amt, idx, note].join(","));
  }
  const lines = [CHUNK_TAG, month, `${index}|${total}`, "M:" + memberNames.join("|")].concat(body);
  return bytesToBase64Url(utf8Encode(lines.join("\n")));
}

// 解码数据码：自动识别单张（SJQ1）与分片（SJQ2）
// 返回 { month, rows, chunk: {index,total} | null }
export function decodeMonthPayload(payload) {
  let text;
  try {
    text = utf8Decode(base64UrlToBytes(payload));
  } catch (e) {
    return null;
  }
  const lines = text.split("\n");
  const tag = lines.length ? lines[0].trim() : "";
  if (tag !== "SJQ1" && tag !== CHUNK_TAG) return null;
  if (lines.length < 3) return null;
  const month = lines[1].trim();
  if (!/^\d{4}-\d{2}$/.test(month)) return null;
  // 当月真实天数：拦截 2026-02-31 这类非法日期行（否则落库后日历页永远不显示）
  const yy = Number(month.slice(0, 4));
  const mm = Number(month.slice(5, 7));
  if (!(mm >= 1 && mm <= 12)) return null;
  const maxDay = new Date(yy, mm, 0).getDate();
  // SJQ2 第 3 行是 "分片号|总片数"，SJQ1 第 3 行是记账人表
  let chunk = null;
  let memberLine = lines[2];
  let bodyStart = 3;
  if (tag === CHUNK_TAG) {
    const m = lines[2].match(/^(\d+)\|(\d+)$/);
    if (!m) return null;
    chunk = { index: Number(m[1]), total: Number(m[2]) };
    if (!(chunk.index >= 1 && chunk.total >= 1 && chunk.index <= chunk.total)) return null;
    memberLine = lines[3] || "";
    bodyStart = 4;
  }
  const members = memberLine.indexOf("M:") === 0 ? memberLine.slice(2).split("|").filter((x) => x !== "") : [];
  const rows = [];
  for (let i = bodyStart; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const parts = line.split(",");
    if (parts.length < 4) continue;
    const day = parseInt(parts[0], 10);
    const amount = parseFloat(parts[2]);
    const mi = parts[3] === "" ? -1 : parseInt(parts[3], 10);
    if (!(day >= 1 && day <= maxDay) || !(amount > 0)) continue;
    rows.push({
      type: parts[1] === "i" ? "income" : "expense",
      amount: round2(amount),
      categoryId: 0,
      accountId: 0,
      familyId: 0,
      member: mi >= 0 && members[mi] ? members[mi] : "",
      note: parts.slice(4).join(","),
      entryDate: month + "-" + String(day).padStart(2, "0"),
    });
  }
  if (!rows.length) return null;
  return { month, rows, chunk };
}

// 从扫码/粘贴的文本中提取数据码：支持 完整链接 / App 直达码 / 裸数据码 / 带壳文本
export function extractPayload(text) {
  if (!text) return null;
  const t = String(text).trim();
  // 安卓 App 直达：suishouji://import?d=<数据码>（容忍前后带说明文字）
  const si = t.search(/suishouji:\/\//i);
  if (si >= 0) {
    const m = t.slice(si).match(/^suishouji:\/\/[^?\s]*\?d=([A-Za-z0-9_-]+)/i);
    return m ? m[1] : null;
  }
  const i = t.indexOf("imps=");
  if (i >= 0) {
    let p = t.slice(i + 5);
    try {
      p = decodeURIComponent(p);
    } catch (e) {
      // 原样使用
    }
    // 只取 base64url 字符集的连续段，截掉尾随的 &、引号、说明文字等
    const m = p.match(/^[A-Za-z0-9_-]+/);
    return m ? m[0] : null;
  }
  // 裸数据码（base64url 字符集，长度足够长才认）
  if (/^[A-Za-z0-9_-]{24,}$/.test(t)) return t;
  return null;
}

// 组装导入链接（二维码内容 / 分享链接共用）
export function buildImportUrl(payload) {
  return QR_IMPORT_BASE + "#/pages/mine/mine?imps=" + payload;
}

// 组装安卓 App 直达码（安卓系统相机扫码 → 直接唤起已安装的 APK；微信扫不支持自定义协议）
export function buildAppLink(payload) {
  return APP_SCHEME + "://import?d=" + payload;
}

/* ---------- App 内 scheme 唤起后的数据码暂存（App.vue 写入，「我的」页消费） ---------- */
let pendingPayload = "";
export function setPendingPayload(p) {
  pendingPayload = p || "";
}
export function consumePendingPayload() {
  const p = pendingPayload;
  pendingPayload = "";
  return p;
}
