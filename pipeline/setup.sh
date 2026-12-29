#!/usr/bin/env bash
# Creates pipeline/.venv and downloads the open models (about 8 GB) to pipeline/.cache.
set -euo pipefail
cd "$(dirname "$0")"
PYTHON=$(command -v python3.12 || command -v python3)
if [ "$(id -u)" = 0 ] && command -v apt-get >/dev/null && ! ldconfig -p | grep -q libOpenGL.so.0; then
  (apt-get install -y -q libopengl0 libgl1 libglu1-mesa || { apt-get update -q; apt-get install -y -q libopengl0 libgl1 libglu1-mesa; }) >/dev/null
fi
"$PYTHON" -m venv .venv || { "$PYTHON" -m pip install -q uv && "$PYTHON" -m uv venv -q --seed .venv; } || { pip install -q uv && uv venv -q --seed --python "$PYTHON" .venv; }
.venv/bin/pip install -q torch torchvision --index-url https://download.pytorch.org/whl/cpu
.venv/bin/pip install -q -r requirements.txt
mkdir -p .cache/TripoSG-src
TRIPOSG_COMMIT=a2fce33522cebc080247ad35ab811aeeedc19581
curl -fsSL "https://codeload.github.com/VAST-AI-Research/TripoSG/tar.gz/$TRIPOSG_COMMIT" \
  | tar xz --strip-components=1 -C .cache/TripoSG-src
.venv/bin/huggingface-cli download VAST-AI/TripoSG --local-dir .cache/TripoSG
curl -fL -o .cache/birefnet.onnx \
  https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/resolve/main/onnx/model.onnx
echo "Ready. Try: pipeline/.venv/bin/python pipeline/photo_to_3d.py --help"
