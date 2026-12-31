# Android servisini ve köprüsünü bilgisayarda, taklit bir Android ortamında çalıştırır: bash test/servis/test.sh
set -e
cd "$(dirname "$0")/../.."
J="$HOME/android-araclar/jdk/bin"; T=build/android-taklit.jar; EK="--add-exports java.base/jdk.internal.org.objectweb.asm=ALL-UNNAMED"
rm -rf build/servis && mkdir -p build/servis build/test
if [ ! -f $T ]; then      # bir kez hazırlanır
  "$J/javac.exe" -encoding UTF-8 -nowarn $EK -d build/servis/arac test/servis/AndroidJar.java 2>/dev/null
  "$J/java.exe" $EK -cp build/servis/arac AndroidJar "$(cygpath -w "$HOME/android-araclar/sdk/platforms/android-34/android.jar")" $T
fi
"$J/javac.exe" -encoding UTF-8 -nowarn -Xlint:-options -XDignore.symbol.file --release 11 -cp $T -d build/servis $(find test/servis/sahte android/src -name '*.java') test/servis/ServisTest.java 2>&1 | grep -v "^Note:" || true
"$J/java.exe" -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -cp "build/servis;$T" io.github.enesozkayaa.tavafsayaci.ServisTest
