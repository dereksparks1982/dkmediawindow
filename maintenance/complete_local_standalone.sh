#!/usr/bin/env bash
# Maintainer build only. Never executed by the distributed application.
set -euo pipefail
LOCAL="$(cd -- "$1" && pwd)"
OUT="$2"
DATA="${XDG_DATA_HOME:-$HOME/.local/share}/dk-kinehall"
WORK="$(mktemp -d)"
trap 'rm -rf -- "$WORK"' EXIT
git clone --quiet --depth 1 --filter=blob:none --sparse --branch main https://github.com/dereksparks1982/dkmediawindow.git "$WORK/repo"
git -C "$WORK/repo" sparse-checkout set maintenance
# Do not grant non-root packet-capture privileges. Offline capture inspection needs none.
if ! command -v tshark >/dev/null || ! python3 -m venv --help >/dev/null 2>&1; then
  printf 'wireshark-common wireshark-common/install-setuid boolean false\n' | sudo debconf-set-selections
  sudo env DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends tshark python3-venv
fi
bash "$WORK/repo/maintenance/install_live_captions_linux.sh"
python3 "$WORK/repo/maintenance/install_translation_linux.py" --install
TR="$DATA/translation-runtime"
"$TR/bin/python3" -m pip --disable-pip-version-check install --only-binary=:all: sherpa-onnx==1.13.8 numpy
if [[ ! -f "$TR/diarization/READY.json" ]]; then
  mkdir -p "$WORK/diarization"
  BASE=https://github.com/k2-fsa/sherpa-onnx/releases/download
  curl -fL --retry 2 "$BASE/speaker-segmentation-models/sherpa-onnx-pyannote-segmentation-3-0.tar.bz2" -o "$WORK/segmentation.tar.bz2"
  test "$(stat -c %s "$WORK/segmentation.tar.bz2")" = 6958444
  tar -xOf "$WORK/segmentation.tar.bz2" sherpa-onnx-pyannote-segmentation-3-0/model.onnx > "$WORK/diarization/segmentation.onnx"
  curl -fL --retry 2 "$BASE/speaker-recongition-models/3dspeaker_speech_eres2net_base_sv_zh-cn_3dspeaker_16k.onnx" -o "$WORK/diarization/embedding.onnx"
  echo 'f1ee61be04000b50392a63442e5dd9feaea7e81dddd494d3647cf1c3d88a1498  '"$WORK/diarization/embedding.onnx" | sha256sum -c -
  "$TR/bin/python3" - "$WORK/diarization" <<'PY'
import hashlib, json, pathlib, sys, sherpa_onnx
root = pathlib.Path(sys.argv[1])
config = sherpa_onnx.OfflineSpeakerDiarizationConfig(
    segmentation=sherpa_onnx.OfflineSpeakerSegmentationModelConfig(
        pyannote=sherpa_onnx.OfflineSpeakerSegmentationPyannoteModelConfig(model=str(root/"segmentation.onnx"),window_shift_ratio=0.1),
        num_threads=2,provider="cpu"),
    embedding=sherpa_onnx.SpeakerEmbeddingExtractorConfig(model=str(root/"embedding.onnx"),num_threads=2,provider="cpu"),
    clustering=sherpa_onnx.FastClusteringConfig(num_clusters=-1,threshold=0.5),
    min_duration_on=0.3,min_duration_off=0.5)
if not config.validate():
    raise SystemExit("Invalid diarization model configuration")
engine=sherpa_onnx.OfflineSpeakerDiarization(config)
assert engine.sample_rate==16000
meta={"segmentationSource":"https://huggingface.co/pyannote/segmentation-3.0",
      "embeddingSource":"https://github.com/modelscope/3D-Speaker",
      "onnxDistribution":"https://github.com/k2-fsa/sherpa-onnx/releases",
      "redistributionReviewRequired":True,
      "sha256":{p.name:hashlib.file_digest(p.open("rb"),"sha256").hexdigest() for p in root.glob("*.onnx")}}
(root/"READY.json").write_text(json.dumps(meta,indent=2)+"\n")
PY
  if [[ -e "$TR/diarization" ]]; then
    echo "Existing incomplete diarization directory retained; refusing to overwrite." >&2
    exit 1
  fi
  mv "$WORK/diarization" "$TR/diarization"
fi
python3 "$WORK/repo/maintenance/build_local_standalone.py" "$LOCAL" "$OUT"
