#!/bin/sh
# Take one picture per viewpoint with headless Chrome, one at a time. Usage: shots.sh OUTDIR [view...]
out=$1; shift; CH="/c/Program Files/Google/Chrome/Application/chrome.exe"
for v in ${@:-square street south field above}; do
  timeout 40 "$CH" --headless --no-first-run --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist --user-data-dir="$(cygpath -w "$out/profile")" --window-size=1280,800 --timeout=6000 --screenshot="$(cygpath -w "$out/$v.png")" "http://127.0.0.1:8140/#$v" >/dev/null 2>&1
done
