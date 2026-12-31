package android.app;
import java.util.*;
public class NotificationManager {
    public static final int IMPORTANCE_LOW = 2, IMPORTANCE_DEFAULT = 3, IMPORTANCE_HIGH = 4; public static final Map<Integer, Notification> acik = new TreeMap<>();
    public void notify(int no, Notification n) { acik.put(no, n); } public void cancel(int no) { acik.remove(no); } public NotificationChannel getNotificationChannel(String k) { return null; } public void createNotificationChannel(NotificationChannel k) { }
}
