package android.location;
import java.util.*;
public class LocationManager {
    public static final String GPS_PROVIDER = "gps", NETWORK_PROVIDER = "network"; public static boolean acik = true; static final Map<String, Set<LocationListener>> D = new HashMap<>();
    public void requestLocationUpdates(String s, long ms, float m, LocationListener l, android.os.Looper k) { D.computeIfAbsent(s, x -> new LinkedHashSet<>()).add(l); }
    public void removeUpdates(LocationListener l) { D.values().forEach(s -> s.remove(l)); } public boolean isProviderEnabled(String s) { return acik; }
    public static void ver(String s, double la, double lo, double h) { ver(s, la, lo, h, android.os.SystemClock.an); }
    public static void ver(String s, double la, double lo, double h, long an) { for (LocationListener l : new ArrayList<>(D.getOrDefault(s, Collections.emptySet()))) l.onLocationChanged(new Location(s).yer(la, lo, h, an * 1000000)); }
    public static void bosalt() { D.clear(); }
}
