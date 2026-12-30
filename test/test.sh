# Sayacı bilgisayarda test eder: bash test/test.sh
set -e
cd "$(dirname "$0")/.."
J="$HOME/android-araclar/jdk/bin"
rm -rf build/test && mkdir -p build/test
"$J/javac.exe" -encoding UTF-8 -d build/test android/src/io/github/enesozkayaa/tavafsayaci/{Sayac,Gecis,Ortak}.java test/{SayacTest,OrtakTest}.java
JAVA="$J/java.exe -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -cp build/test"
$JAVA SayacTest      # önce bu: sahte-test ve iphone-test onun yazdığı yürüyüşleri okur
# Kalanlar birbirini beklemez, aynı anda çalışır. Yalnız aksayanlar ve özetler yazılır.
i=0
for t in "node test/sahte-test.js" "node test/iphone-test.js sakla" "node test/iphone-test.js bosluk" "node test/iphone-test.js yon" "node araclar/cevrimdisi.js --denetle" \
  "node test/izci-test.js" "node test/deneme-test.js" "$JAVA io.github.enesozkayaa.tavafsayaci.OrtakTest" "node test/ortak-test.js"; do
  i=$((i + 1)); { echo "== ${t#"$JAVA "}"; $t 2>&1 || echo "✘ KALDI"; } > "build/test/$i.txt" &
done; wait
grep -hv "^✔" build/test/[1-9].txt || true
if grep -q "✘" build/test/[1-9].txt; then echo "SORUN VAR ✘"; exit 1; fi; echo "BÜTÜN SINAMALAR TAMAM ✔ ($(grep -h "^✔" build/test/[1-9].txt | wc -l) denetim + sayaç)"
