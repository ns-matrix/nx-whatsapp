#!/data/data/com.termux/files/usr/bin/bash
# Start a local text-only model in its own Termux session.
set -euo pipefail
umask 077
root="$HOME/.nx-local-ai"
mkdir -p "$root"
cd "$root"
case "${1:-standard}" in
  standard) size=1.5; sha=6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e ;;
  small) size=0.5; sha=74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db ;;
  *) echo 'Usage: bash termux/local-ai.sh [standard|small]' >&2; exit 2 ;;
esac
if ! command -v curl >/dev/null || ! command -v sha256sum >/dev/null; then
  pkg install -y curl coreutils
fi
server=$(command -v llama-server || true)
if [[ -z "$server" ]]; then
  server="$root/llama.cpp/build/bin/llama-server"
  if [[ ! -x "$server" ]]; then
    pkg install -y git cmake clang make libandroid-spawn
    if [[ ! -d llama.cpp/.git ]]; then
      git clone --depth 1 https://github.com/ggml-org/llama.cpp.git llama.cpp
    fi
    cmake -S llama.cpp -B llama.cpp/build -G 'Unix Makefiles' -DCMAKE_BUILD_TYPE=Release \
      -DGGML_OPENMP=OFF -DLLAMA_BUILD_SERVER=ON -DLLAMA_BUILD_TESTS=OFF -DLLAMA_BUILD_EXAMPLES=OFF \
      -DLLAMA_CURL=OFF -DLLAMA_BUILD_TOOLS=ON -DLLAMA_BUILD_UI=OFF
    cmake --build llama.cpp/build --target llama-server -j 1
  fi
fi
file="qwen2.5-${size}b-instruct-q4_k_m.gguf"
url="https://huggingface.co/Qwen/Qwen2.5-${size}B-Instruct-GGUF/resolve/main/$file"
verify(){ printf '%s  %s\n' "$sha" "$1" | sha256sum -c -; }
if [[ ! -f "$file" ]] || ! verify "$file"; then
  echo "Downloading Qwen2.5 ${size}B. Use Wi-Fi for the first run."
  curl --proto '=https' --proto-redir '=https' -fL --retry 3 -C - -o "$file.part" "$url"
  if ! verify "$file.part"; then
    mv "$file.part" "$file.invalid.$(date +%s)"
    echo 'Model checksum failed. Restart to download a fresh copy.' >&2
    exit 1
  fi
  mv "$file.part" "$file"
fi
echo "Starting Qwen2.5 ${size}B on this device. Wait until llama-server is listening."
echo 'NX Agent > AI assistant > Phone AI > Test connection. Ctrl+C stops the model.'
exec "$server" -m "$root/$file" --alias nx-phone --host 127.0.0.1 --port 8081 \
  -c 4096 -t 3 -np 1 -n 160
