# Sayacı bilgisayarda test eder: bash test/test.sh
set -e
cd "$(dirname "$0")/.."
J="$HOME/android-araclar/jdk/bin"
rm -rf build/test && mkdir -p build/test
"$J/javac.exe" -encoding UTF-8 -d build/test android/src/io/github/enesozkayaa/tavafsayaci/{Sayac,Gecis,Ortak}.java test/{SayacTest,OrtakTest}.java
"$J/java.exe" -Dstdout.encoding=UTF-8 -cp build/test SayacTest
node test/sahte-test.js
node test/izci-test.js | grep -v "^✔"
node test/deneme-test.js | grep -v "^✔"
"$J/java.exe" -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -cp build/test io.github.enesozkayaa.tavafsayaci.OrtakTest | grep -v "^✔"      # arkadaş grubu: kod, şifre, renk
node test/ortak-test.js | grep -v "^✔"
