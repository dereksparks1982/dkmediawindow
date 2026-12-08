#!/bin/bash
# First-launch integration uses only the desktop's existing utilities.
set -u
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)" || exit 1
export CHROME_DESKTOP=org.dksoftworks.dkmediawindow.desktop
if command -v python3 >/dev/null 2>&1; then
    python3 "$root/maintenance/install_linux_icon.py" "$root" --first-launch || :
fi
exec "$root/DK Kinehall" --class=org.dksoftworks.dkmediawindow "$@"
