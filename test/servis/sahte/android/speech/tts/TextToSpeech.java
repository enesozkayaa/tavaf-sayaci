package android.speech.tts;
import java.util.*;
public class TextToSpeech {
    public static final int SUCCESS = 0, ERROR = -1, LANG_AVAILABLE = 0, LANG_MISSING_DATA = -1, LANG_NOT_SUPPORTED = -2, QUEUE_FLUSH = 0, QUEUE_ADD = 1;
    public static final List<String> soylenen = new ArrayList<>();
    public interface OnInitListener { void onInit(int durum); }
    public TextToSpeech(android.content.Context c, OnInitListener l) { new android.os.Handler().post(() -> l.onInit(SUCCESS)); }
    public int setLanguage(Locale l) { return LANG_AVAILABLE; }
    public int speak(CharSequence m, int k, android.os.Bundle b, String no) { soylenen.add(String.valueOf(m)); return SUCCESS; }
    public void shutdown() { }
}
