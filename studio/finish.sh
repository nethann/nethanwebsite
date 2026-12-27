#!/bin/sh
# Work folder -> web files: packs the light, compresses the model.   sh studio/finish.sh <work> <python>
set -e
cd "$(dirname "$0")/.."
"$2" studio/pack.py "$1" public/studio
mv public/studio/light.json src/home/light.json
npx gltf-transform weld "$1/studio_raw.glb" "$1/a.glb"
npx gltf-transform prune "$1/a.glb" "$1/a.glb" --keep-attributes true --keep-leaves true
npx gltf-transform meshopt "$1/a.glb" public/studio/studio.glb --level medium --quantize-texcoord 14
ls -la public/studio
