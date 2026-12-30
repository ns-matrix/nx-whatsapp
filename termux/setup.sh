#!/data/data/com.termux/files/usr/bin/bash
set -eu
cd "$(dirname "$0")"
node -e "require('node:sqlite')" || { echo "Install a current Node.js with built-in SQLite using pkg upgrade and pkg install nodejs."; exit 1; }
npm install --include=optional --no-fund --no-audit
npm run build
node test.cjs
node -e "import('baileys').then(()=>console.log('WhatsApp adapter loaded'))" || echo "QR adapter unavailable. Use simulation or Cloud API. See termux/README.md."
