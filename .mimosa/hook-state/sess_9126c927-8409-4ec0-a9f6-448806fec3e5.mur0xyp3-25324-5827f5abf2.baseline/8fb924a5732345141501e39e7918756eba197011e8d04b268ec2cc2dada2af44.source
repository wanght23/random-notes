#!/usr/bin/env bash
# =============================================================
# 随手记 Android APK 一键云打包（HBuilderX CLI）
#
# 用法：bash tools/android-pack/build-apk.sh
# 前提：HBuilderX 已安装并登录 DCloud 账号（cli user info 可查看登录状态）
#
# 产物：unpackage/release/apk/*.apk（脚本会打印最新文件名）
# 包名固定 uni.app.UNI6046343：手机上覆盖安装可保留原有账本数据
# =============================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
PROJECT_NAME="$(basename "$ROOT")"
PACK_JSON="$SCRIPT_DIR/pack-android.json"

say()  { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }
die()  { printf '\033[1;31m[x] %s\033[0m\n' "$*" >&2; exit 1; }
winpath() { if command -v cygpath >/dev/null 2>&1; then cygpath -w "$1"; else echo "$1"; fi; }

# 1. 定位 HBuilderX cli
CLI="${HBUILDERX_CLI:-}"
if [ -z "$CLI" ]; then
  for c in "/d/Dev/HBuilderX/cli.exe" "/c/Program Files/HBuilderX/cli.exe" "/d/HBuilderX/cli.exe"; do
    [ -f "$c" ] && CLI="$c" && break
  done
fi
[ -n "$CLI" ] && [ -f "$CLI" ] || die "未找到 HBuilderX cli.exe，请设置 export HBUILDERX_CLI=\"<安装路径>/cli.exe\""
say "HBuilderX CLI：$CLI"

# 2. 登录检查
"$CLI" user info 2>&1 | grep -q "OK" || die "HBuilderX 未登录。请打开 HBuilderX 登录 DCloud 账号后重试"

# 3. 确保项目已打开
"$CLI" project open --path "$(winpath "$ROOT")" >/dev/null 2>&1 || true

# 4. 云打包
say "提交 Android 云打包（约 3~8 分钟，请保持 HBuilderX 运行）"
"$CLI" pack --config "$(winpath "$PACK_JSON")" || die "打包失败：请检查 HBuilderX 是否运行、登录是否有效、今日免费打包次数是否用完"

# 5. 定位产物
say "打包完成，最新 APK："
find "$ROOT/unpackage/release/apk" -name "*.apk" -printf "%T@ %p\n" 2>/dev/null | sort -rn | head -3 | cut -d' ' -f2-
cat <<'EOF'

下一步：把最新 APK 传到安卓手机安装（覆盖安装可保留原数据）；
首次扫码导入：打开随手记 → 我的 → 导入账本 → 扫二维码导入。
EOF
