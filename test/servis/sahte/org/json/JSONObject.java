package org.json;
import java.util.*;
public class JSONObject {
    public static final Object NULL = new Object() { @Override public String toString() { return "null"; } }; final Map<String, Object> m = new LinkedHashMap<>();
    public JSONObject() { } public JSONObject(String s) throws JSONException { Object o = new Oku(s).deger(); if (!(o instanceof JSONObject)) throw new JSONException("nesne değil"); m.putAll(((JSONObject) o).m); }
    public JSONObject put(String k, Object v) { if (v == null) m.remove(k); else m.put(k, v); return this; } public JSONObject put(String k, int v) { m.put(k, v); return this; } public JSONObject put(String k, long v) { m.put(k, v); return this; } public JSONObject put(String k, boolean v) { m.put(k, v); return this; }
    public JSONObject put(String k, double v) throws JSONException { if (Double.isNaN(v) || Double.isInfinite(v)) throw new JSONException("sayı değil: " + k); m.put(k, v); return this; }
    public Object get(String k) throws JSONException { Object o = m.get(k); if (o == null) throw new JSONException("yok: " + k); return o; } public boolean has(String k) { return m.containsKey(k); } public boolean isNull(String k) { return m.get(k) == null || m.get(k) == NULL; } public Object opt(String k) { return m.get(k); } public Object remove(String k) { return m.remove(k); }
    public String getString(String k) throws JSONException { return "" + get(k); } public int getInt(String k) throws JSONException { return ((Number) get(k)).intValue(); } public long getLong(String k) throws JSONException { return ((Number) get(k)).longValue(); } public double getDouble(String k) throws JSONException { return ((Number) get(k)).doubleValue(); } public boolean getBoolean(String k) throws JSONException { return (Boolean) get(k); }
    public JSONArray getJSONArray(String k) throws JSONException { return (JSONArray) get(k); } public JSONObject getJSONObject(String k) throws JSONException { return (JSONObject) get(k); } public JSONArray optJSONArray(String k) { return m.get(k) instanceof JSONArray ? (JSONArray) m.get(k) : null; } public JSONObject optJSONObject(String k) { return m.get(k) instanceof JSONObject ? (JSONObject) m.get(k) : null; }
    public boolean optBoolean(String k, boolean v) { return m.get(k) instanceof Boolean ? (Boolean) m.get(k) : v; } public String optString(String k, String v) { return m.containsKey(k) ? "" + m.get(k) : v; } public String optString(String k) { return optString(k, ""); } public long optLong(String k, long v) { return m.get(k) instanceof Number ? ((Number) m.get(k)).longValue() : v; } public int optInt(String k, int v) { return (int) optLong(k, v); } public double optDouble(String k, double v) { return m.get(k) instanceof Number ? ((Number) m.get(k)).doubleValue() : v; }
    static String yaz(Object o) { return o instanceof String ? "\"" + ((String) o).replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n") + "\"" : String.valueOf(o); }
    @Override public String toString() { StringBuilder b = new StringBuilder("{"); for (Map.Entry<String, Object> e : m.entrySet()) { if (b.length() > 1) b.append(','); b.append(yaz(e.getKey())).append(':').append(yaz(e.getValue())); } return b.append('}').toString(); }
}
class Oku {
    final String s; int i = 0; Oku(String s) { this.s = s; } char bak() { while (i < s.length() && s.charAt(i) <= ' ') i++; return i < s.length() ? s.charAt(i) : 0; }
    Object deger() throws JSONException {
        char c = bak(); if (c == '{') { i++; JSONObject o = new JSONObject(); while (bak() != '}') { String k = (String) deger(); bak(); i++; o.m.put(k, deger()); if (bak() == ',') i++; } i++; return o; }
        if (c == '[') { i++; JSONArray a = new JSONArray(); while (bak() != ']') { a.l.add(deger()); if (bak() == ',') i++; } i++; return a; }
        if (c == '"') { StringBuilder b = new StringBuilder(); i++; while (s.charAt(i) != '"') { char d = s.charAt(i++); if (d == '\\') { d = s.charAt(i++); if (d == 'n') d = '\n'; else if (d == 'u') { d = (char) Integer.parseInt(s.substring(i, i + 4), 16); i += 4; } } b.append(d); } i++; return b.toString(); }
        int j = i; while (i < s.length() && ",]} \n".indexOf(s.charAt(i)) < 0) i++; String k = s.substring(j, i); if (k.equals("true")) return true; if (k.equals("false")) return false; if (k.equals("null")) return JSONObject.NULL; if (k.isEmpty()) throw new JSONException("boş");
        if (k.indexOf('.') < 0 && k.indexOf('E') < 0 && k.indexOf('e') < 0) return Long.parseLong(k); return Double.parseDouble(k);
    }
}
