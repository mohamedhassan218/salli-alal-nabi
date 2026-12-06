# Salli Ala El-Nabi — Browser Extension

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
| Popup (single screen) | `src/popup/popup.ts`, `static/popup.html/.css` | On/off switch, interval slider + exact number field, voice list (preview ▶ + include checkbox), Add MP3, status, hadith toast |
| Scheduler | `src/scheduler.ts` | One named alarm (`salli-alal-nabi-reminder`, the original id kept so existing installs are not duplicated). Re-creating it replaces it, so it never duplicates. Switching off clears it |
| Background worker | `src/background.ts` | Restores settings and the alarm on install/startup (only when switched on). Triggers reminders |
| Reminder logic | `src/reminder.ts` | Off → nothing. Defaults + custom − unchecked voices → uniform random pick → play |
| Audio source | `src/audioSource.ts` | Resolves a voice to a playable URL (bundled file or blob). Shared by reminders and popup previews |
| Playback | `src/offscreen/*` | Offscreen document (`AUDIO_PLAYBACK`). Skips a reminder if one is still playing |
| Settings | `src/storage/settings.ts` | `chrome.storage.local` → `reminder_interval`, `reminders_enabled` (missing = on), `disabled_voice_ids` (unchecked voices; new voices start checked) |
| Custom voices | `src/storage/voiceStore.ts` | IndexedDB (database `salli-alal-nabi`, the original name kept so saved recordings survive). The file bytes never leave the device |

Permissions are limited to `alarms`, `storage` and `offscreen`. The CSP sets `connect-src 'none'`.

**Known limitation:** in some browsers on some operating systems, the popup closes while the file picker is open. If **Add MP3** seems to do nothing, open `popup.html` in a tab instead: `chrome-extension://<id>/popup.html`.
