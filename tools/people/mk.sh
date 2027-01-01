cd "$(dirname "$0")"
bl/bin/python hum.py $1 > ppl/$1.log 2>&1; bl/bin/python fin.py $1 r >> ppl/$1.log 2>&1; grep -E "Error|line [0-9]+, in <mod|body verts|GLB" ppl/$1.log | grep -v WARN
