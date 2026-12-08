#!/usr/bin/env bash
# Install a complete published runtime; never compile or provision dependencies.
set -euo pipefail
DEFAULT_APP="$HOME/DKLab/Projects/DK Media Window"
[[ -d "$DEFAULT_APP" ]] || DEFAULT_APP="$HOME/DKLab/Projects/DK Kinehall"
APP="${DK_KINEHALL_DIR:-$DEFAULT_APP}"
if [[ "${1:-}" == "--checkout" ]]; then
  [[ $# == 2 && -d "$2" ]] || exit 2
  cd -- "$2"
  exec "./DK Media Window"
fi
[[ $# == 0 ]] || { echo "Unexpected arguments" >&2; exit 2; }
[[ -x "$APP/DK Kinehall" ]] || { echo "Existing program not found: $APP" >&2; exit 1; }
for tool in git python3; do
  command -v "$tool" >/dev/null || { echo "Maintainer updater requires $tool; downloaded ZIP launches directly." >&2; exit 1; }
done
# Use the installation filesystem rather than /tmp (often quota limited).
WORK="$(mktemp -d "$(dirname "$APP")/.dk-update-XXXXXXXX")"
trap 'rm -rf -- "$WORK"' EXIT
git clone --quiet --depth 1 --filter=blob:none --no-checkout --branch main https://github.com/dereksparks1982/dkmediawindow.git "$WORK/repo"
# A source-only commit must never overwrite a locally verified runtime.
if ! git -C "$WORK/repo" show HEAD:BUILD_REPORT.json > "$WORK/BUILD_REPORT.json"; then
  echo "No complete published runtime on main. Existing installation preserved." >&2
  exit 1
fi
python3 - "$WORK/BUILD_REPORT.json" <<'PY'
import json,sys
r=json.load(open(sys.argv[1]))
if r.get("missing") != [] or r.get("distribution_approved") is not True:
    raise SystemExit("Published runtime is not approved; existing installation preserved.")
PY
git -C "$WORK/repo" sparse-checkout init --no-cone
git -C "$WORK/repo" sparse-checkout set --no-cone '/DK Media Window' '/DK Kinehall' '/.hidden' '/BUILD_REPORT.json' '/_internal/' '/docs/' '/maintenance/'
git -C "$WORK/repo" checkout --quiet main
python3 "$WORK/repo/maintenance/accept_local_standalone.py" "$WORK/repo" --install "$APP"
