#!/bin/sh
# Prints the store-assets folder every checkout shares: $STORE_ASSETS, else the main checkout's apps/mobile/store-assets.
if [ -n "$STORE_ASSETS" ]; then
  echo "$STORE_ASSETS"
  exit
fi
# The common git dir is the main checkout's .git from any worktree, so throwaway worktrees don't strand captures.
common=$(git -C "$(dirname "$0")" rev-parse --path-format=absolute --git-common-dir) || exit 1
echo "$(dirname "$common")/apps/mobile/store-assets"
