#!/bin/zsh
set -e
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

if [[ ! -x node_modules/.bin/vite ]] || ! node -e "require.resolve('@nbonamy/3d')" 2>/dev/null; then
  echo "Installing Rainline for first play…"
  npm ci --no-audit --no-fund
fi

echo "Keep this window open while playing. Press Control-C to stop."
npm start -- --open
