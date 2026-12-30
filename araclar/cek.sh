# Kısa yol: bash araclar/cek.sh betik.js [genişlik yükseklik dpr] ["?kalite=..."]
cd "$(dirname "$0")/.."; S="${KLASOR:-$(cygpath -m "$PWD")/build/cekim}"; mkdir -p "$S"
node araclar/cek.mjs --url "file:///$(cygpath -m "$PWD")/araclar/sahne-dene.html$5" --hazir "window.hazir===true" --betik $S/$1 --klasor $S --w ${2:-430} --h ${3:-860} --dpr ${4:-1.5} --uyari --konsol 2>&1 | cut -c1-2200 | tail -40
