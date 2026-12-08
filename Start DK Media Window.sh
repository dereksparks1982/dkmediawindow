#!/usr/bin/env bash
# Compatibility shortcut only. The native DK Media Window executable is preferred.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
exec "$root/DK Media Window" "$@"
