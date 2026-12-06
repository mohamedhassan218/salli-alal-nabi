# Product Design Document
## Salli Ala El-Nabi - Offline Voice Reminder

**Version:** 1.0  
**Status:** Proposed  
**Product Type:** Offline Mobile Application (Andriod & iOS) + Browser Extension

---

## 1. Product Overview

### 1.1 Purpose

Salli Ala El-Nabi is a lightweight, completely offline application designed to remind users to send prayers upon Prophet Muhammad ﷺ (الصلاة على النبي).

The application periodically plays a randomly selected voice recording from a locally stored collection of audio files.

The user has only two responsibilities:

1. Configure how frequently the reminder should play.
2. Optionally add their own MP3 recordings to the existing voice collection.

Everything else happens automatically.

### 1.2 Supported Platforms

The application consists of two independent implementations:

- **Mobile Application (Andriod & iOS):** Runs on a mobile device and plays reminders periodically.
- **Browser Extension:** Runs inside a supported browser and plays reminders periodically.

Both implementations must follow the same product behavior and visual design principles.

### 1.3 Core Principles

The product must follow these principles:

- Offline-first: No internet connection is required.
- Privacy: All settings and audio files remain on the user's device.
- Simplicity: Only two configurable user actions.
- Lightweight: Minimal CPU, memory, storage, and battery consumption.
- Consistency: The mobile and browser interfaces should look and behave similarly.
- Reliability: Reminders should continue operating within the scheduling limitations of their respective platforms.

---

## 2. Functional Requirements

### 2.1 Reminder Interval Configuration

The user can configure the interval between voice reminders.

**Requirements:**

- Minimum interval: 1 minute.
- Maximum interval: 1440 minutes (24 hours).
- Default interval: 30 minutes.
- The configured interval must be displayed in a human-readable format.

Examples:

| Configured value | Display |
|---|---|
| 1 | Every 1 minute |
| 5 | Every 5 minutes |
| 30 | Every 30 minutes |
| 60 | Every 1 hour |
| 120 | Every 2 hours |
| 1440 | Every 24 hours |

The interval can be configured using a simple numeric input or a slider with a numeric value displayed alongside it.

Hence here: if the user increased the duration, with a kind pop-up in gray appear without blocking him to show this hadeth: "here: https://dorar.net/hadith/sharh/36303"
 " البخيلُ الذي من ذُكِرْتُ عندَه فلم يُصَلِّ عليَّ
خلاصة حكم المحدث : حسن صحيح غريب
الراوي : الحسين بن علي بن أبي طالب | المحدث : الترمذي | المصدر : سنن الترمذي"


**Behavior:**

- Changing the interval immediately updates the reminder schedule.
- The new interval is persisted locally.
- The application uses the updated interval without requiring a restart.

### 2.2 Voice Collection

The application comes with three predefined MP3 recordings.

These recordings are bundled with the application and are available immediately after installation.

Users can optionally add their own MP3 recordings.

**Requirements:**

- Three default voices are always included.
- Users can import additional `.mp3` files.
- Imported recordings are stored locally.
- The application accepts MP3 files only.
- The application must reject unsupported or invalid files gracefully.
- Users can see the number of available recordings.
- The voice collection must be used by the reminder scheduler.

**Voice selection behavior:**

Whenever a reminder is triggered:

1. Retrieve the available voice collection.
2. Randomly select one recording.
3. Play the selected recording.
4. Wait until the next scheduled reminder.

Every available recording should have an equal probability of being selected.

The random selection must include both predefined and user-imported recordings.

The application does not need a voice management dashboard, playback controls for individual recordings, or advanced audio settings.

### 2.3 Reminder Scheduling

The application periodically executes a lightweight scheduling task based on the configured interval.

For example, if the configured interval is 15 minutes:

- Start the reminder mechanism.
- Wait for the configured interval.
- Select a random recording.
- Play the recording.
- Schedule the next reminder.

The scheduler must not create multiple overlapping playback jobs.

If the application is restarted, it must restore the saved configuration and resume its reminder mechanism.

The scheduler must use platform-native scheduling capabilities rather than continuously running a polling loop.

**Important platform constraint:**

Mobile operating systems and browsers control background execution. Therefore, exact-minute execution cannot be guaranteed in every situation.

- Android can support background reminders using appropriate OS scheduling mechanisms.
- iOS may delay background execution and does not guarantee arbitrary periodic audio playback.
- Browser extensions can schedule alarms while their browser is running, but cannot guarantee playback if the browser is closed or the device is suspended.

These are platform limitations, not application bugs.

---

## 3. User Interface Design

### 3.1 General Design Direction

The interface should be minimal, clean, and distraction-free.

The Mobile Application (Andriod & iOS) and browser extension must share the same visual language:

- Same colors.
- Same typography.
- Same component styles.
- Same terminology.
- Same layout hierarchy.

The layouts should adapt to their respective screen sizes without introducing platform-specific features.

