package org.json;
import java.util.*;
public class JSONArray {
    final List<Object> l = new ArrayList<>(); public JSONArray() { } public JSONArray(String s) throws JSONException { this((List<?>) ((JSONArray) new Oku(s).deger()).l); } JSONArray(List<?> x) { l.addAll(x); }
    public JSONArray put(Object o) { l.add(o); return this; } public JSONArray put(int o) { l.add(o); return this; } public JSONArray put(long o) { l.add(o); return this; } public JSONArray put(double o) throws JSONException { if (Double.isNaN(o) || Double.isInfinite(o)) throw new JSONException("sayı değil"); l.add(o); return this; }
    public int length() { return l.size(); } public Object get(int i) { return l.get(i); } public JSONArray getJSONArray(int i) { return (JSONArray) l.get(i); } public JSONObject getJSONObject(int i) { return (JSONObject) l.get(i); }
    public double getDouble(int i) { return ((Number) l.get(i)).doubleValue(); } public long getLong(int i) { return ((Number) l.get(i)).longValue(); } public int getInt(int i) { return ((Number) l.get(i)).intValue(); } public String getString(int i) { return "" + l.get(i); }
    @Override public String toString() { StringBuilder b = new StringBuilder("["); for (Object o : l) { if (b.length() > 1) b.append(','); b.append(JSONObject.yaz(o)); } return b.append(']').toString(); }
}
