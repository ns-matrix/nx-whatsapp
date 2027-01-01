#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
ndk=${ANDROID_NDK_HOME:-${ANDROID_NDK_ROOT:-}}
if [[ ! -f "$ndk/build/cmake/android.toolchain.cmake" ]]; then
  ndk=$(ls -d "$ANDROID_HOME"/ndk/* | sort -V | tail -1)
fi
src=$(mktemp -d)
trap 'rm -rf "$src"' EXIT
mkdir -p release/lib/arm64-v8a
git -C "$src" init -q
git -C "$src" fetch --depth=1 https://github.com/ggml-org/llama.cpp.git 74d4f5b041ad837153b0e90fc864b8290e01d8d5
git -C "$src" checkout --detach FETCH_HEAD
cmake -S android -B "$src/build-nx" -G Ninja \
  -DCMAKE_TOOLCHAIN_FILE="$ndk/build/cmake/android.toolchain.cmake" \
  -DANDROID_ABI=arm64-v8a -DANDROID_PLATFORM=android-26 -DANDROID_STL=c++_static \
  -DCMAKE_BUILD_TYPE=Release -DLLAMA_SOURCE="$src"
cmake --build "$src/build-nx" --target nxphone -j 3
cp "$src/build-nx/libnxphone.so" release/lib/arm64-v8a/
"$ndk/toolchains/llvm/prebuilt/linux-x86_64/bin/llvm-strip" --strip-unneeded release/lib/arm64-v8a/libnxphone.so
cp "$src/LICENSE" release/llama-LICENSE.txt
