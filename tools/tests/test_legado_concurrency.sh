#!/usr/bin/env bash
# LegadoClient 并发纯 Java 测试：编译真实 LegadoClient.java + 测试 + 最小 org.json 测试桩，
# 用本地 HttpServer 验证 GET 并发/限流、POST 串行、读写互斥与 pushSource 顺序。
# 不依赖 Android SDK / 真机，不构建 APK；需要 JDK（javac / java）。
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TEST_DIR="$ROOT/tools/tests/legado"
STUB_DIR="$ROOT/tools/tests/legado_stub"
SRC="$ROOT/android/src/cn/shiyuan/LegadoClient.java"

find_jdk_tool() {
  local name="$1"
  if command -v "$name" >/dev/null 2>&1; then
    command -v "$name"
    return
  fi
  local candidate
  for candidate in /usr/lib/jvm/*/bin/"$name"; do
    if [ -x "$candidate" ]; then
      echo "$candidate"
      return
    fi
  done
  echo "找不到 $name，请安装 JDK（如 openjdk-17-jdk-headless）" >&2
  exit 1
}

JAVAC="$(find_jdk_tool javac)"
JAVA="$(find_jdk_tool java)"
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT

"$JAVAC" -encoding UTF-8 -d "$OUT" \
  "$STUB_DIR/org/json/JSONObject.java" \
  "$STUB_DIR/org/json/JSONArray.java" \
  "$SRC" \
  "$TEST_DIR/LegadoConcurrencyTest.java"

"$JAVA" -cp "$OUT" cn.shiyuan.LegadoConcurrencyTest
