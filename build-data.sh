#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/assets/js"
cat data.js tests-a.js tests-b.js tests-c.js tests-d.js tests-e.js tests-f.js micro-atlas.js \
  | npx --yes terser --compress --mangle --output data.min.js
echo "data.min.js rebuilt: $(wc -c < data.min.js) bytes"
