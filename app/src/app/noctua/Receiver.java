package app.noctua;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

public class Receiver extends BroadcastReceiver {
    static final String MORNING = "app.noctua.MORNING", NIGHT = "app.noctua.NIGHT";

    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (MORNING.equals(a)) show(c, false);
        if (NIGHT.equals(a)) show(c, true);
        schedule(c);
        WidgetProvider.update(c);
    }

    static JSONObject notices(Context c) {
        try { return new JSONObject(c.getSharedPreferences("noctua", 0).getString("notices", "")); }
        catch (Exception e) { return null; }
    }

    static String day(Calendar c) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(c.getTime()); }

    static void schedule(Context c) {
        JSONObject n = notices(c);
        if (n == null) return;
        set(c, n, MORNING, n.optString("morningAt", "06:00"), 1);
        set(c, n, NIGHT, n.optString("nightAt", "21:00"), 2);
    }

    private static void set(Context c, JSONObject n, String action, String hhmm, int code) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent pi = PendingIntent.getBroadcast(c, code, new Intent(c, Receiver.class).setAction(action),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        am.cancel(pi);
        if (!n.optBoolean("on", true) || !n.optBoolean(code == 1 ? "morningOn" : "nightOn", true)) return;
        String[] t = hhmm.split(":");
        Calendar at = Calendar.getInstance();
        at.set(Calendar.HOUR_OF_DAY, Integer.parseInt(t[0]));
        at.set(Calendar.MINUTE, Integer.parseInt(t[1]));
        at.set(Calendar.SECOND, 0);
        at.set(Calendar.MILLISECOND, 0);
        if (at.getTimeInMillis() <= System.currentTimeMillis()) at.add(Calendar.DATE, 1);
        String start = n.optString("start");
        for (int k = 0; k < 800 && day(at).compareTo(start) < 0; k++) at.add(Calendar.DATE, 1);
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms())
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.getTimeInMillis(), pi);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.getTimeInMillis(), pi);
    }

    private static void show(Context c, boolean night) {
        JSONObject n = notices(c);
        Calendar now = Calendar.getInstance();
        if (n == null || !n.optBoolean("on", true) || day(now).compareTo(n.optString("start")) < 0) return;
        JSONObject week = n.optJSONObject(night ? "night" : "morning");
        JSONArray text = week == null ? null : week.optJSONArray(day(now));
        if (text == null && week != null) text = week.optJSONArray(String.valueOf(now.get(Calendar.DAY_OF_WEEK) - 1));   // saved by 1.1
        if (text == null) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        String channel = night ? "night" : "morning";
        nm.createNotificationChannel(new NotificationChannel(channel, night ? "Night check-in" : "Morning routine",
                NotificationManager.IMPORTANCE_HIGH));
        nm.notify(night ? 2 : 1, new Notification.Builder(c, channel)
                .setSmallIcon(R.drawable.ic_moon)
                .setColor(0xFFE0BD78)
                .setContentTitle(text.optString(0))
                .setContentText(text.optString(1).replace('\n', ' '))
                .setStyle(new Notification.BigTextStyle().bigText(text.optString(1)))
                .setContentIntent(openApp(c, night ? "check" : "today", night ? 4 : 3))
                .setAutoCancel(true)
                .build());
    }

    static PendingIntent openApp(Context c, String screen, int code) {
        Intent i = new Intent(c, MainActivity.class).putExtra("screen", screen)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
