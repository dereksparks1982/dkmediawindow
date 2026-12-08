#!/usr/bin/env bash
# Compatibility shortcut only. The executable is the normal entry point.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
cd -- "$root"
exec "$root/DK Kinehall" "$@"