### 3.2 Main Screen

The main screen is the only screen required by the application.

It contains three sections.

**Section A - Application Identity**

- Application name: Salli Ala El-Nabi.
- A small, simple visual symbol.
- A short description: "A gentle reminder to send prayers upon the Prophet ﷺ."

**Section B - Reminder Interval**

- A clear label: Reminder Interval.
- Numeric interval value.
- Slider or numeric input.
- Human-readable interval description.

**Section C - Voice Collection**

- A label: Voice Collection.
- Number of available recordings.
- An Add MP3 button.
- A short explanation that custom recordings are stored locally.

The main screen should also communicate whether the reminder mechanism is enabled.

### 3.3 Visual Layout

Suggested layout:

```text
┌─────────────────────────────────┐
│                                 │
│         Salli Ala El-Nabi        │
│                                 │
│   A gentle reminder throughout │
│          your day ﷺ             │
│                                 │
├─────────────────────────────────┤
│                                 │
│        REMINDER INTERVAL        │
│                                 │
│             30                  │
│           Minutes               │
│                                 │
│  1 ─────────●────────── 1440    │
│                                 │
│       Every 30 minutes          │
│                                 │
├─────────────────────────────────┤
│                                 │
│         VOICE COLLECTION        │
│                                 │
│       3 recordings available    │
│                                 │
│          [+ Add MP3]            │
│                                 │
│    Default voices + your own    │
│                                 │
├─────────────────────────────────┤
│                                 │
│           ● Active              │
│                                 │
└─────────────────────────────────┘
```

This is a structural representation, not a strict pixel-perfect specification.

### 3.4 Responsive Behavior

**Mobile:**

- Full-screen layout.
- Vertically stacked sections.
- Comfortable touch targets.
- No unnecessary navigation or bottom tabs.

**Browser Extension:**

- Compact popup layout.
- Same section order and hierarchy.
- Width suitable for a browser extension popup.
- No unnecessary navigation.

The browser extension must not attempt to reproduce the mobile screen's dimensions. It should reproduce its visual identity and interaction model.

---

## 4. Application Behavior

### 4.1 First Launch

On the first launch:

1. Load the three bundled MP3 recordings.
2. Initialize the default interval to 30 minutes.
3. Persist the default configuration locally.
4. Initialize the reminder scheduler.
5. Display the main screen.

The application should be usable immediately without requiring registration, onboarding, or additional setup.

### 4.2 Changing the Interval

When the user changes the interval:

1. Validate that the value is between 1 and 1440.
2. Save the updated value locally.
3. Reset the existing schedule.
4. Schedule the next reminder using the new interval.

### 4.3 Adding an MP3 Recording

When the user selects Add MP3:

1. Open the native file picker.
2. Allow the user to select an MP3 file.
3. Validate the file format.
4. Copy the file into the application's local audio storage.
5. Include it in the available voice collection.
6. Update the displayed recording count.

The original file should not be modified or deleted.

### 4.4 Playing a Reminder

When the scheduled reminder is triggered:

1. Select a random recording.
2. Play the recording using the device's normal audio output.
3. Finish playback.
4. Wait for the next scheduled interval.

The application must avoid overlapping reminder playback.

If the previous recording is still playing when another reminder becomes due, skip the new playback rather than interrupting the current one or stacking audio.

---

## 5. Local Storage

Everything must be stored locally.

There is no backend, database server, remote storage, or online dependency.

### 5.1 Required Local Data

The application only needs to persist:

| Data | Description |
|---|---|
| reminder_interval | Configured interval in minutes |
| custom_audio_files | References to imported MP3 recordings |

The three predefined recordings are bundled with the application and do not need to be copied into user storage.

### 5.2 Suggested Storage Structure

```text
application-data/
├── settings.json
└── voices/
    ├── custom_voice_1.mp3
    └── custom_voice_2.mp3
```

The actual directory must follow the storage conventions of each platform.

### 5.3 Data Persistence

- Settings survive application restarts.
- Imported recordings survive application restarts.
- Uninstalling the application may remove its local data, according to platform behavior.
- No user data is transmitted anywhere.

---

## 6. Technical Architecture

The application consists of two independent platform implementations.

They share the same functional specification and design system, but each uses its platform's native scheduling and audio capabilities.

### 6.1 Mobile Application (Andriod & iOS)

Suggested technology: Flutter.

Responsibilities:

- Render the main screen.
- Manage interval configuration.
- Import MP3 files.
- Store settings and audio files locally.
- Schedule reminders using platform-supported background mechanisms.
- Play selected recordings.

The mobile implementation must account for OS background execution restrictions.

For an initial release, prioritize Android because it provides more practical options for recurring background work.

iOS support can be evaluated separately, without promising exact periodic background audio playback.

### 6.2 Browser Extension

Suggested technology: TypeScript + browser extension APIs (Manifest V3).

Responsibilities:

