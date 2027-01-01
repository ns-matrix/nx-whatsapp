#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:?Set ANDROID_HOME}}
export PATH="$sdk/build-tools/35.0.0:$PATH"
jar="$sdk/platforms/android-35/android.jar"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp"/{classes,dex,assets} release
npm install --prefix "$tmp" --no-audit --no-fund esbuild@0.25.12 react@19.1.0 react-dom@19.1.0 lucide-react@0.468.0
NX_BUILD_MODULES="$tmp/node_modules" NODE_PATH="$tmp/node_modules" node termux/build.cjs
cp termux/public/{app.css,app.js,mobile.css} "$tmp/assets/"
sed 's@/client.js@/app.js@' termux/public/index.html > "$tmp/assets/index.html"
if [[ ! -f release/lib/arm64-v8a/libnxphone.so ]]; then bash android/native.sh; fi
cp release/llama-LICENSE.txt "$tmp/assets/"
aapt2 compile --dir android/res -o "$tmp/res.zip"
aapt2 link -I "$jar" --manifest android/AndroidManifest.xml -A "$tmp/assets" -o "$tmp/app.apk" "$tmp/res.zip"
javac -source 8 -target 8 -classpath "$jar" -d "$tmp/classes" android/*.java
d8 --lib "$jar" --min-api 26 --output "$tmp/dex" "$tmp/classes/com/nxmatrix/agent/"*.class
zip -j "$tmp/app.apk" "$tmp/dex/classes.dex"
(cd release && zip -q "$tmp/app.apk" lib/arm64-v8a/libnxphone.so)
zipalign -f 4 "$tmp/app.apk" "$tmp/aligned.apk"
keytool -genkeypair -alias nx -keyalg RSA -keysize 2048 -keystore "$tmp/debug.jks" -storepass android -keypass android -validity 3650 -dname "CN=NX Test"
apksigner sign --ks "$tmp/debug.jks" --ks-pass pass:android --out release/NX-Agent.apk "$tmp/aligned.apk"
apksigner verify --verbose release/NX-Agent.apk
aapt dump badging release/NX-Agent.apk
