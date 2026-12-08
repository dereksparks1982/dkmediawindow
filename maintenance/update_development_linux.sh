#!/usr/bin/env bash
# Compatibility entry point: one canonical updater; no retired repository or version.
set -euo pipefail
if [[ -f "$(dirname -- "${BASH_SOURCE[0]:-/nonexistent}")/update_existing_linux.sh" ]]; then
  exec bash "$(dirname -- "${BASH_SOURCE[0]}")/update_existing_linux.sh" "$@"
fi
curl -fsSL https://raw.githubusercontent.com/dereksparks1982/dkmediawindow/main/maintenance/update_existing_linux.sh | bash -s -- "$@"
