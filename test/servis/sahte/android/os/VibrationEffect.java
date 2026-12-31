package android.os;
public class VibrationEffect { public final long[] desen; VibrationEffect(long[] d) { desen = d; } public static VibrationEffect createWaveform(long[] d, int t) { return new VibrationEffect(d); } }
