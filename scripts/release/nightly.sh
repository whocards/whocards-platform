#!/bin/sh
# The full e2e gate on origin/main with the foldable (WhoCards Duo), in its own worktree, and a report of what
# failed in <worktree>/apps/mobile/.e2e/nightly-<date>.md. Exits non-zero when the gate failed.
#   pnpm release:nightly [<worktree dir>]   (default: a `nightly` folder next to the main checkout)
set -u
main=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
dir=${1:-$(dirname "$main")/whocards-nightly}
[ "$(cd "$dir" 2>/dev/null && pwd -P)" = "$(cd "$main" && pwd -P)" ] && { echo "nightly: $dir is the main checkout" >&2; exit 1; }
git -C "$main" fetch -q origin main || exit 1
if [ -d "$dir" ]; then git -C "$dir" checkout -q -f --detach origin/main || exit 1; else git -C "$main" worktree add -q --detach "$dir" origin/main || exit 1; fi
cd "$dir" && sh scripts/worktree/setup.sh >/dev/null || exit 1
report="apps/mobile/.e2e/nightly-$(date +%F).md"
mkdir -p apps/mobile/.e2e
env -u RELEASE_SKIP_E2E -u RELEASE_SKIP_BUILD RELEASE_ANDROID_DEVICE=duo node scripts/release/pre-release-check.mjs 2>"$report.log"
status=$?
{
  echo "# Nightly e2e, $(date '+%F %H:%M'), origin/main $(git rev-parse --short HEAD): $([ $status = 0 ] && echo passed || echo FAILED)"
  echo
  grep -E '✖|✗|×|flake:|FAIL|passed in|failed' "$report.log" | sed 's/^/    /'
  echo
  echo "Full output: $dir/apps/mobile/.e2e/gate-ios.log, gate-android.log"
} >"$report"
rm "$report.log"
echo "$dir/$report"
exit $status
