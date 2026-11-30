#!/usr/bin/env bash
# The whole store screenshot set in one command: build and install the capture app, capture every device and
# language (retaking failed languages up to 3 passes), frame, render promo art, check metadata, write the review page.
#
# Usage:
#   pnpm -F mobile screenshots:all [ios|android|both] [<language> ...]
#   pnpm -F mobile screenshots:all android he ja   # one platform, some languages
# Exits non-zero, listing them, when a language still fails after 3 passes.
set -euo pipefail
cd "$(dirname "$0")/.."

target="${1:-both}"
[[ $# -gt 0 ]] && shift
LANGS="${*:-da de en es fr he hu jp pl pt pt-br ro sr zh}"
case "$target" in
ios) DEVICES="plus:iphone-6.5 iduo:iphone-duo" ;;
android) DEVICES="pixel:android-phone" ;;
both) DEVICES="plus:iphone-6.5 iduo:iphone-duo pixel:android-phone" ;;
*)
  echo "✗ first argument is ios, android or both, not '$target'" >&2
  exit 1
  ;;
esac

# capture-screenshots.sh stops its own e2e run and session on TERM.
trap 'pkill -TERM -P $$ || true; exit 130' INT TERM
trap 'node scripts/devices.mjs shutdown plus iduo pixel' EXIT

export EXPO_PUBLIC_HIDE_STATUS_BAR=true CI=1 DEVICES_RUN=screenshots-$$
started=$SECONDS

if [[ "$target" != android ]]; then
  echo "▶ building the iOS capture app"
  pnpm with-env expo prebuild -p ios --pnpm
  pnpm with-env xcodebuild -workspace ios/WhoCards.xcworkspace -scheme WhoCards -configuration Release \
    -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath ios/build build -quiet
  for key in plus iduo; do
    xcrun simctl install "$(node scripts/devices.mjs prepare "$key")" ios/build/Build/Products/Release-iphonesimulator/WhoCards.app
  done
fi
if [[ "$target" != ios ]]; then
  echo "▶ building the Android capture app"
  pnpm with-env expo prebuild -p android --pnpm
  # Release lint crashes in analysis, and KSP outgrows the generated gradle.properties' Metaspace.
  JAVA_HOME="${JAVA_HOME:-/opt/homebrew/opt/openjdk@17}" pnpm with-env android/gradlew -p android :app:assembleRelease \
    -x lintVitalAnalyzeRelease "-Porg.gradle.jvmargs=-Xmx4g -XX:MaxMetaspaceSize=1g"
  adb="$(node -e 'import("./scripts/devices.mjs").then(({ADB}) => console.log(ADB))')"
  "$adb" -s "$(node scripts/devices.mjs prepare pixel)" install -r android/app/build/outputs/apk/release/app-release.apk
fi
echo "  built and installed in $((SECONDS - started)) s"

failed=0
# In the background so a TERM reaches the trap at once, not after the capture.
DEVICES="$DEVICES" STORE_LANG="$LANGS" PASSES=3 bash scripts/capture-screenshots.sh &
wait $! || failed=1

for entry in $DEVICES; do python3 scripts/store-frames.py "${entry##*:}"; done
python3 scripts/store-promo.py
node scripts/store-metadata.js
node scripts/store-review.mjs

echo "  all done in $((SECONDS - started)) s"
exit "$failed"
