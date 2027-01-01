#!/usr/bin/env bash
# Exercise the same JNI entry points with public weights and a synthetic prompt on Linux.
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git -C "$tmp" init -q
git -C "$tmp" fetch --depth=1 https://github.com/ggml-org/llama.cpp.git 74d4f5b041ad837153b0e90fc864b8290e01d8d5
git -C "$tmp" checkout --detach FETCH_HEAD
cp android/inference.cpp "$tmp/"
cd "$tmp"
curl --proto '=https' --proto-redir '=https' --retry 2 -fsSL -o test.gguf https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf
echo '74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db  test.gguf' | sha256sum -c -
cat >> CMakeLists.txt <<'CMAKE'

add_library(nxphone SHARED inference.cpp)
target_include_directories(nxphone PRIVATE $ENV{JAVA_HOME}/include $ENV{JAVA_HOME}/include/linux)
target_link_libraries(nxphone PRIVATE llama)
CMAKE
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=ON -DLLAMA_BUILD_TESTS=OFF -DLLAMA_BUILD_EXAMPLES=OFF
cmake --build build --target nxphone -j 3
cat > LocalAI.java <<'JAVA'
package com.nxmatrix.agent;
public class LocalAI {
    static native boolean loadNative(String file);
    static native byte[] replyNative(byte[] input);
    static native void closeNative();
    public static void main(String[] args) {
        System.load(args[0]);
        if(!loadNative("test.gguf"))throw new AssertionError("Load failed");
        for(String q:new String[]{"Say hello.","What is two plus two?"}){
            byte[] out=replyNative(("<|im_start|>system\nAnswer briefly.<|im_end|>\n<|im_start|>user\n"+q+"<|im_end|>\n<|im_start|>assistant\n").getBytes());
            if(out==null||out.length==0)throw new AssertionError("Empty reply");
            System.out.println("Test output "+new String(out));
        }
        closeNative();
    }
}
JAVA
javac -d . LocalAI.java
java com.nxmatrix.agent.LocalAI "$(find "$tmp/build" -name libnxphone.so -print -quit)"

curl --proto '=https' --proto-redir '=https' --retry 2 -fsSL -o test.gguf https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf
echo '6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e  test.gguf' | sha256sum -c -
java com.nxmatrix.agent.LocalAI "$(find "$tmp/build" -name libnxphone.so -print -quit)"
