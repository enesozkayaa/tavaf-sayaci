# Sayacı bilgisayarda test eder: bash test/test.sh
set -e
cd "$(dirname "$0")/.."
J="$HOME/android-araclar/jdk/bin"
rm -rf build/test && mkdir -p build/test
"$J/javac.exe" -encoding UTF-8 -d build/test android/src/io/github/enesozkayaa/tavafsayaci/{Sayac,Gecis,Ortak}.java test/{SayacTest,OrtakTest,KesintiTest}.java
JAVA="$J/java.exe -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -cp build/test"
$JAVA SayacTest build/test/kiyas.txt      # önce bu: sahte-test ve iphone-test buradaki yürüyüşleri okur
# Kalanlar birbirini beklemez, aynı anda çalışır. Yalnız aksayanlar ve özetler yazılır.
i=0
for t in "$JAVA SayacTest" "bash test/servis/test.sh" "node test/sahte-test.js" "node test/iphone-test.js sakla" "node test/iphone-test.js bosluk-tavaf" "node test/iphone-test.js bosluk-say" "node test/iphone-test.js haber" "$JAVA KesintiTest" "node test/iphone-test.js yon" "node araclar/cevrimdisi.js --denetle" \
  "node test/izci-test.js" "node test/deneme-test.js tavaf" "node test/deneme-test.js say" "node test/deneme-test.js umre temiz" "node test/deneme-test.js umre kotu" "$JAVA io.github.enesozkayaa.tavafsayaci.OrtakTest" "node test/ortak-test.js" "node test/vakit-test.js"; do
  i=$((i + 1)); { b=$SECONDS; $t 2>&1 || echo "✘ KALDI"; echo "== ${t#"$JAVA "} ($((SECONDS - b)) sn)"; } > "build/test/$i.txt" &
done; wait
grep -hv "^✔" build/test/[0-9]*.txt || true
if grep -q "✘" build/test/[0-9]*.txt; then echo "SORUN VAR ✘"; exit 1; fi; echo "BÜTÜN SINAMALAR TAMAM ✔ ($(grep -h "^✔" build/test/[0-9]*.txt | wc -l) denetim)"
