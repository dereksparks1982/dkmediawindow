#!/usr/bin/env bash
# Explicit local-only installation. No sudo, no updater or release-gate changes.
set -euo pipefail
HERE="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
ROOT="${XDG_DATA_HOME:-$HOME/.local/share}/dk-kinehall/speech-runtime"
if [[ -f "$ROOT/READY.json" && -x "$ROOT/bin/whisper-cli" && -f "$ROOT/models/ggml-base.bin" ]]; then
  echo "Speech runtime already staged: $ROOT"; exit 0
fi
if [[ -e "$ROOT" ]]; then echo "Existing incomplete runtime retained: $ROOT" >&2; exit 1; fi
for tool in git curl cmake c++ readelf python3 sha256sum; do
  command -v "$tool" >/dev/null || { echo "Missing build prerequisite: $tool (Ubuntu: build-essential cmake git curl binutils python3)" >&2; exit 1; }
done
[[ "$(uname -m)" == x86_64 ]] || { echo "Linux x86-64 required" >&2; exit 1; }
python3 - <<'PY'
from pathlib import Path
flags=[set(x.partition(":")[2].split()) for x in Path("/proc/cpuinfo").read_text().splitlines() if x.partition(":")[0].strip()=="flags"]
if not flags or not all({"avx","avx2","fma","f16c"} <= row for row in flags):
    raise SystemExit("This pinned CPU build requires AVX2, FMA and F16C")
PY
WORK="$(mktemp -d)"
trap 'rm -rf -- "$WORK"' EXIT
COMMIT=371b5a7561823ab2bb32142d2751e35e7534727b
REV=fb5ed9369c26eaf08392504d8446da431e0fffb9
BASE=https://huggingface.co/ggerganov/whisper.cpp/resolve/$REV
echo "Fetching pinned Whisper.cpp source..."
git init -q "$WORK/source"
git -C "$WORK/source" fetch --depth 1 https://github.com/ggml-org/whisper.cpp.git "$COMMIT"
git -C "$WORK/source" checkout -q --detach FETCH_HEAD
echo "Building local CPU speech engine..."
python3 "$HERE/build_speech_engine_linux.py" --source "$WORK/source" --output "$WORK/candidate"
echo "Downloading pinned multilingual model (142 MiB)..."
curl -fL --retry 2 "$BASE/ggml-base.bin" -o "$WORK/model.bin"
echo "60ed5bc3dd14eea856493d334349b405782ddcaf0028d4b5df4088345fba2efe  $WORK/model.bin" | sha256sum -c -
# Retain the pinned model card (MIT declaration) and original upstream MIT licence.
curl -fL --retry 2 "$BASE/README.md" -o "$WORK/model-card.txt"
curl -fL --retry 2 https://raw.githubusercontent.com/openai/whisper/main/LICENSE -o "$WORK/model-license.txt"
cat "$WORK/model-card.txt" "$WORK/model-license.txt" > "$WORK/model-notices.txt"
DIGEST="$(sha256sum "$WORK/candidate/whisper-cli" | cut -d' ' -f1)"
# Local self-built binary digest verifies staging integrity, not commercial approval.
python3 "$HERE/setup_speech_runtime_linux.py" --candidate "$WORK/candidate" --approved-cli-sha256 "$DIGEST" --model "$WORK/model.bin" --model-license "$WORK/model-notices.txt"
echo "Local speech runtime staged. Restart DK Media Window and test live captions."
