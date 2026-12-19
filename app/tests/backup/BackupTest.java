package app.noctua;
import java.io.*; import java.nio.file.*;
public class BackupTest {
  // st2.delete(): Windows cannot rename over an existing file, Android can
  static void check(boolean b, String n) { System.out.println((b ? "PASS " : "FAIL ") + n); }
  public static void main(String[] a) throws Exception {
    File d = Files_(), ph = new File(d, "photos"), ph2 = new File(d, "photos2"), st = new File(d, "state.json"), st2 = new File(d, "state2.json");
    ph.mkdirs(); ph2.mkdirs();
    String good = "{\"products\":[],\"log\":{}}";
    java.nio.file.Files.write(st.toPath(), good.getBytes()); java.nio.file.Files.write(new File(ph, "p1.jpg").toPath(), new byte[]{1,2,3});
    java.nio.file.Files.write(st2.toPath(), "old".getBytes());
    ByteArrayOutputStream z = new ByteArrayOutputStream(); Files.backup(z, st, ph);
    boolean threw = false;
    try { Files.restore(new ByteArrayInputStream("not a zip".getBytes()), new File(d, "s1"), st2, ph2); } catch (Exception e) { threw = true; }
    check(threw && new String(java.nio.file.Files.readAllBytes(st2.toPath())).equals("old"), "wrong file leaves data alone");
    st2.delete(); Files.restore(new ByteArrayInputStream(z.toByteArray()), new File(d, "s2"), st2, ph2);
    check(new String(java.nio.file.Files.readAllBytes(st2.toPath())).equals(good) && new File(ph2, "p1.jpg").length() == 3, "backup then restore");
  }
  static File Files_() throws IOException { return java.nio.file.Files.createTempDirectory("nk").toFile(); }
}
