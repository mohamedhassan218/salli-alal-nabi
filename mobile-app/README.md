# Salli Alal Nabi — Mobile App (Flutter, Android + iOS)

## Setup

The Android and iOS project folders are already generated, and the plugin edits are already applied:
- core-library desugaring in `android/app/build.gradle.kts`;
- the notification delegate in `ios/Runner/AppDelegate.swift`;
- the alarm-manager service and receivers in `android/app/src/main/AndroidManifest.xml`. It requests `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK` and `SCHEDULE_EXACT_ALARM`, and **no `INTERNET`** permission.

```bash
cd mobile-app
flutter pub get
```

## Run & test

```bash
flutter run
flutter test        # offline unit + widget tests (plugins are replaced by fakes)
```

## Structure

```
lib/
  main.dart
  src/core/          interval rules, MP3 validation, random pick, hadith, voices (pure Dart)
  src/data/          settings (shared_preferences), imported voices (app-private files)
  src/audio/         audioplayers-based player (plays to completion)
  src/reminder/      ReminderService + cross-isolate PlaybackLock (no overlapping audio)
  src/scheduling/    AndroidAlarmScheduler, IosReminderScheduler, plugin backends
  src/background/    Android alarm callback (background isolate)
  src/ui/            HomeController + the single HomeScreen
assets/voices/       the three default voices (placeholder chimes: replace before release)
```

## Scheduling behaviour

- **Android:** one periodic `AndroidAlarmManager` alarm with a fixed id.
  - It uses `exact` + `allowWhileIdle` + `rescheduleOnReboot`. If exact alarms are denied, it falls back to inexact.
  - When the app starts, it re-registers the alarm on its original cadence. This adds no drift and repairs an alarm lost after a force-stop.
- **iOS (best-effort):** while the app is open, a timer plays a random voice every interval.
  - Otherwise, a repeating local notification reminds the user with the system sound.
  - The screen tells the user about this limitation.
