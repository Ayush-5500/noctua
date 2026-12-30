# Versions

Each folder holds the screen code (`assets/`) taken out of that version's APK. The APKs are in `../releases/`.

| Version | What changed |
|---|---|
| v1.0 | First release. Hair photos opened on their own page from a button at the bottom of History. |
| v1.1 | The six hair photos and comparison are on the History page itself. The Settings button stays. |
| v1.1-trial | v1.1 as a separate app for testing: package `app.noctua.trial`, name "Noctua Trial", camera address `app.noctua.trial.camera`, start date 2026-12-19, reminders 19:30 (night) and 19:32 (morning). |
| v1.2 | Own weekly plan (week A/B) and one-day changes, liquid glass look and tab bar, slow opening, more settings. |
| v1.3 | Plan page is view-only, editing moved to Settings, head bath button that moves wash days, new opening page. |
| v1.4 | Skip button, wash days that shift by themselves for the rest of the week, a card for a forgotten head bath, today glows on the Plan page. |

The Java code and resources in `../app/` are those of v1.4. v1.0 and v1.1 differ only in the screen code and version number.
To rebuild the trial, make those changes in a copy of `app/` and add `--rename-manifest-package app.noctua.trial` to the `aapt2 link` line in `build.ps1`.

