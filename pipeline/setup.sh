#!/usr/bin/env bash
# Creates pipeline/.venv and downloads the open models (about 8 GB) to pipeline/.cache.
set -euo pipefail
cd "$(dirname "$0")"
python3 -m venv .venv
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
