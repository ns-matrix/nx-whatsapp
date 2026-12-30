#!/data/data/com.termux/files/usr/bin/bash
set -eu
cd "$(dirname "$0")"
if [ ! -f public/app.js ] || [ ! -d node_modules ]; then
  bash setup.sh
fi
exec node server.cjs
