# Sayacı bilgisayarda test eder: bash test/test.sh
set -e
cd "$(dirname "$0")/.."
J=/c/Users/Cowealthy/android-araclar/jdk/bin
rm -rf build/test && mkdir -p build/test
"$J/javac.exe" -encoding UTF-8 -d build/test android/src/io/github/enesozkayaa/tavafsayaci/Sayac.java test/SayacTest.java
"$J/java.exe" -Dstdout.encoding=UTF-8 -cp build/test SayacTest
