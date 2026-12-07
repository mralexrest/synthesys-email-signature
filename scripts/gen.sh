#!/usr/bin/env bash
# Renders PNGs with headless Chrome using the same canvas code the site uses.
# usage: scripts/gen.sh <kind> <out.png> [query-string]   (kinds: sample banner logo icon-phone icon-mail icon-globe)
set -euo pipefail
cd "$(dirname "$0")/.."
PORT=${PORT:-8765}
python3 -m http.server "$PORT" --directory public >/dev/null 2>&1 & SRV=$!
mkdir -p scripts/.tmp && cp scripts/sample.html public/__sample.html
trap 'kill $SRV 2>/dev/null; rm -f public/__sample.html' EXIT
sleep 1
google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars --virtual-time-budget=8000 \
  --dump-dom "http://127.0.0.1:$PORT/__sample.html?kind=$1&${3:-}" 2>/dev/null > scripts/.tmp/dom.html
python3 - "$2" <<'P'
import re,sys,base64
s=open('scripts/.tmp/dom.html').read()
m=re.search(r'data:image/png;base64,([A-Za-z0-9+/=]+)',s)
if not m: sys.exit('render failed: '+s[-300:])
open(sys.argv[1],'wb').write(base64.b64decode(m.group(1)))
P
