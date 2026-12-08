#!/usr/bin/env bash
# Canonical existing-installation updater. A downloaded checkout launches directly.
set -euo pipefail

DEFAULT_APP="$HOME/DKLab/Projects/DK Media Window"
[[ -d "$DEFAULT_APP" ]] || DEFAULT_APP="$HOME/DKLab/Projects/DK Kinehall"
APP="${DK_KINEHALL_DIR:-$DEFAULT_APP}"
CHECKOUT=0
if [[ "${1:-}" == "--checkout" ]]; then
  [[ $# == 2 && -d "$2" ]] || { echo "Usage: update_existing_linux.sh --checkout DIRECTORY" >&2; exit 2; }
  APP="$(cd -- "$2" && pwd -P)"
  # A checkout is already a distribution, not an installer. Never update,
  # compile, fetch dependencies or touch another installation on first launch.
  cd -- "$APP"
  [[ -x "./DK Kinehall" ]] || { echo "Missing executable DK Media Window launcher." >&2; exit 1; }
  exec "./DK Kinehall"
elif [[ $# != 0 ]]; then
  echo "Unknown argument. Use --checkout DIRECTORY or no arguments." >&2; exit 2
fi
if [[ ! -f "$APP/DK Kinehall" ||
      ! -f "$APP/_internal/runtime.tar.gz.000" ||
      ! -f "$APP/docs/index.html" ]]; then
  echo "ERROR: Complete DK Media Window launcher, runtime and docs are required at: $APP" >&2
  exit 1
fi

for tool in git python3; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "ERROR: $tool is required for direct GitHub updates." >&2
    exit 1
  fi
done

# Serialize maintenance against other updaters; no desktop or media files are removed.
if command -v flock >/dev/null 2>&1; then
  exec 9>"$APP/.dk-update.lock"
  if ! flock -n 9; then
    echo "ERROR: Another DK Media Window update is running." >&2
    exit 1
  fi
fi
LOG_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/dk-media-window"
mkdir -p -- "$LOG_DIR"
launch_player() {
  if [[ "${DK_KINEHALL_NO_LAUNCH:-0}" == "1" ]]; then return 0; fi
  if [[ -x "$APP/DK Kinehall" ]]; then
    echo "Opening DK Media Window. Startup log: $LOG_DIR/startup.log"
    (
      cd -- "$APP"
      # Do not pass the updater's lock descriptor to the detached app.
      CHROME_DESKTOP=org.dksoftworks.dkmediawindow.desktop nohup "./DK Kinehall" --class=org.dksoftworks.dkmediawindow </dev/null >>"$LOG_DIR/startup.log" 2>&1 9>&- &
    )
  else
    echo "WARNING: DK Media Window launcher is not executable." >&2
  fi
}


WORK="$(mktemp -d)"
BACKUP="$APP/.dk-backup-$(date +%Y%m%d-%H%M%S)-$$"
backup_ready=0
stopped=0

cleanup() {
  result=$?
  trap - EXIT
  if (( result != 0 )); then
    if (( backup_ready )); then
      echo "Update failed; restoring the original player from backup..." >&2
      rm -rf -- "$APP/docs" "$APP/_internal"
      cp -a -- "$BACKUP/docs" "$APP/docs"
      cp -a -- "$BACKUP/_internal" "$APP/_internal"
      cp -a -- "$BACKUP/DK Kinehall" "$APP/DK Kinehall"
      echo "Previous DK Media Window installation restored." >&2
    fi
    if (( stopped )); then
      echo "Attempting to reopen the previous installation..." >&2
      launch_player || true
    fi
  fi
  rm -rf -- "$WORK"
  exit "$result"
}
trap cleanup EXIT

if (( CHECKOUT )); then
  echo "Preparing DK Media Window from this downloaded repository..."
  # All core inputs are from the checkout itself, never another installation.
  for folder in docs maintenance desktop assets/images; do
    [[ -d "$APP/$folder" ]] || { echo "Incomplete repository: $folder" >&2; exit 1; }
    mkdir -p -- "$WORK/repo/$(dirname -- "$folder")"
    cp -a -- "$APP/$folder" "$WORK/repo/$folder"
  done
else
  echo "Fetching DK Media Window source from GitHub main..."
  git clone --quiet --depth 1 --filter=blob:none --sparse --branch main \
    https://github.com/dereksparks1982/dkmediawindow.git "$WORK/repo"
  git -C "$WORK/repo" sparse-checkout set docs maintenance desktop assets/images
fi

# A normal installed-player update always synchronizes all application code.
# Owner acceptance does not depend on test completion. Replace codecs only
# when a separately approved, checksum-pinned payload is actually available;
# otherwise retain existing codec executables and shared libraries.
if python3 - "$WORK/repo/maintenance/release-gate.json" <<'PYTHON'
import json,sys
from pathlib import Path
data=json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
import re
asset=data.get("codec_bundle_asset_url")
digest=data.get("codec_bundle_asset_sha256")
sys.exit(0 if data.get("release_ready") is True and data.get("owner_accepted") is True and data.get("codec_payload_ready") is True and isinstance(asset,str) and asset and isinstance(digest,str) and re.fullmatch(r"[0-9a-f]{64}",digest) else 1)
PYTHON
then
  python3 "$WORK/repo/maintenance/fetch_release_codecs.py" "$WORK/repo"
else
  if (( CHECKOUT )); then
    echo "Using codec payload from downloaded repository; verifying during synchronization."
  else
    echo "Retaining installed codec binaries; synchronizing all application components."
  fi
fi

# Abort before touching the installed player if the source is incomplete.
for resource in index.html player.js player.css player-smoked-glass.css assets/themes/black-glass/future-controls/button.webp assets/themes/black-glass/future-controls/toggle.webp playback-statistics.js playback-pitch.js button-sound.js mkv-tracks.js \
                mkv-subtitles.js pgs-subtitles.js vobsub.js i18n.js network-sources.js network-playlist.js \
                library.html library-home.js discover-identity.js library-home.css library-store.js \
                native-file.js live-tv.js live-tv.css library-collections.js segment-skip.js audio-output.js profiles.html profiles.js profiles.css profile-context.js seasonal-icon.py assets/channel_logos/manifest.json; do
  if [[ ! -f "$WORK/repo/docs/$resource" ]]; then
    echo "ERROR: GitHub source is missing $resource." >&2
    exit 1
  fi
done
if [[ ! -f "$WORK/repo/maintenance/sync_original_runtime.py" ]]; then
  echo "ERROR: Chromium synchronizer is missing." >&2
  exit 1
fi

echo "Checking source layout and player packaging invariants..."
python3 - "$WORK/repo" <<'PYTHON'
from pathlib import Path
import sys
root = Path(sys.argv[1])
sys.path.insert(0, str(root / "maintenance"))
from library_bundle import LibraryBundle
from sync_original_runtime import verify_player_settings
LibraryBundle(root)
verify_player_settings((root / "docs" / "index.html").read_bytes())
print("Source packaging checks passed.")
PYTHON
python3 "$WORK/repo/maintenance/tests/test_startup_bootstrap.py"
python3 "$WORK/repo/maintenance/tests/test_desktop_identity.py"
python3 "$WORK/repo/maintenance/tests/test_black_glass_staging.py"

# Prepare and check source before taking the working application offline.
echo "Preparing verified Live TV channel artwork..."
if ! python3 "$WORK/repo/maintenance/install_live_tv_artwork.py" "$WORK/repo/docs" "$APP/docs"; then
  if (( CHECKOUT )); then
    echo "WARNING: Optional online channel logo import unavailable; continuing with bundled artwork." >&2
  else
    exit 1
  fi
fi

# Stop only the current user's installed Kinehall and private Jellyfin.
# Do not update a running Electron runtime or a live Jellyfin database.
python3 - "$APP" "$CHECKOUT" <<'PYTHON'
import os, signal, sys, time
from pathlib import Path
app = Path(sys.argv[1]).resolve()
checkout = sys.argv[2] == "1"
private = Path.home() / ".local/share/dk-kinehall/jellyfin"
def processes():
    found = {}
    for proc in Path("/proc").iterdir():
        if not proc.name.isdigit():
            continue
        try:
            if proc.stat().st_uid != os.getuid():
                continue
            exe = os.readlink(proc / "exe").removesuffix(" (deleted)")
            args = (proc / "cmdline").read_bytes().split(b"\0")
            command = b" ".join(args).decode(errors="replace").lower()
            stat = (proc / "stat").read_text().rsplit(")", 1)[1].split()
            if stat[0] == "Z":
                continue
            player = exe == str(app / "DK Kinehall") or (
                Path(exe).name.lower() == "electron" and
                ("dk-kinehall" in exe.lower() or "dk kinehall" in exe.lower()
                 or "dk-kinehall" in command or "dk kinehall" in command))
            worker = player and b"--dk-kinehall-broadcast-worker" in args
            server = exe.startswith(str(private) + "/") and Path(exe).name == "jellyfin"
            if checkout:
                # Never terminate another installation or shared server just to prepare a checkout.
                player = exe == str(app / "DK Kinehall") or (player and str(app).lower() in command)
                worker = player and b"--dk-kinehall-broadcast-worker" in args
                server = False
            if player or server:
                found[int(proc.name)] = (stat[19], "broadcast" if worker else "player" if player else "server")
        except (OSError, IndexError):
            continue
    return found
for group in ("player", "broadcast", "server"):
    # Jellyfin may need extra time to flush a large media database.
    deadline = time.monotonic() + (180 if group == "server" else 30)
    sent = set()
    while True:
        active = {pid: identity for pid, identity in processes().items() if identity[1] == group}
        if not active:
            break
        for pid, identity in active.items():
            if (pid, identity) in sent:
                continue
            if processes().get(pid) != identity:
                continue
            try:
                os.kill(pid, signal.SIGTERM)
                sent.add((pid, identity))
            except ProcessLookupError:
                pass
        if time.monotonic() >= deadline:
            sys.exit("ERROR: DK Media Window " + group + " did not stop; update aborted without changing installed files.")
        time.sleep(.25)
print("DK Media Window, broadcast worker and private Jellyfin stopped.")
PYTHON

stopped=1

echo "Backing up the current installation..."
mkdir -p -- "$BACKUP"
cp -a -- "$APP/docs" "$APP/_internal" "$APP/DK Kinehall" "$BACKUP/"
backup_ready=1

echo "Updating player resources and staging the approved Black Glass window artwork..."
# Preserve installed icon paths until the artwork staging routine generates
# the approved Black Glass icon sizes.
python3 - "$WORK/repo/docs" "$APP/docs" <<'PYTHON'
from pathlib import Path
from shutil import copy2
import sys
source, target = map(Path, sys.argv[1:])
for item in source.rglob("*"):
    relative = item.relative_to(source)
    if relative.parts[0] == "icons":
        continue
    dest = target / relative
    if item.is_dir():
        dest.mkdir(parents=True, exist_ok=True)
    elif item.is_file():
        dest.parent.mkdir(parents=True, exist_ok=True)
        copy2(item, dest)
PYTHON

python3 "$WORK/repo/maintenance/sync_original_runtime.py" "$APP" "$WORK/repo"

# The dedicated DVR has optional verified yt-dlp and native DK Media Plus P2P
# helpers. A missing online release or build dependency never breaks playback.
python3 "$WORK/repo/maintenance/install_dvr_tools_linux.py" "$WORK/repo" "$APP" ||
  echo "WARNING: Optional DVR engines were not provisioned; TV recording and playback are preserved."

# Optional BSD-licensed ISO engine from Ubuntu package repositories. Never prompt or block the player update on failure.
if ! command -v bsdtar >/dev/null 2>&1; then
  echo "Preparing Disc Studio ISO tools (libarchive-tools)..."
  if command -v sudo >/dev/null && command -v timeout >/dev/null; then
    timeout 180 sudo -n env DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends libarchive-tools || echo "WARNING: ISO tools unavailable; playback and other Studio tools are preserved."
  else
    echo "WARNING: ISO engine unavailable; install libarchive-tools when convenient."
  fi
fi

# Import the pinned separately licensed runtime only once. Failure leaves the player usable.
JELLYFIN="$HOME/.local/share/dk-kinehall/jellyfin"
if [[ ! -e "$JELLYFIN" ]]; then
  echo "Preparing private Jellyfin metadata runtime (10.11.11)..."
  if [[ "$(uname -m)" == x86_64 ]] && command -v dpkg-deb >/dev/null && command -v unzip >/dev/null; then
    JF_SOURCE="${DK_MEDIA_PLUS_DIR:-}"
    if [[ -z "$JF_SOURCE" ]]; then
      JF_SOURCE="$WORK/dkmediaplus"
      if ! GIT_TERMINAL_PROMPT=0 git clone --quiet --depth 1 --filter=blob:none --sparse --branch main https://github.com/dereksparks1982/dkmediaplus.git "$JF_SOURCE" ||
         ! GIT_TERMINAL_PROMPT=0 git -C "$JF_SOURCE" sparse-checkout set components/jellyfin/packages components/jellyfin/source; then
        JF_SOURCE=""
      fi
    fi
    if [[ -z "$JF_SOURCE" ]] || ! bash "$WORK/repo/maintenance/import_jellyfin_runtime.sh" "$JF_SOURCE" "$JELLYFIN"; then
      echo "WARNING: Jellyfin import unavailable or incompatible; continuing with existing metadata providers." >&2
    fi
  else
    echo "WARNING: Pinned Jellyfin package requires amd64 and dpkg-deb/unzip; continuing without it." >&2
  fi
fi

echo "Registering the Black Glass icon for the desktop and dock..."
python3 "$WORK/repo/maintenance/install_linux_icon.py" "$APP"

if (( CHECKOUT )); then
  echo "SUCCESS: Downloaded DK Media Window prepared."
else
  echo "SUCCESS: DK Media Window updated."
fi
echo "Backup: $BACKUP"

# Open the original desktop player once the update and icon registration
# have succeeded. Launch in its own working directory and detach completely,
# so a terminal updater invoked from Python can exit normally.
launch_player

# Version tags are no longer published by the local updater.
