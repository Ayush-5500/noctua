<div align="center">

<img src="docs/banner.png" alt="Noctua: your routine, kept quietly." width="100%">

# Noctua

*An offline hair care routine for Android, with room for skincare. Dark green and gold.*

### [⬇ Download Noctua 1.4 (APK)](https://github.com/Ayush-5500/noctua/releases/latest/download/Noctua_v1.4.apk)

No account · No internet permission · Your photos stay on your phone

<table>
<tr><td align="center"><img src="screenshots/01-today.png" width="220" alt="Today"><br><sub>Today</sub></td><td align="center"><img src="screenshots/05-product-page.png" width="220" alt="Product page"><br><sub>Product page</sub></td><td align="center"><img src="screenshots/04-week-plan.png" width="220" alt="Week plan"><br><sub>Week plan</sub></td></tr>
<tr><td align="center"><img src="screenshots/03-night-check-in.png" width="220" alt="Night check-in"><br><sub>Night check-in</sub></td><td align="center"><img src="screenshots/11-history-and-hair-photos.png" width="220" alt="History and hair photos"><br><sub>History and hair photos</sub></td><td align="center"><img src="screenshots/12-add-product-pictures.png" width="220" alt="Add your own products"><br><sub>Add your own products</sub></td></tr>
</table>

<sub>Screenshots are from testing, so a few labels differ slightly from the final build. <a href="screenshots/">See all of them</a>.</sub>

</div>

---

## What it does
- Morning notification (6:00 AM): what to use and how much. Night notification (9:00 PM): serum and check-in. Both times can be changed.
- Washes on Monday, Wednesday and Friday. Two shampoos take turns; a missed wash day does not skip a bottle. No spray on Sunday.
- Product pages: how to use, why, how it works, amount left.
- Add, edit and remove products, with 12 drawn hair pictures, 12 skin pictures, or your own photo.
- History: days, percentage done, monthly calendar, running-low warnings.
- Six weekly hair photos (front, left, right, back, top, crown) with first-against-latest comparison.
- Home screen widget. Backup and restore to a file.

- New in 1.4: skip a head bath and the rest of the week moves by itself; the usual days return on Monday. The app asks when a head bath was not logged. Today glows on the Plan page.
- New in 1.3: the Plan page only shows your week; all changes are made in Settings. An "I had a head bath today" button can move the rest of the week's wash days. New opening page.
- New in 1.2: your own weekly plan with week A and B, one-day changes, a liquid glass look with a hold-and-slide tab bar, a slow opening, and more settings.

## Privacy
The app has **no internet permission**. Data and photos stay on the phone. Uninstalling erases them, so save a backup first.

## Install
1. Download the APK above (also in `releases/`) on an Android phone (Android 8 or newer) and tap it.
2. Allow installing from unknown sources if asked, then allow notifications.
3. If reminders stop arriving (some phones, such as Oppo, close apps aggressively), turn on auto-launch for Noctua.

The app comes set up with four products and a start date of 21 December 2026. Change both in Settings.

`Noctua_v1.1-trial.apk` is a test copy that installs as a separate app, "Noctua Trial", starting 19 December 2026 with reminders at 7:30 and 7:32 PM.

## Build it yourself
Needs Windows PowerShell, JDK 17, and the Android SDK (build-tools 34.0.0, platform android-34). No Android Studio or Gradle.

```powershell
# once: make your own signing key (keep it private, you need it for every update)
keytool -genkeypair -keystore noctua.jks -alias noctua -keyalg RSA -keysize 2048 -validity 10000

cd app
.\build.ps1 -KeyStore ..\noctua.jks -KsPass "<your password>"
```
The APK is written to `releases/`. If your JDK or SDK is somewhere else, add `-Jdk "...\bin"` and `-Sdk "..."`. An APK signed with your key cannot update one signed with another key: uninstall that one first (after a backup).

Tests, run inside `app/`:

```powershell
node test.js                  # routine rules
python tests/screens.py       # then open tests/out/all.html: screens, plus add/edit/remove
javac -d build/t tests/backup/android/content/Context.java tests/backup/org/json/JSONObject.java src/app/noctua/Files.java tests/backup/BackupTest.java
java -cp build/t app.noctua.BackupTest   # backup and restore
```

## Build or change it with an AI assistant
Give it this whole folder and say something like: *"Read README.md and docs/PROMPTS.md, then change ... in the app/ folder and keep node test.js passing."*

## What is where
| Path | What it is |
|---|---|
| `app/assets/index.html` | All the screens |
| `app/assets/core.js` | Routine rules and notification wording |
| `app/assets/art.js` | Drawn product pictures |
| `app/src/app/noctua/` | Java: window and camera, backup, reminders, widget |
| `app/res/`, `app/AndroidManifest.xml` | Icon, widget layout, permissions |
| `app/build.ps1`, `app/test.js`, `app/tests/` | Build script and tests |
| `releases/` | Installable APKs, every version |
| `versions/` | The screen code exactly as shipped in each version, and what changed |
| `design/` | The design renders, from first idea to the approved one |
| `docs/hair-care-guide.md` | The routine research the app started from |
| `docs/PROMPTS.md` | The requests that shaped it, edited for clarity |

The app follows the decisions in the prompts where they differ from the guide (for example the serum reminder is at 9 PM). The product notes are general information, not medical advice.

## Font
Literata, SIL Open Font License 1.1: see `app/assets/FONT-LICENSE.txt`.

Built with Claude Code. The signing key is not included.

## Licence
MIT: see [LICENSE](LICENSE). The font has its own licence, above.
