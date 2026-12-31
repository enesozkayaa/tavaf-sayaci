package android.os;
import java.util.*;
/** Bütün işler tek kuyrukta; saat ilerledikçe (calistir) sırası gelen yapılır. */
public class Handler {
    static class Is { long an, no; Runnable r; Is(long a, long n, Runnable x) { an = a; no = n; r = x; } }
    static final List<Is> K = new ArrayList<>(); static long no = 0;
    public Handler() { } public Handler(Looper l) { }
    public final boolean post(Runnable r) { return postDelayed(r, 0); }
    public final boolean postDelayed(Runnable r, long ms) { synchronized (K) { K.add(new Is(SystemClock.an + ms, no++, r)); } return true; }
    public final void removeCallbacks(Runnable r) { synchronized (K) { K.removeIf(i -> i.r == r); } }
    public static void calistir() { for (;;) { Is s = null; synchronized (K) { for (Is i : K) if (i.an <= SystemClock.an && (s == null || i.an < s.an || i.an == s.an && i.no < s.no)) s = i; if (s == null) return; K.remove(s); } s.r.run(); } }
    public static void bosalt() { synchronized (K) { K.clear(); } }
}
