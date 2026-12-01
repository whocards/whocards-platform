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
# A language's old frames are deleted before it is shot, and a language missing any frame afterwards counts as failed and keeps none.
# PASSES=<n> (default 1) retakes the failed languages up to n passes in all.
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
PASSES="${PASSES:-1}"
FRAMES=(01-card 02-bilingual 03-tabletop 04-share)
# The state dir scripts/e2e.mjs uses, so the session close below reaches the same daemon.
export AGENT_DEVICE_STATE_DIR="${AGENT_DEVICE_STATE_DIR:-$HOME/.agent-device-whocards}"
AGENT_DEVICE="$(cd -P node_modules/@e2e-dev/mobile && cd ../.. && pwd)/agent-device/bin/agent-device.mjs"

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

kill_tree() {
  local child
  for child in $(pgrep -P "$1"); do kill_tree "$child"; done
  kill "$1" 2>/dev/null || true
}

# The frame folder for a language, or the device folder itself when STORE_LANG is unset.
lang_dir() { if [[ -n "${STORE_LANG// /}" ]]; then echo "$dir/$1"; else echo "$dir"; fi; }

# Strips alpha from and size-checks each language with all four frames; a language missing one loses the rest and is listed in $failed_langs.
finish_langs() {
  local lang d f complete pngs
  failed_langs=""
  for lang in $1; do
    d="$(lang_dir "$lang")"
    complete=1
    pngs=()
    for f in "${FRAMES[@]}"; do
      pngs+=("$d/$f.png")
      [[ -s "$d/$f.png" ]] || complete=0
    done
    if [[ "$complete" == 0 ]]; then
      rm -f "${pngs[@]}"
      failed_langs+="$lang "
      continue
    fi
    # Both stores refuse PNGs with an alpha channel, which simctl and screencap both write.
    python3 -c 'import sys; from PIL import Image
for p in sys.argv[1:]: Image.open(p).convert("RGB").save(p)' "${pngs[@]}"
    verify_sizes "$name" "$d"
  done
}

# Ctrl-C or a kill: stop this run's e2e CLI (which otherwise respawns the agent-device daemon), free its session, and leave no half-done frames.
run_pid=""
on_signal() {
  trap - INT TERM
  [[ -n "$run_pid" ]] && kill_tree "$run_pid"
  [[ -n "${key:-}" ]] && node "$AGENT_DEVICE" close --session "whocards-$key-0" >/dev/null 2>&1 || true
  [[ -n "${todo:-}" ]] && finish_langs "$todo"
  echo "✗ interrupted" >&2
  exit 130
}
trap on_signal INT TERM

still_failed=""
for entry in $DEVICES; do
  key="${entry%%:*}"
  name="${entry##*:}"
  if [[ "$entry" != *:* || -z "$key" || -z "$name" ]]; then
    echo "✗ bad DEVICES entry '$entry' — expected '<device>:<name>'" >&2
    exit 1
  fi
  platform="$(node -e 'import("./scripts/devices.mjs").then(({DEVICES}) => console.log(DEVICES[process.argv[1]]?.platform ?? ""))' "$key")"
  # The iPhone Duo shoots Bilingual and Tabletop unfolded (e2e/store-screens.e2e.ts).
  fold=0
  [[ "$key" == iduo ]] && fold=1
  dir="$ASSETS/$name"
  todo="${STORE_LANG:-en}"
  for ((pass = 1; pass <= PASSES; pass++)); do
    echo "▶ $name ($key) pass $pass/$PASSES: $todo"
    for lang in $todo; do
      d="$(lang_dir "$lang")"
      mkdir -p "$d"
      for f in "${FRAMES[@]}"; do rm -f "$d/$f.png"; done
    done
    started=$SECONDS
    lang_env="$todo"
    [[ -n "${STORE_LANG// /}" ]] || lang_env=""
    STORE_DIR="$dir" STORE_LANG="$lang_env" STORE_FOLD="$fold" \
      node scripts/e2e.mjs --device "$key" --tag screenshots store-screens &
    run_pid=$!
    wait "$run_pid" || true
    run_pid=""
    finish_langs "$todo"
    echo "  pass $pass took $((SECONDS - started)) s; failed: ${failed_langs:-none}"
    todo="$failed_langs"
    [[ -z "$todo" ]] && break
  done
  for lang in $todo; do still_failed+="$name/$lang "; done
  todo=""
done

if [[ -n "$still_failed" ]]; then
  echo "✗ still failed: ${still_failed}— re-run those with STORE_LANG=\"<languages>\"" >&2
  exit 1
fi
if [[ "$mismatch" == 1 ]]; then
  echo "✗ some captures are not an App Store-accepted size for their slot — see ✗ above" >&2
  exit 1
fi

echo "✓ screenshots written to $ASSETS/<device>/"
