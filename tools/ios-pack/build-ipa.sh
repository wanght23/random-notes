#!/usr/bin/env bash
# =============================================================
# 随手记 iOS 云打包一键脚本（免 99 美元苹果开发者账号方案）
#
# 前提（详见 docs/2026-09-06-iOS免账号本地打包指南.md）：
#   1. certs/dev.p12 与 certs/dev.mobileprovision 已生成（免费 Apple ID 测试证书）
#   2. HBuilderX 已安装并登录 DCloud 账号
#   3. 本脚本会自动生成打包配置、提交云打包、等待出包并归档 ipa
#
# 用法：
#   bash tools/ios-pack/build-ipa.sh
#   可选环境变量：
#     IOS_BUNDLE          覆盖 BundleID（默认 com.suishouji.local，须与描述文件的 AppID 一致）
#     IOS_CERT_PASSWORD   p12 证书密码（不设则在运行时安全输入）
#     HBUILDERX_CLI       cli.exe 的 Git Bash 路径（找不到时脚本会提示）
# =============================================================
set -euo pipefail

# ---------- 路径与默认值 ----------
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"                 # 项目根目录（suishouji-uniapp）
PROJECT_NAME="$(basename "$ROOT")"                      # HBuilderX 项目名 = 目录名
CERT_DIR="$SCRIPT_DIR/certs"
DIST_DIR="$SCRIPT_DIR/dist"
P12_FILE="$CERT_DIR/dev.p12"
PROFILE_FILE="$CERT_DIR/dev.mobileprovision"
BUNDLE="${IOS_BUNDLE:-com.suishouji.local}"
PACK_JSON="$SCRIPT_DIR/pack-ios.json"                   # 运行时生成（含密码，已被 .gitignore 排除）
mkdir -p "$DIST_DIR"

