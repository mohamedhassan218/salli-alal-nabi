# Salli Alal Nabi — Browser Extension

This is a Manifest V3 extension for Chrome and Edge (version 116 or later). Firefox is not supported because it has no `chrome.offscreen`.

## Build & install

```bash
npm install
npm run build        # outputs dist/
```

Load it with `chrome://extensions` → enable *Developer mode* → **Load unpacked** → choose `dist/`.

## Test

```bash
npm test             # Vitest; fully offline (fetch/XHR/WebSocket are stubbed to throw)
npm run typecheck
```

## How it works

| Piece | File | Notes |
|---|---|---|
| Popup (single screen) | `src/popup/popup.ts`, `static/popup.html/.css` | Interval slider + exact number field, Add MP3, status, hadith toast |
| Scheduler | `src/scheduler.ts` | One named alarm (`salli-alal-nabi-reminder`). Re-creating it replaces it, so it never duplicates |
| Background worker | `src/background.ts` | Restores settings and the alarm on install/startup. Triggers reminders |
| Reminder logic | `src/reminder.ts` | Defaults + custom → uniform random pick → play |
| Playback | `src/offscreen/*` | Offscreen document (`AUDIO_PLAYBACK`). Skips a reminder if one is still playing |
| Settings | `src/storage/settings.ts` | `chrome.storage.local` → `reminder_interval` |
| Custom voices | `src/storage/voiceStore.ts` | IndexedDB. The file bytes never leave the device |

Permissions are limited to `alarms`, `storage` and `offscreen`. The CSP sets `connect-src 'none'`.

**Known limitation:** in some browsers on some operating systems, the popup closes while the file picker is open. If **Add MP3** seems to do nothing, open `popup.html` in a tab instead: `chrome-extension://<id>/popup.html`.
