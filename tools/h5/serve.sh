#!/usr/bin/env bash
# =============================================================
# 随手记 H5 局域网部署脚本 —— iPhone「添加到主屏幕」方案的本地模式
#
# 用法：
#   1. 先构建 H5（两种方式任选）：
#      · HBuilderX 菜单：发行 → 网站-PC Web或手机H5
#      · 或命令行：D:\Dev\HBuilderX\cli.exe publish web --project "D:\IdeaProjects\VB\suishouji-uniapp"
#   2. bash tools/h5/serve.sh [端口，默认 8080]
#   3. 手机与电脑连同一 WiFi，Safari 打开脚本输出的网址
#      → 分享(□↑) → 添加到主屏幕（像 App 一样全屏使用，零证书零签名）
#
# 注意：Windows 防火墙首次弹窗时点「允许访问」。
# =============================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
PORT="${1:-8080}"

say()  { printf '\033[1;32m==> %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m[!] %s\033[0m\n' "$*"; }
die()  { printf '\033[1;31m[x] %s\033[0m\n' "$*" >&2; exit 1; }

# HBuilderX 5.x 产物目录为 build/web，旧版本为 build/h5
if [ -f "$ROOT/unpackage/dist/build/web/index.html" ]; then
  H5_DIR="$ROOT/unpackage/dist/build/web"
elif [ -f "$ROOT/unpackage/dist/build/h5/index.html" ]; then
  H5_DIR="$ROOT/unpackage/dist/build/h5"
else
  die "未找到 H5 产物。请先构建：HBuilderX 菜单 发行 → 网站-PC Web或手机H5，
    或执行：\"D:\\Dev\\HBuilderX\\cli.exe\" publish web --project \"$ROOT\""
fi
say "H5 目录：$H5_DIR"

# 找出本机局域网 IPv4，提示手机访问哪个地址
say "本机局域网地址（手机与电脑需同一 WiFi，Safari 访问任一 IPv4 地址）："
ipconfig 2>/dev/null | grep -i "IPv4" | grep -oE "[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+" | while read -r ip; do
  echo "    http://$ip:$PORT/"
done

say "启动静态服务器（端口 $PORT）。停止服务按 Ctrl+C；Windows 防火墙首次弹窗点「允许访问」"
say "手机 Safari 打开地址后：分享(□↑) → 添加到主屏幕 → 完成"
H5_DIR_WIN="$(cygpath -w "$H5_DIR" 2>/dev/null || echo "$H5_DIR")"
exec python -m http.server "$PORT" --bind 0.0.0.0 --directory "$H5_DIR_WIN"
