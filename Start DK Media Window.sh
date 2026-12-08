#!/usr/bin/env bash
# First-run entry point from a complete downloaded source checkout or ZIP.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
exec bash "$root/maintenance/update_existing_linux.sh" --checkout "$root"
