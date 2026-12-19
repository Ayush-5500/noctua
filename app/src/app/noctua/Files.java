package app.noctua;

import android.content.Context;
import java.io.*;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;
import org.json.JSONObject;

final class Files {
    static File camera(Context c) { return new File(c.getCacheDir(), "camera.jpg"); }

    static void copy(InputStream in, OutputStream out) throws IOException {
        byte[] buf = new byte[65536];
        for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
    }

    static byte[] read(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        copy(in, out);
        return out.toByteArray();
    }

    static void writeAtomic(File f, byte[] data) throws IOException {
        File tmp = new File(f.getPath() + ".tmp");
        try (FileOutputStream out = new FileOutputStream(tmp)) { out.write(data); out.getFD().sync(); }
        if (!tmp.renameTo(f)) throw new IOException("rename");
    }

    static void backup(OutputStream to, File state, File photos) throws IOException {
        try (ZipOutputStream zip = new ZipOutputStream(to)) {
            add(zip, "state.json", state);
            File[] all = photos.listFiles();
            if (all != null) for (File f : all) add(zip, "photos/" + f.getName(), f);
        }
    }

    private static void add(ZipOutputStream zip, String name, File f) throws IOException {
        zip.putNextEntry(new ZipEntry(name));
        try (InputStream in = new FileInputStream(f)) { copy(in, zip); }
        zip.closeEntry();
    }

    // Unpack to a scratch folder first; real data is only touched once the file proves to be a backup.
    static void restore(InputStream from, File scratch, File state, File photos) throws Exception {
        scratch.mkdirs();
        List<String> names = new ArrayList<>();
        byte[] json = null;
        try (ZipInputStream zip = new ZipInputStream(from)) {
            for (ZipEntry e; (e = zip.getNextEntry()) != null; ) {
                if (e.getName().equals("state.json")) json = read(zip);
                else if (e.getName().matches("photos/p\\d+\\.jpg")) {
                    String n = e.getName().substring(7);
                    try (OutputStream out = new FileOutputStream(new File(scratch, n))) { copy(zip, out); }
                    names.add(n);
                }
            }
        }
        JSONObject o = new JSONObject(new String(json, "UTF-8"));   // throws when json is missing or broken
        o.getJSONArray("products");
        o.getJSONObject("log");
        for (String n : names)
            if (!new File(scratch, n).renameTo(new File(photos, n))) throw new IOException("photo");
        writeAtomic(state, json);
    }
}
