package app.noctua;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.widget.RemoteViews;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

public class WidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) { update(c); }

    static void update(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        ComponentName me = new ComponentName(c, WidgetProvider.class);
        if (m.getAppWidgetIds(me).length == 0) return;
        String title = "Open Noctua", body = "Your routine shows here.";
        boolean night = false;
        JSONObject n = Receiver.notices(c);
        Calendar now = Calendar.getInstance();
        if (n != null) {
            if (Receiver.day(now).compareTo(n.optString("start")) < 0) {
                title = "Ready";
                String start = n.optString("start");
                try { start = new SimpleDateFormat("EEE d MMM", Locale.US).format(new SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(start)); }
                catch (ParseException e) { /* keep the raw date */ }
                body = "Your routine starts " + start;
            } else {
                night = now.get(Calendar.HOUR_OF_DAY) >= 17;
                JSONObject week = n.optJSONObject(night ? "night" : "morning");
                JSONArray text = week == null ? null : week.optJSONArray(Receiver.day(now));
                if (text == null && week != null) text = week.optJSONArray(String.valueOf(now.get(Calendar.DAY_OF_WEEK) - 1));   // saved by 1.1
                if (text != null) {
                    title = night ? "Tonight" : text.optString(0);
                    body = text.optString(1);
                }
            }
        }
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        v.setTextViewText(R.id.title, title);
        v.setTextViewText(R.id.body, body);
        v.setOnClickPendingIntent(R.id.root, Receiver.openApp(c, night ? "check" : "today", night ? 6 : 5));
        m.updateAppWidget(me, v);
    }
}
