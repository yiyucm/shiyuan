#!/bin/bash
set -e
cd "$(dirname "$0")"
if [ -z "${KS_PASS:-}" ]; then
  echo "KS_PASS is required for signing the APK" >&2
  exit 1
fi
python3 tools/check_layout_types.py
SDK_ROOT="${ANDROID_SDK_ROOT:-/opt/android-sdk}"
API_LEVEL="${ANDROID_API_LEVEL:-35}"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-17-openjdk-arm64}"
export PATH="$JAVA_HOME/bin:$PATH"
COMPILE_JAR="${COMPILE_JAR:-$SDK_ROOT/platforms/android-$API_LEVEL/android.jar}"
BT="${BUILD_TOOLS:-}"
if [ -z "$BT" ]; then
  if [ -x "$SDK_ROOT/build-tools/35.0.0/aapt2" ] && "$SDK_ROOT/build-tools/35.0.0/aapt2" version >/dev/null 2>&1; then
    BT="$SDK_ROOT/build-tools/35.0.0"
  else
    BT="/usr/lib/android-sdk/build-tools/29.0.3"
  fi
fi
if [ -z "${AAPT_JAR:-}" ]; then
  if [ -f "/usr/lib/android-sdk/platforms/android-23/android.jar" ]; then
    AAPT_JAR="/usr/lib/android-sdk/platforms/android-23/android.jar"
  elif [ -f "$SDK_ROOT/platforms/android-23/android.jar" ]; then
    AAPT_JAR="$SDK_ROOT/platforms/android-23/android.jar"
  else
    AAPT_JAR="$COMPILE_JAR"
  fi
fi
TOOLS_BT="${TOOLS_BUILD_TOOLS:-$SDK_ROOT/build-tools/35.0.0}"
D8_JAR="${D8_JAR:-$TOOLS_BT/lib/d8.jar}"
APKSIGNER_JAR="${APKSIGNER_JAR:-$TOOLS_BT/lib/apksigner.jar}"
LAMBDA_STUBS="${LAMBDA_STUBS:-$TOOLS_BT/core-lambda-stubs.jar}"
OUT=build
rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex"
"$BT/aapt2" compile --dir res -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$AAPT_JAR" --manifest AndroidManifest.xml --java "$OUT/gen" -A assets "$OUT/res.zip"
javac -source 8 -target 8 -encoding UTF-8 -bootclasspath "$COMPILE_JAR:$LAMBDA_STUBS" -d "$OUT/classes" $(find src "$OUT/gen" -name '*.java')
"$JAVA_HOME/bin/java" -cp "$D8_JAR" com.android.tools.r8.D8 --release --lib "$COMPILE_JAR" --min-api 24 --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')
python3 - "$OUT" <<'PY'
import sys, zipfile, os
out=sys.argv[1]
base=os.path.join(out,'base.apk')
final=os.path.join(out,'app-unaligned.apk')
with zipfile.ZipFile(base) as zin, zipfile.ZipFile(final,'w',zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        zout.writestr(item, zin.read(item.filename))
    for n in os.listdir(os.path.join(out,'dex')):
        if n.endswith('.dex'):
            zout.write(os.path.join(out,'dex',n), n)
print('wrote',final)
PY
"$BT/zipalign" -f 4 "$OUT/app-unaligned.apk" "$OUT/app-aligned.apk"
if [ ! -f keystore/shiyuan.jks ]; then
  keytool -genkeypair -keystore keystore/shiyuan.jks -alias shiyuan -keyalg RSA -keysize 2048 -validity 10000 -storepass "$KS_PASS" -keypass "$KS_PASS" -dname "CN=ShiYuan, OU=Personal, O=ShiYuan, L=Local, ST=Local, C=CN" >/dev/null 2>&1
fi
"$JAVA_HOME/bin/java" -jar "$APKSIGNER_JAR" sign --ks keystore/shiyuan.jks --ks-pass "env:KS_PASS" --key-pass "env:KS_PASS" --out "build/拾源-2.0.apk" "$OUT/app-aligned.apk"
echo "APK: $(pwd)/build/拾源-2.0.apk"
