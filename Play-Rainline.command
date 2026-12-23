#!/bin/zsh
set -e
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

# A second preview is locked out by Vite. Reuse this checkout's running
# build when the player opens the launcher again.
url="http://127.0.0.1:5187/"
if [[ -s dist/index.html ]] && curl --noproxy '*' -fs --max-time 2 "$url" | cmp -s - dist/index.html; then
  echo "Rainline is already running. Opening the game…"
  open "$url"
  exit 0
fi

if [[ ! -x node_modules/.bin/vite ]] || ! node -e "require.resolve('@nbonamy/3d')" 2>/dev/null; then
  echo "Installing Rainline for first play…"
  npm ci --no-audit --no-fund
fi

echo "Keep this window open while playing. Press Control-C to stop."
npm start -- --open
