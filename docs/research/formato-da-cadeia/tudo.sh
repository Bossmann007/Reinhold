#!/bin/sh
# Roda as conferências (sem a medição) em paralelo; sai com 1 se alguma falhar.
cd "$(dirname "$0")" || exit 1; d=$(mktemp -d); node vetor.mjs > "$d/vetor"; echo $? > "$d/vetor.rc"
for c in "node ataques.mjs" "node impasse.mjs" "node ambiguidade.mjs" "node pglite.mjs" "node navegador.cjs" "python3 formato.py"; do n=$(echo "$c" | tr ' ' _); ( $c > "$d/$n" 2>&1; echo $? > "$d/$n.rc" ) & done; wait
r=0; for f in "$d"/*.rc; do echo "$(basename "$f" .rc): saída $(cat "$f")"; [ "$(cat "$f")" = 0 ] || { r=1; cut -c1-200 "${f%.rc}" | tail -40; }; done; rm -r "$d"; exit $r