- Render the extension popup.
- Manage interval configuration.
- Import MP3 files.
- Store settings and audio files locally.
- Schedule alarms using the browser alarms API.
- Play selected recordings through an appropriate extension audio context.

Use local extension storage and IndexedDB where appropriate.

The extension must not depend on a remote server.

Browser autoplay restrictions must be considered during implementation. Audio playback should be initiated through an extension-supported mechanism and tested in the target browsers.

The browser must remain available for reminders to operate.

### 6.3 High-Level Architecture

```mermaid
flowchart TD
    A[User] --> B[Main UI]

    B --> C[Settings Manager]
    B --> D[Voice Collection Manager]

    C --> E[Local Settings Storage]
    D --> F[Local Audio Storage]

    C --> G[Reminder Scheduler]
    F --> H[Random Voice Selector]

    G --> H
    H --> I[Audio Player]
    I --> J[System Audio Output]
```

The same logical architecture applies to both implementations.

The scheduler and audio player are platform-specific.

---

## 7. Non-Functional Requirements

### Performance

- Minimal memory consumption.
- Minimal CPU consumption while idle.
- No continuous background polling.
- No unnecessary dependencies.
- Audio files should be loaded only when needed.

### Privacy and Security

- No account creation.
- No analytics.
- No telemetry.
- No network requests.
- No external APIs.
- No permissions unrelated to the application's purpose.

### Reliability

- Configuration must persist.
- The scheduler must not create duplicate jobs.
- Audio playback must not overlap.
- Invalid MP3 files must not crash the application.
- Application restarts must restore the saved configuration.

### Offline Capability

The application must work without an internet connection from installation onward.

All predefined voices, settings, and user-imported recordings must be available locally.

---

## 8. Explicitly Out of Scope

To prevent over-engineering, the following features are intentionally excluded:

- User accounts and authentication.
- Cloud synchronization.
- Backend services.
- Online voice downloads.
- Push notifications.
- Statistics and activity tracking.
- Daily or weekly reports.
- Multiple reminder profiles.
- Custom reminder messages.
- Voice recording functionality.
- Built-in audio editor.
- Advanced voice management.
- Manual voice selection.
- Themes and extensive appearance settings.
- Social features.
- Localization management.
- Complex onboarding.
- Subscription or monetization systems.

The product should remain focused on its one purpose.

---

## 9. Acceptance Criteria

The first release is considered complete when:

1. The application launches without an internet connection.
2. Three predefined MP3 recordings are available.
3. The default reminder interval is 30 minutes.
4. The user can configure an interval between 1 and 1440 minutes.
5. Invalid interval values are rejected.
6. The user can import valid MP3 recordings.
7. Imported recordings are included in random selection.
8. Every available recording has an equal selection probability.
9. Reminders operate using the configured interval within platform scheduling limitations.
10. Settings and imported recordings persist after restarting the application.
11. The browser extension and Mobile Application (Andriod & iOS) share the same design language.
12. No backend or online service is required.

---

## 10. Final Product Philosophy

This is not a habit tracker, productivity application, or notification management platform.

It is a small, offline reminder that does one thing:

**Remind people to send prayers upon Prophet Muhammad ﷺ throughout their day.**

Every implementation decision should be evaluated against one question:

"Does this help the application perform its primary purpose while keeping it simple and lightweight?"

If the answer is no, it does not belong in the first release.

---

Perfect. Then the project will target **Android + iOS + Browser Extension** from the first release.

I'd update the design document with the following decisions:

## **Updated platform strategy**

| Platform | Technology               | Background behavior                                                |
| -------- | ------------------------ | ------------------------------------------------------------------ |
| Android  | Flutter                  | Background scheduling using Android-supported mechanisms           |
| iOS      | Flutter                  | Best-effort scheduling using iOS-supported background capabilities |
| Browser  | TypeScript + Manifest V3 | Browser alarms while the browser is running                        |

## **One important adjustment to the requirements**

There is an iOS limitation we must explicitly acknowledge.

iOS does not guarantee arbitrary background tasks at exact intervals. A Flutter background timer cannot reliably play an MP3 every configured number of minutes when the app is suspended.

For iOS, we should investigate native notification scheduling with locally bundled audio, but this still has restrictions, including notification delivery behavior and custom notification audio duration.

Therefore:

- Keep the same UI and configuration on all platforms.
- Keep the same three default voices and custom MP3 import functionality.
- Keep all data local.
- Implement scheduling using each platform's capabilities.
- Never promise exact-minute playback on iOS.

## **Updated repository structure**

```
salawat-reminder/
│
├── README.md
│
├── mobile-app/
│   ├── README.md
│   ├── android/
│   ├── ios/
│   ├── lib/
│   └── assets/
│       └── voices/
│           ├── voice-1.mp3
│           ├── voice-2.mp3
│           └── voice-3.mp3
│
└── browser-extension/
    ├── README.md
    └── ...
```
