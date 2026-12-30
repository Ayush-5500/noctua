# Noctua: instructions for an AI coding assistant

You are continuing **Noctua**, an offline Android hair care routine app (latest version 1.4, versionCode 5). The owner is not a programmer: explain in plain words, decide small things yourself, and ask only about real choices.

Read this file, then `README.md`, then `docs/PROMPTS.md` (everything the owner asked for, edited for clarity).

## Rules the owner set
- No internet permission, ever. Data and photos stay on the phone.
- Dark mode only, deep green and gold, liquid glass surfaces (1.2). Do not change the look unless asked.
- The automatic plan and "My plan" both stay. Changing a plan must never rewrite past days (`freeze` in core.js). The plan is edited only in Settings; the Plan page is view-only (1.3). One exception (1.4): a head bath moved to today takes yesterday's untaken one with it.
- Skipping, adding or removing a head bath shifts the rest of that week by itself (`changeDay` in core.js); every new week starts with the usual days (1.4).
- Notifications say only what to use and how much. No Done buttons on them; tapping opens the app.
- Do not upload to GitHub without asking.

## How to work
- Screens are in `app/assets/index.html`, rules in `app/assets/core.js`. Java only does what the page cannot (camera, backup, alarms, widget).
- Never overwrite saved data that could not be read; validate a backup before restoring it.
- Run the tests in `README.md` after changes. For an update, raise `VersionCode` and `VersionName` in `app/build.ps1` and sign with the same key.

## Tools used
Windows 11, JDK 17.0.21, Android SDK build-tools 34.0.0 and platform android-34, Node (rules test), Python (screen test). Install the SDK parts with `sdkmanager "build-tools;34.0.0" "platforms;android-34"`.

## Not yet tried on a real phone by the developer
Gallery pick and restore through the system file picker. The owner reported "everything is working" after using version 1.1's trial.
