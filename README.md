# Salli Ala El-Nabi ﷺ

<div align="center">
  <p align="center">
    <img src="./browser-extension/static/icons/icon-128.png" alt="Logo" />
  </p>
<p align="center">
<strong>A small reminder for something far greater than ourselves</strong></p>
</div>

[![Chrome Web Store](https://img.shields.io/chrome-web-store/v/bbmdnliplmlekahephkmhlmlbbejnbdg?label=Chrome%20Web%20Store&logo=googlechrome&logoColor=white&color=1E6B57)](https://chromewebstore.google.com/detail/bbmdnliplmlekahephkmhlmlbbejnbdg)
[![Users](https://img.shields.io/chrome-web-store/users/bbmdnliplmlekahephkmhlmlbbejnbdg?color=1E6B57)](https://chromewebstore.google.com/detail/bbmdnliplmlekahephkmhlmlbbejnbdg)


## Live on the Chrome Web Store

Alhamdulillah, **Salli Ala El-Nabi** is now officially published on the Chrome Web Store, so you can install it in one click with no manual building needed.

**[Install Salli Ala El-Nabi](https://chromewebstore.google.com/detail/bbmdnliplmlekahephkmhlmlbbejnbdg)**

Works on Chrome, Brave, Edge and other Chromium-based browsers.

---

## About

We spend our days occupied with work, responsibilities, ambitions, and the endless details of everyday life. Sometimes, hours pass, and we forget to pause and remember the Messenger of Allah, Muhammad ﷺ.

This project was created with one humble intention: to make sending prayers upon the Prophet ﷺ a little more present in our daily lives.

Not another productivity application. Not another complicated system. Just a gentle voice that reminds us, every now and then, to stop whatever occupies our minds and say:

### The inspiration

> كان رسولُ اللهِ صلَّى اللهُ عليه وسلَّمَ إذا جاء رُبُعُ اللَّيلِ قام فقال: **أيُّها النَّاسُ، اذكُروا اللهَ، أيُّها النَّاسُ، اذكُروا اللهَ، جاءَتِ الرَّاجِفةُ تَتْبَعُها الرَّادِفةُ ، جاءَتِ الرَّاجِفةُ تَتْبَعُها الرَّادِفةُ ، جاءَ الموتُ بما فيهِ، فقال أُبَيُّ بنُ كعبٍ رَضِيَ اللهُ عنه: فقلتُ: يا رسولَ اللهِ، إنِّي أُكْثِرُ الصَّلاةَ عليكَ، فما أجعَلُ لكَ مِن صَلاتي؟ قال: ما شِئْتَ، قلتُ: الرُّبُعَ؟ قال: ما شِئْتَ، وإنْ زِدْتَ فهو خيرٌ، قلتُ: النِّصْفَ؟ قال: ما شِئْتَ، وإنْ زِدْتَ فهو خيرٌ لكَ، قلتُ: الثُّلُثَيْنِ؟ قال: ما شِئْتَ، وإنْ زِدْتَ فهو خيرٌ، قلتُ: أجعَلُ لكَ صَلاتي كُلَّها؟ قال: إذنْ يُكفَى هَمُّكَ، ويُغفَرَ ذَنْبُكَ.**

> خلاصة حكم المحدث : حسن
الراوي : أبي بن كعب | المحدث : ابن حجر العسقلاني | التخريج : أخرجه الترمذي (2457) باختلاف يسير، وأحمد (21241، 21242) مفرقاً مختصراً

---

## What's inside?
| Folder | Platform | Tech | Scheduling |
|---|---|---|---|
| [`mobile-app/`](mobile-app/) | Android + iOS | Flutter | Android: AlarmManager. iOS: best-effort (see below) |
| [`browser-extension/`](browser-extension/) | Chrome / Edge | TypeScript, Manifest V3 | `chrome.alarms` while the browser is running |

Both apps follow [design-document.md](design-document.md). They have the same single screen, terminology and colors. The design tokens are in `browser-extension/static/popup.css` and `mobile-app/lib/src/ui/theme.dart`; keep them in sync.

## Principles

- **Offline:** no backend, no network requests, no analytics. Tests fail if code tries to reach the network.
- **Local storage only:** settings are `reminder_interval`, plus (extension) the on/off switch and the list of unchecked voices. Imported MP3s are copied into app-private storage.
- **Default voices:** there is one source of truth, `mobile-app/assets/voices/voice-{1,2,3}.mp3`. The extension build copies them.

> **Replace the placeholder voices.** The three bundled MP3s are generated chimes. They are only there so the apps work and the tests pass.
> Before release, replace them with the real recordings and keep the same file names.

## Run the tests (offline)

```bash
cd browser-extension && npm install && npm test   # 97 tests (Vitest)
cd mobile-app && flutter pub get && flutter test   # unit + widget tests
```

## CI/CD (GitHub Actions)

Each app has its own workflow. A workflow runs only when its app's files change.

| Workflow | Runs on changes to | Does | Release tag |
|---|---|---|---|
| [browser-extension.yml](.github/workflows/browser-extension.yml) | `browser-extension/**`, `mobile-app/assets/voices/**` | typecheck → test → build → zip | `extension-v1.0.0` |
| [mobile-app.yml](.github/workflows/mobile-app.yml) | `mobile-app/**` | analyze → test → Android APK/AAB + unsigned iOS build | `mobile-v1.0.0` |

Every run uploads its builds as workflow artifacts. Pushing a release tag also creates a GitHub Release with the builds attached. The tag must match the app's version (`package.json`/`manifest.json`, or `pubspec.yaml`).

## Platform limits (not bugs)

- **Android:** reminders use exact alarms when allowed. Otherwise they fall back to inexact alarms. Doze mode can delay them.
- **iOS:** iOS cannot play arbitrary audio periodically in the background.
  - While the app is open, a voice plays every interval.
  - While it is closed, a repeating local notification reminds the user with the system sound. iOS notification sounds cannot be MP3.
- **Browser:** reminders only run while the browser is running and the device is awake.

---

اللهم صل وسلم وبارك على نبينا محمد ﷺ
