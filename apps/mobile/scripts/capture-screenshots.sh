#!/usr/bin/env bash
# Capture store-listing screenshots across a device matrix (#34, #111).
#
# Each device runs the e2e/store-screens.e2e.ts flow and writes its frames to
# <store-assets>/<name>/NN-*.png, the folder every checkout shares (scripts/store-assets-dir.sh).
# The app must already be installed on each device (see e2e/README.md for the build step; build with EXPO_PUBLIC_HIDE_STATUS_BAR=true
# to omit the OS time/signal/battery row from store captures).
#
# Usage:
#   DEVICES="<device>:<name> ..." pnpm -F mobile screenshots
#
# where <device> is a WhoCards device key from scripts/devices.mjs (pro, plus, iduo, pixel, duo) and
# <name> is the output folder. scripts/e2e.mjs creates, boots and (iOS) slims each first.
#
# App Store submission needs a 6.5" Display set, so that is the DEFAULT: with no DEVICES
# it captures `WhoCards iPhone 14 Plus` (1284×2778) to `iphone-6.5`, size-checked:
#   pnpm -F mobile screenshots
# A full matrix (the folder name still drives the size check):
#   DEVICES="plus:iphone-6.5 pro:iphone-17-pro duo:duo" pnpm -F mobile screenshots
# Google Play's phone set:
#   DEVICES="pixel:android-phone" pnpm -F mobile screenshots
# STORE_LANG=<app languages, e.g. es, pt-br> localizes the set into a subfolder per language, e.g. <store-assets>/iphone-6.5/es,
# all in one run per device:
#   STORE_LANG="en es" pnpm -F mobile screenshots
set -euo pipefail
cd "$(dirname "$0")/.."

# Pillow strips alpha from each capture below; fail before any device runs.
python3 -c 'import PIL' 2>/dev/null || {
  echo "Pillow is required: python3 -m pip install Pillow" >&2
  exit 1
}

DEVICES="${DEVICES:-plus:iphone-6.5}"
ASSETS="$(scripts/store-assets-dir.sh)"
STORE_LANG="${STORE_LANG:-}"

# Apple-accepted portrait pixel sizes per known App Store slot folder name. A folder
# named for a slot is dimension-checked; any other name is captured without a check.
# Ref: App Store Connect "Screenshot specifications".
accepted_sizes_for() {
  case "$1" in
  iphone-6.5) echo "1242x2688 1284x2778" ;; # 11 Pro Max/XS Max · 14 Plus / 13·12 Pro Max
  iphone-6.7) echo "1290x2796" ;;           # 15/14 Pro Max
  iphone-6.9) echo "1320x2868" ;;           # 16 Pro Max
  ipad-12.9 | ipad-13) echo "2048x2732" ;;  # iPad Pro 12.9" / 13"
  *) echo "" ;;
  esac
}

mismatch=0
failed=0

verify_sizes() {
  local name="$1" dir="$2"
  local accepted
  accepted="$(accepted_sizes_for "$name")"
  [[ -z "$accepted" ]] && return 0 # not a known slot — nothing to check

  local png dims ok a
  for png in "$dir"/*.png; do
    [[ -e "$png" ]] || continue
    dims="$(sips -g pixelWidth -g pixelHeight "$png" 2>/dev/null \
      | awk '/pixelWidth/{w=$2} /pixelHeight/{h=$2} END{print w"x"h}')"
    ok=0
    for a in $accepted; do [[ "$dims" == "$a" ]] && ok=1; done
    if [[ "$ok" == 1 ]]; then
      echo "  ✓ $(basename "$png") $dims"
    else
      echo "  ✗ $(basename "$png") $dims — not an accepted $name size ($accepted)" >&2
      mismatch=1
    fi
  done
}

for entry in $DEVICES; do
  key="${entry%%:*}"
  name="${entry##*:}"
  if [[ "$entry" != *:* || -z "$key" || -z "$name" ]]; then
    echo "✗ bad DEVICES entry '$entry' — expected '<device>:<name>'" >&2
    exit 1
  fi
  dir="$ASSETS/$name"
  dirs=("$dir")
  if [[ -n "${STORE_LANG// /}" ]]; then
    dirs=()
    for lang in $STORE_LANG; do dirs+=("$dir/$lang"); done
  fi
  echo "▶ capturing on $name ($key) to ${dirs[*]}"
  mkdir -p "${dirs[@]}"
  # A failed language must not skip stripping and checking the ones that passed.
  STORE_DIR="$dir" node scripts/e2e.mjs --device "$key" --tag screenshots store-screens || failed=1
  for d in "${dirs[@]}"; do
    compgen -G "$d/*.png" >/dev/null || continue
    # Both stores refuse PNGs with an alpha channel, which simctl and screencap both write.
    python3 -c 'import sys; from PIL import Image
for p in sys.argv[1:]: Image.open(p).convert("RGB").save(p)' "$d"/*.png
    verify_sizes "$name" "$d"
  done
done

if [[ "$failed" == 1 ]]; then
  echo "✗ some languages failed — re-run them with STORE_LANG=\"<those>\"" >&2
  exit 1
fi
if [[ "$mismatch" == 1 ]]; then
  echo "✗ some captures are not an App Store-accepted size for their slot — see ✗ above" >&2
  exit 1
fi

echo "✓ screenshots written to $ASSETS/<device>/"
