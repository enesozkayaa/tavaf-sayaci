package android.content;
import java.util.*;
public class Intent {
    public static final int FLAG_ACTIVITY_SINGLE_TOP = 0x20000000, FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY = 0x100000; public static final String ACTION_VIEW = "v", ACTION_SEND = "s", EXTRA_TEXT = "t";
    String eylem; final Map<String, Object> ek = new HashMap<>();
    public Intent() { } public Intent(Context c, Class<?> s) { } public Intent(String e) { eylem = e; } public Intent(String e, android.net.Uri u) { eylem = e; }
    public Intent setAction(String e) { eylem = e; return this; } public String getAction() { return eylem; } public Intent setFlags(int f) { return this; } public Intent addFlags(int f) { return this; } public int getFlags() { return 0; } public android.net.Uri getData() { return null; } public Intent setType(String t) { return this; }
    public Intent putExtra(String k, int v) { ek.put(k, v); return this; } public Intent putExtra(String k, long v) { ek.put(k, v); return this; } public Intent putExtra(String k, boolean v) { ek.put(k, v); return this; } public Intent putExtra(String k, String v) { ek.put(k, v); return this; }
    public int getIntExtra(String k, int v) { return (Integer) ek.getOrDefault(k, v); } public boolean getBooleanExtra(String k, boolean v) { return (Boolean) ek.getOrDefault(k, v); } public String getStringExtra(String k) { return (String) ek.get(k); } public static Intent createChooser(Intent i, CharSequence c) { return i; }
}
