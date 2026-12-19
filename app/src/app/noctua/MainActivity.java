package app.noctua;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.webkit.JavascriptInterface;
import android.webkit.JsResult;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.*;

public class MainActivity extends Activity {
    private static final int CAMERA = 1, GALLERY = 2, BACKUP = 3, RESTORE = 4;
    private WebView web;
    private boolean loaded;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        web.setBackgroundColor(0xFF060E0A);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);      // the app's own photos
        s.setBlockNetworkLoads(true);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) { loaded = true; openFrom(getIntent()); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onJsAlert(WebView v, String url, String msg, JsResult r) {
                new AlertDialog.Builder(MainActivity.this).setMessage(msg)
                        .setPositiveButton("OK", (d, w) -> r.confirm()).setOnCancelListener(d -> r.cancel()).show();
                return true;
            }
            @Override public boolean onJsConfirm(WebView v, String url, String msg, JsResult r) {
                new AlertDialog.Builder(MainActivity.this).setMessage(msg)
                        .setPositiveButton("Yes", (d, w) -> r.confirm()).setNegativeButton("Cancel", (d, w) -> r.cancel())
                        .setOnCancelListener(d -> r.cancel()).show();
                return true;
            }
        });
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        askNotify();
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        if (loaded) openFrom(i);
    }

    private void openFrom(Intent i) {
        if (i == null || !"check".equals(i.getStringExtra("screen"))) return;
        i.removeExtra("screen");
        web.evaluateJavascript("open_('check')", null);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.back()", r -> { if (!"true".equals(r)) finish(); });
    }

    private void askNotify() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1);
    }

    private SharedPreferences prefs() { return getSharedPreferences("noctua", MODE_PRIVATE); }
    private File photos() { File d = new File(getFilesDir(), "photos"); d.mkdirs(); return d; }
    private File stateFile() { return new File(getFilesDir(), "state.json"); }
    private void toast(String t) { Toast.makeText(this, t, Toast.LENGTH_LONG).show(); }

    private class Bridge {
        @JavascriptInterface public String load() {
            if (!stateFile().exists()) return "";
            try (InputStream in = new FileInputStream(stateFile())) { return new String(Files.read(in), "UTF-8"); }
            catch (IOException e) { return "unreadable"; }   // makes the page refuse to overwrite
        }
        @JavascriptInterface public void save(String json) {
            try { Files.writeAtomic(stateFile(), json.getBytes("UTF-8")); }
            catch (IOException e) { runOnUiThread(() -> toast("Could not save. Is the phone storage full?")); }
        }
        @JavascriptInterface public void sync(String notices) {
            prefs().edit().putString("notices", notices).apply();
            Receiver.schedule(MainActivity.this);
            WidgetProvider.update(MainActivity.this);
        }
        @JavascriptInterface public String photoDir() { return "file://" + photos().getAbsolutePath(); }
        @JavascriptInterface public String takePhoto() {
            String r = prefs().getString("photo", "");
            prefs().edit().remove("photo").apply();
            return r;
        }
        @JavascriptInterface public void pickPhoto(String tag) {
            runOnUiThread(() -> new AlertDialog.Builder(MainActivity.this)
                    .setItems(new String[]{"Take photo", "Choose from gallery"}, (d, which) -> pick(tag, which == 0)).show());
        }
        @JavascriptInterface public void askNotify() { runOnUiThread(MainActivity.this::askNotify); }
        @JavascriptInterface public void backup() {
            runOnUiThread(() -> document(Intent.ACTION_CREATE_DOCUMENT, BACKUP,
                    "noctua-backup-" + new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(new java.util.Date()) + ".zip"));
        }
        @JavascriptInterface public void restore() { runOnUiThread(() -> document(Intent.ACTION_OPEN_DOCUMENT, RESTORE, null)); }
    }

    private void document(String action, int code, String name) {
        Intent i = new Intent(action).addCategory(Intent.CATEGORY_OPENABLE).setType("application/zip")
                .putExtra(Intent.EXTRA_LOCAL_ONLY, true);
        if (name != null) i.putExtra(Intent.EXTRA_TITLE, name);
        try { startActivityForResult(i, code); } catch (Exception e) { toast("No file manager found on this phone."); }
    }

    private void pick(String tag, boolean camera) {
        prefs().edit().putString("tag", tag).apply();
        Intent i;
        if (camera) {
            Files.camera(this).delete();
            i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, Photos.URI);
            i.setClipData(ClipData.newRawUri("photo", Photos.URI));
            i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } else {
            i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*")
                    .putExtra(Intent.EXTRA_LOCAL_ONLY, true);
        }
        try { startActivityForResult(i, camera ? CAMERA : GALLERY); }
        catch (Exception e) { toast(camera ? "No camera app found." : "No gallery app found."); }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        if (result != RESULT_OK) return;
        Uri uri = data == null ? null : data.getData();
        if (code == CAMERA) keepPhoto(Uri.fromFile(Files.camera(this)));
        else if (uri == null) return;
        else if (code == GALLERY) keepPhoto(uri);
        else if (code == BACKUP) {
            try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                Files.backup(out, stateFile(), photos());
                toast("Backup saved.");
            } catch (Exception e) { toast("Backup failed. Please try again."); }
        } else if (code == RESTORE) {
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                Files.restore(in, new File(getCacheDir(), "restore"), stateFile(), photos());
                toast("Backup restored.");
                loaded = false;
                web.reload();
            } catch (Exception e) { toast("That file is not a Noctua backup. Nothing was changed."); }
        }
    }

    private InputStream open(Uri u) throws IOException { return getContentResolver().openInputStream(u); }

    // shrink, turn the right way up and keep a private copy
    private void keepPhoto(Uri uri) {
        try {
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            try (InputStream in = open(uri)) { BitmapFactory.decodeStream(in, null, o); }
            o.inSampleSize = 1;
            while (Math.max(o.outWidth, o.outHeight) / o.inSampleSize > 2160) o.inSampleSize *= 2;
            o.inJustDecodeBounds = false;
            Bitmap b;
            try (InputStream in = open(uri)) { b = BitmapFactory.decodeStream(in, null, o); }
            int turn;
            try (InputStream in = open(uri)) { turn = new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1); }
            Matrix m = new Matrix();
            float k = Math.min(1f, 1080f / Math.max(b.getWidth(), b.getHeight()));
            m.postScale(k, k);
            m.postRotate(turn == 6 ? 90 : turn == 3 ? 180 : turn == 8 ? 270 : 0);
            b = Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
            String name = "p" + System.currentTimeMillis() + ".jpg";
            try (OutputStream out = new FileOutputStream(new File(photos(), name))) { b.compress(Bitmap.CompressFormat.JPEG, 85, out); }
            prefs().edit().putString("photo", prefs().getString("tag", "") + "|" + name).apply();
            Files.camera(this).delete();
            web.evaluateJavascript("window.drain&&drain()", null);
        } catch (Exception e) { toast("Could not read that photo."); }
    }
}
