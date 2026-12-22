#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
shell_checkout="${1:-$root/.suncoast-shell}"
revision="$(cat "$root/native/apps/internal/shared-shell-revision")"
test "$(git -C "$shell_checkout" rev-parse HEAD)" = "$revision"

git -C "$shell_checkout" archive HEAD native/flutter | tar -x -C "$root"
git -C "$shell_checkout" archive --format=tar HEAD:native/android/reply |
  (mkdir -p "$root/native/apps/internal/legacy-android/reply"
   tar -x -C "$root/native/apps/internal/legacy-android/reply")
