#!/usr/bin/env bash
set -euo pipefail
APP="${DK_KINEHALL_DIR:-$HOME/DKLab/Projects/DK Media Window}"
if [[ "${1:-}" == "--checkout" ]]; then
  cd -- "$2"
  exec "./DK Kinehall"
fi
[[ $# == 0 && -x "$APP/DK Kinehall" ]] || { echo "Existing programme not found: $APP" >&2; exit 1; }
WORK="$(mktemp -d)"
trap 'rm -rf -- "$WORK"' EXIT
curl -fsSL https://raw.githubusercontent.com/dereksparks1982/dkmediawindow/main/maintenance/update_published_files.py -o "$WORK/update.py"
python3 "$WORK/update.py" "$APP"
