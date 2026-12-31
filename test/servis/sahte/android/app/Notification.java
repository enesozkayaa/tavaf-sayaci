package android.app;
public class Notification {
    public String baslik = "", yazi = ""; public static class Style { } public static class BigTextStyle extends Style { public BigTextStyle bigText(CharSequence c) { return this; } }
    public static class Action { public static class Builder { public Builder(android.graphics.drawable.Icon i, CharSequence c, PendingIntent p) { } public Action build() { return new Action(); } } }
    public static class Builder {
        final Notification n = new Notification(); public Builder(android.content.Context c) { } public Builder(android.content.Context c, String k) { }
        public Builder setContentTitle(CharSequence c) { n.baslik = "" + c; return this; } public Builder setContentText(CharSequence c) { n.yazi = "" + c; return this; }
        public Builder setSmallIcon(int i) { return this; } public Builder setOngoing(boolean b) { return this; } public Builder setOnlyAlertOnce(boolean b) { return this; } public Builder setContentIntent(PendingIntent p) { return this; } public Builder setShowWhen(boolean b) { return this; }
        public Builder setProgress(int a, int b, boolean c) { return this; } public Builder setStyle(Style s) { return this; } public Builder setAutoCancel(boolean b) { return this; } public Notification build() { return n; }
        public Builder addAction(Action a) { return this; } public Builder setCategory(String s) { return this; } public Builder setColor(int i) { return this; } public Builder setPriority(int i) { return this; } public Builder setVisibility(int i) { return this; }
    }
}
