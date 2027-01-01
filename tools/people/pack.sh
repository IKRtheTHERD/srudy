# Packs every finished person for the site, high and low
cd "$(dirname "$0")"; OUT=${OUT:-../../public/3d/people}; PACK=${PACK:-../pack.mjs}
for p in ${@:-$(${PY:-python3} -c "from cast import CAST;print(*CAST)")}; do
  node $PACK ppl/$p.glb $OUT/$p.glb --scalp --tex 1024 --ratio .62 | grep KB
  node $PACK ppl/$p.glb $OUT/$p.lo.glb --scalp --tex 512 --ratio .26 | grep KB
done
