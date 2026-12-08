# Canonical Ubuntu local update

Run this from the owner's Ubuntu terminal after a source build on main:

```bash
bash -c 'set -o pipefail; curl -fsSL https://raw.githubusercontent.com/dereksparks1982/dkmediawindow/main/maintenance/update_existing_linux.sh | bash'
```

One updater only: maintenance/update_existing_linux.sh. The legacy development entry point delegates to it. It fetches main, checks source and packaging, prepares verified channel artwork, stops only the installed programme/broadcast worker/private Jellyfin, backs up the installed runtime, synchronises current web and host code, retains existing codec binaries unless separately approved checksum-pinned replacement is ready, provisions optional current helpers, registers approved Black Glass icons, and relaunches. Rollback restores the previous installed docs, runtime and launcher if required. Existing technical executable name DK Kinehall, paths and internal identifiers remain for compatibility; public name DK Media Window. Do not rename internal paths casually. Never stage retired Maglite/flashlight click or six faceted button textures; remove their known generated copies from the installed docs and packed runtime, not personal files. Current button sound is the generated chime and respects on/off preference. Historical source assets may remain in Git. Do not claim a local update until the owner runs the command or real device execution is confirmed. Review terminal output after changes; do not confuse source checks with installed runtime acceptance.
