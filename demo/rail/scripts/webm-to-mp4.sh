#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 || $# -gt 2 ]]; then
  echo "Cách dùng: $0 <input.webm> [output.mp4]" >&2
  exit 1
fi

INPUT="$1"
if [[ ! -f "$INPUT" ]]; then
  echo "Lỗi: Không tìm thấy file đầu vào: $INPUT" >&2
  exit 1
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "Lỗi: Chưa cài đặt ffmpeg trong PATH." >&2
  exit 1
fi

if [[ $# -eq 2 ]]; then
  OUTPUT="$2"
else
  if [[ "$INPUT" == *.webm ]]; then
    OUTPUT="${INPUT%.webm}.mp4"
  else
    OUTPUT="${INPUT}.mp4"
  fi
fi

ffmpeg -y -i "$INPUT" \
  -c:v libx264 \
  -pix_fmt yuv420p \
  -movflags +faststart \
  -crf 18 \
  "$OUTPUT"

echo "Đã xuất thành công: $OUTPUT"