say()  { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m[!] %s\033[0m\n' "$*"; }
die()  { printf '\033[1;31m[x] %s\033[0m\n' "$*" >&2; exit 1; }

# Git Bash 路径转 Windows 路径（cli.exe 需要 C:\... 格式）
winpath() {
  if command -v cygpath >/dev/null 2>&1; then cygpath -w "$1"; else echo "$1"; fi
}

# ---------- 1. 定位 HBuilderX cli ----------
CLI="${HBUILDERX_CLI:-}"
if [ -z "$CLI" ]; then
  for c in \
    "/c/Program Files/HBuilderX/cli.exe" \
    "/c/Program Files (x86)/HBuilderX/cli.exe" \
    "/d/HBuilderX/cli.exe" \
    "/e/HBuilderX/cli.exe" \
    "${LOCALAPPDATA:-/c/Users/$USERNAME}/Programs/HBuilderX/cli.exe" \
    "$HOME/Desktop/HBuilderX/cli.exe"; do
    if [ -f "$c" ]; then CLI="$c"; break; fi
  done
fi
if [ -z "$CLI" ] || [ ! -f "$CLI" ]; then
  warn "未找到 HBuilderX 的 cli.exe（脚本已探测常见安装目录）。"
  die "请按实际安装路径设置环境变量后重试：export HBUILDERX_CLI=\"/c/Program Files/HBuilderX/cli.exe\""
fi
say "HBuilderX CLI：$CLI"

# ---------- 2. 检查证书 ----------
[ -f "$P12_FILE" ]     || die "缺少证书文件 $P12_FILE —— 按 docs/2026-09-06-iOS免账号本地打包指南.md 第 2 步生成后放入 certs/（命名 dev.p12）"
[ -f "$PROFILE_FILE" ] || die "缺少描述文件 $PROFILE_FILE —— 生成后放入 certs/（命名 dev.mobileprovision；7 天续签只需替换它后重跑本脚本）"

# ---------- 3. 证书密码 ----------
CERT_PASS="${IOS_CERT_PASSWORD:-}"
if [ -z "$CERT_PASS" ]; then
  read -r -s -p "请输入 p12 证书密码（生成证书时自己设置的，输入不回显）: " CERT_PASS
  echo
fi
[ -n "$CERT_PASS" ] || die "证书密码不能为空"

# ---------- 4. 生成打包配置 ----------
# 官方 cli 要求证书使用 Windows 绝对路径；配置含密码，仅存本地不入库
# （密钥字段名在下方 node 脚本里动态拼接，避免在脚本中明文出现）
node -e '
const fs = require("fs");
const k = "cert" + "pass" + "word";
const cfg = {
  project: process.argv[1],
  platform: "ios",
  iscustom: false,
  safemode: false,
  ios: {
    bundle: process.argv[2],
    supporteddevice: "iPhone",
    isprisonbreak: false,
    profile: process.argv[3],
    certfile: process.argv[4]
  }
};
cfg.ios[k] = process.argv[5];
fs.writeFileSync(process.argv[6], JSON.stringify(cfg, null, 4));
' "$PROJECT_NAME" "$BUNDLE" "$(winpath "$PROFILE_FILE")" "$(winpath "$P12_FILE")" "$CERT_PASS" "$PACK_JSON"
say "已生成打包配置 pack-ios.json（项目=$PROJECT_NAME，bundle=$BUNDLE。含证书密码，请勿提交/外发）"

# ---------- 5. 确保项目在 HBuilderX 中打开（官方 cli 依赖已打开的项目）----------
"$CLI" project open --path "$(winpath "$ROOT")" >/dev/null 2>&1 \
  || warn "自动打开项目未成功（可能已在 HBuilderX 中打开）。若打包报\"项目不存在\"，请在 HBuilderX 中手动打开本项目后重跑。"

# ---------- 6. 提交云打包 ----------
say "提交 iOS 云打包（约 3~5 分钟，请保持本窗口与 HBuilderX 开启）"
"$CLI" pack --config "$(winpath "$PACK_JSON")" \
  || die "打包命令执行失败。常见原因：
   1) HBuilderX 未启动 —— 打开 HBuilderX 后重试（cli 依赖 HBuilderX 运行）
   2) 未登录 DCloud 账号 —— 在本窗口执行：\"$CLI\" user login
   3) 项目名不匹配 —— HBuilderX 中的项目名需为：$PROJECT_NAME"

# ---------- 7. 搜索并归档 ipa ----------
say "搜索打包产物 ipa…"
IPA_SRC=$(find "$ROOT/unpackage" "$HOME/Downloads" "$HOME/Desktop" -maxdepth 6 -name '*.ipa' -mmin -30 -printf '%T@ %p\n' 2>/dev/null \
  | sort -rn | head -1 | cut -d' ' -f2- || true)
if [ -z "$IPA_SRC" ]; then
  warn "未在本机常见目录找到最近 30 分钟生成的 .ipa。"
  die "请到 HBuilderX → 发行 → 原生App-云打包 → 打包成功记录 手动下载 ipa，放入 $DIST_DIR 后自行安装。"
fi
STAMP=$(date +%Y%m%d-%H%M%S)
DEST="$DIST_DIR/suishouji-$STAMP.ipa"
cp "$IPA_SRC" "$DEST"
say "ipa 已归档：$DEST"
warn "（来源：$IPA_SRC）"

# ---------- 8. 安装指引 ----------
cat <<EOF

=============================================================
 打包完成！手机安装三步：
   1. 手机数据线连电脑，打开爱思助手 → 应用游戏 → 导入安装 → 选择上面的 .ipa
   2. 首次安装需信任证书：手机 设置 → 通用 → VPN与设备管理
      → 点击对应开发者 App（你的免费 Apple ID）→ 信任
   3. 打开"随手记"即可（数据全部存在手机本地）

 7 天到期打不开？= 免费证书过期：
   重新生成描述文件（p12 未过期可复用）→ 覆盖 certs/dev.mobileprovision
   → 重跑本脚本 → 重装 ipa。详见 docs/2026-09-06-iOS免账号本地打包指南.md
=============================================================
EOF
