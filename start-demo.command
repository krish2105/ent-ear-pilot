#!/bin/bash
# Double-click to start the demo. Works without internet.
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null || { echo "Node.js is missing. Install version 22.12 or newer from nodejs.org."; exit 1; }
[ -d node_modules ] || { echo "Run this once with internet first: npm ci"; exit 1; }
npm run build || exit 1
echo "Keep this window open during the demo. Press Ctrl+C to stop."
BROWSER="google chrome" exec npx vite preview --host 127.0.0.1 --open
