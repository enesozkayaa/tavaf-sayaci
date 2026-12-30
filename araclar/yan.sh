# Görüntüleri yan yana tek resme koyar: bash araclar/yan.sh g1,g2,g3 cikti [yükseklik] [genişlik]
cd "$(dirname "$0")/.."; S="${KLASOR:-$(cygpath -m "$PWD")/build/cekim}"; mkdir -p "$S"
node araclar/cek.mjs --url "file:///$(cygpath -m "$PWD")/build/yan.html?r=$1&h=${3:-900}" --hazir "document.images.length>0&&[...document.images].every(i=>i.complete)" --w ${4:-1400} --h ${3:-900} --out "$S/$2.png" 2>&1 | tail -1
