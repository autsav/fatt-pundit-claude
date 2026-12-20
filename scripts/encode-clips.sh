#!/bin/sh
# Web cuts of food/room clips: 720p silent mp4 + poster jpg.
#   scripts/encode-clips.sh OUTDIR play|scrub file.mp4 ...
# scrub = a keyframe every 8 frames, so scroll can seek it smoothly (about 3x the size of play). No webm yet: add when a browser needs it.
set -eu
out=$1; mode=$2; shift 2
mkdir -p "$out"
for f in "$@"; do
  n=$(basename "${f%.*}")
  if [ "$mode" = scrub ]; then gop="-g 8 -crf 29"; else gop="-crf 28"; fi
  ffmpeg -v error -y -i "$f" -an -vf "scale='min(1280,iw)':-2" -c:v libx264 -preset slow $gop -pix_fmt yuv420p -movflags +faststart "$out/$n.mp4"
  ffmpeg -v error -y -i "$f" -frames:v 1 -vf "scale='min(1280,iw)':-2" -q:v 4 "$out/$n.jpg"
done
