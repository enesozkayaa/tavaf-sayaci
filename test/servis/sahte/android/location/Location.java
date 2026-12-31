package android.location;
public class Location {
    final String s; double la, lo; float h; long n; public Location(String s) { this.s = s; } public Location yer(double a, double b, double c, long nano) { la = a; lo = b; h = (float) c; n = nano; return this; }
    public String getProvider() { return s; } public double getLatitude() { return la; } public double getLongitude() { return lo; } public boolean hasAccuracy() { return h > 0; } public float getAccuracy() { return h; } public long getElapsedRealtimeNanos() { return n; }
    public long getTime() { return 12345; }      // telefonun saati yanlış: sayaç buna bakmamalı
}
