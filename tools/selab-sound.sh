#!/bin/bash
# 技の効果音を作り直す: bash tools/selab-sound.sh python（numpy と ffmpeg を使う。約30秒）→ play/waza-se/se/*.mp3・public/se/*.mp3（本編）と tools/selab/se.json
set -e; PY=${1:-python3}; T=$(mktemp -d); export OPENBLAS_NUM_THREADS=1; mkdir -p play/waza-se/se public/se; export GAME=public/se      # GAME=本編用（きれいな響き）
T=$T node --input-type=module -e "
import { UNITS } from './src/data.js'; import { ACTS } from './src/cine.js'; import { writeFileSync } from 'node:fs'; const o = [];
for (const [id, u] of Object.entries(UNITS)) [u, ...(u.evo || []), ...(u.peak ? [{ waza: u.peak.waza || u.waza }] : [])].forEach((x, i) => { const k = i ? id + (i + 1) : id; o.push([k, x.waza.kind, ACTS[k]]); });
writeFileSync(process.env.T + '/list.json', JSON.stringify(o));"
P=(); for i in 0 1 2 3; do $PY -I tools/selab/foley.py "$T/list.json" "$T/o" $i 4 & P+=($!); done; for p in "${P[@]}"; do wait $p; done
cp "$T"/o/*.mp3 play/waza-se/se/; T=$T node -e "const fs=require('fs'),o={};for(const [k] of JSON.parse(fs.readFileSync(process.env.T+'/list.json')))o[k]=JSON.parse(fs.readFileSync(process.env.T+'/o/'+k+'.json'));fs.writeFileSync('tools/selab/se.json',JSON.stringify(o,null,0).replace(/\},/g,'},\n')+'\n');console.log(Object.keys(o).length,'技')"
